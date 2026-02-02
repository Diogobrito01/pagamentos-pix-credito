import { Injectable, Inject } from '@nestjs/common';
import { PaymentRepository } from '../../../domain/repositories/payment.repository.interface';
import { MercadoPagoService } from '../../external/mercado-pago.service';
import { PaymentStatus } from '../../../domain/enums/payment-status.enum';

export interface CreatePreferenceInput {
  paymentId: string;
  cpf: string;
  description: string;
  amount: number;
}

export interface CreatePreferenceResult {
  success: boolean;
  preferenceId?: string;
  initPoint?: string;
  error?: string;
}

export interface CheckStatusResult {
  status: PaymentStatus;
  mercadoPagoPaymentId?: string;
}

/**
 * Activities do Temporal.io para processamento de pagamentos
 * 
 * Activities são funções que executam operações externas (chamadas de API, banco de dados, etc.)
 * Elas são idempotentes e podem ser retentadas automaticamente pelo Temporal
 */
@Injectable()
export class PaymentActivities {
  constructor(
    @Inject('PaymentRepository')
    private readonly paymentRepository: PaymentRepository,
    private readonly mercadoPagoService: MercadoPagoService,
  ) {}

  /**
   * Activity: Cria preferência no Mercado Pago
   */
  async createMercadoPagoPreference(
    input: CreatePreferenceInput,
  ): Promise<CreatePreferenceResult> {
    try {
      const { paymentId, cpf, description, amount } = input;

      // Busca o pagamento no banco
      const payment = await this.paymentRepository.findById(paymentId);
      if (!payment) {
        return {
          success: false,
          error: `Pagamento ${paymentId} não encontrado`,
        };
      }

      // Cria preferência no Mercado Pago
      const preference = await this.mercadoPagoService.createPreference(
        {
          title: description,
          quantity: 1,
          unit_price: amount,
          description: description,
        },
        paymentId, // external_reference
        cpf,
      );

      // Atualiza o pagamento com preferenceId
      payment.setMercadoPagoPreferenceId(preference.id);
      await this.paymentRepository.update(payment);

      return {
        success: true,
        preferenceId: preference.id,
        initPoint: preference.init_point,
      };
    } catch (error) {
      console.error('[Temporal Activity] Erro ao criar preferência:', error);
      return {
        success: false,
        error: error.message || 'Erro desconhecido',
      };
    }
  }

  /**
   * Activity: Verifica status do pagamento no Mercado Pago
   * 
   * Busca pagamentos associados à preferência e verifica o status
   */
  async checkPaymentStatus(
    preferenceId: string,
    paymentId: string,
  ): Promise<CheckStatusResult> {
    try {
      // Busca o pagamento no banco
      const payment = await this.paymentRepository.findById(paymentId);
      if (!payment) {
        return { status: PaymentStatus.FAIL };
      }

      // Se já tem mercadoPagoPaymentId, busca status direto
      if (payment.mercadoPagoPaymentId) {
        try {
          const mercadoPagoPayment = await this.mercadoPagoService.getPayment(
            payment.mercadoPagoPaymentId,
          );

          // Mapeia status do Mercado Pago
          if (mercadoPagoPayment.status === 'approved') {
            return {
              status: PaymentStatus.PAID,
              mercadoPagoPaymentId: payment.mercadoPagoPaymentId,
            };
          } else if (
            mercadoPagoPayment.status === 'rejected' ||
            mercadoPagoPayment.status === 'cancelled' ||
            mercadoPagoPayment.status === 'refunded' ||
            mercadoPagoPayment.status === 'charged_back'
          ) {
            return {
              status: PaymentStatus.FAIL,
              mercadoPagoPaymentId: payment.mercadoPagoPaymentId,
            };
          }
        } catch (error) {
          // Se não conseguir buscar, mantém PENDING
          console.warn('[Temporal Activity] Erro ao buscar pagamento no Mercado Pago:', error.message);
        }
      }

      // Retorna PENDING se ainda não foi processado
      return { status: PaymentStatus.PENDING };
    } catch (error) {
      console.error('[Temporal Activity] Erro ao verificar status:', error);
      return { status: PaymentStatus.PENDING };
    }
  }

  /**
   * Activity: Atualiza status do pagamento no banco de dados
   */
  async updatePaymentStatus(
    paymentId: string,
    status: PaymentStatus,
    mercadoPagoPaymentId?: string,
    preferenceId?: string,
  ): Promise<void> {
    try {
      const payment = await this.paymentRepository.findById(paymentId);
      if (!payment) {
        throw new Error(`Pagamento ${paymentId} não encontrado`);
      }

      payment.updateStatus(status);
      if (mercadoPagoPaymentId) {
        payment.setMercadoPagoPaymentId(mercadoPagoPaymentId);
      }
      if (preferenceId && !payment.mercadoPagoPreferenceId) {
        payment.setMercadoPagoPreferenceId(preferenceId);
      }

      await this.paymentRepository.update(payment);
      console.log(`[Temporal Activity] Pagamento ${paymentId} atualizado para status ${status}`);
    } catch (error) {
      console.error('[Temporal Activity] Erro ao atualizar status:', error);
      throw error;
    }
  }
}
