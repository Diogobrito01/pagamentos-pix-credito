import { Injectable, Inject } from '@nestjs/common';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentRepository } from '../../domain/repositories/payment.repository.interface';
import { CreatePaymentUseCase } from './create-payment.use-case';
import { ProcessCreditCardPaymentUseCase } from './process-credit-card-payment.use-case';
import { StartPaymentWorkflowUseCase } from './start-payment-workflow.use-case';
import { ConfigService } from '@nestjs/config';
import { MercadoPagoService } from '../../infrastructure/external/mercado-pago.service';

export interface CreatePaymentWithIntegrationDto {
  cpf: string;
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
}

export interface CreatePaymentWithIntegrationResult {
  payment: Payment;
  mercadoPagoData?: { preferenceId: string; initPoint: string };
}

/**
 * Use Case que orquestra a criação de pagamento com integração quando necessário
 * 
 * Regras de Negócio:
 * - PIX: Apenas cria o pagamento
 * - CREDIT_CARD: Cria o pagamento E processa com Mercado Pago via Temporal.io
 */
@Injectable()
export class CreatePaymentWithIntegrationUseCase {
  private useTemporal: boolean;

  constructor(
    private readonly createPaymentUseCase: CreatePaymentUseCase,
    private readonly processCreditCardPaymentUseCase: ProcessCreditCardPaymentUseCase,
    private readonly startPaymentWorkflowUseCase: StartPaymentWorkflowUseCase,
    private readonly configService: ConfigService,
    @Inject('PaymentRepository')
    private readonly paymentRepository: PaymentRepository,
    private readonly mercadoPagoService: MercadoPagoService,
  ) {
    // Verifica se Temporal.io está habilitado
    const temporalAddress = this.configService.get<string>('TEMPORAL_ADDRESS');
    this.useTemporal = !!temporalAddress && temporalAddress !== '';
  }

  async execute(
    dto: CreatePaymentWithIntegrationDto,
  ): Promise<CreatePaymentWithIntegrationResult> {
    // Cria o pagamento
    const payment = await this.createPaymentUseCase.execute(dto);

    if (payment.paymentMethod === PaymentMethod.CREDIT_CARD) {
      if (this.useTemporal) {
        try {
          console.log('[Payment] Usando Temporal.io para processar pagamento com cartão de crédito');
          const workflowResult = await this.startPaymentWorkflowUseCase.execute({
            paymentId: payment.id,
            cpf: payment.cpf,
            description: payment.description,
            amount: payment.amount,
          });

          // Se o workflow retornou preferenceId, usa diretamente
          if (workflowResult.preferenceId) {
            return {
              payment,
              mercadoPagoData: {
                preferenceId: workflowResult.preferenceId,
                initPoint: workflowResult.initPoint || '',
              },
            };
          }

          // Se não retornou ainda, busca do banco (a activity já atualizou)
          // Aguarda um pouco e busca novamente
          await new Promise((resolve) => setTimeout(resolve, 2000));
          const updatedPayment = await this.paymentRepository.findById(payment.id);
          
          if (updatedPayment?.mercadoPagoPreferenceId) {
            // Tenta obter initPoint da preferência do Mercado Pago
            // Ou retorna apenas preferenceId (initPoint pode ser obtido depois)
            let initPoint = workflowResult.initPoint || '';
            
            // Se não tem initPoint, tenta buscar da preferência (opcional)
            // Por enquanto, retorna o que temos
            return {
              payment: updatedPayment,
              mercadoPagoData: {
                preferenceId: updatedPayment.mercadoPagoPreferenceId,
                initPoint: initPoint || `https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=${updatedPayment.mercadoPagoPreferenceId}`,
              },
            };
          }

          // Se ainda não tem, retorna sem mercadoPagoData (workflow ainda processando)
          return {
            payment,
          };
        } catch (error) {
          console.error('[Payment] Erro ao iniciar workflow Temporal, usando fallback:', error);
          // Fallback para processamento direto se Temporal falhar
          const mercadoPagoData = await this.processCreditCardPaymentUseCase.execute(
            payment.id,
          );
          return {
            payment,
            mercadoPagoData,
          };
        }
      } else {
        console.log('[Payment] Processando pagamento diretamente (Temporal.io não configurado)');
        const mercadoPagoData = await this.processCreditCardPaymentUseCase.execute(
          payment.id,
        );
        return {
          payment,
          mercadoPagoData,
        };
      }
    }

    // PIX: Apenas retorna o pagamento criado
    return {
      payment,
    };
  }
}
