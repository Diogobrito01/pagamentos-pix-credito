import { Injectable, Inject } from '@nestjs/common';
import { PaymentRepository } from '../../domain/repositories/payment.repository.interface';
import { MercadoPagoService } from '../../infrastructure/external/mercado-pago.service';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';

// Interface para o use case (mantida para compatibilidade)
// O DTO de apresentação está em src/presentation/dto/mercado-pago-webhook.dto.ts
export interface MercadoPagoWebhookDto {
  type: string;
  data: {
    id: string;
  };
}

/**
 * Use Case para processar webhooks do Mercado Pago
 * 
 * Regras de Negócio:
 * - Processa apenas notificações do tipo 'payment'
 * - Busca pagamento por external_reference
 * - Fallback: busca por preference_id se external_reference não funcionar
 * - Atualiza status e mercadoPagoPaymentId no pagamento
 */
@Injectable()
export class ProcessMercadoPagoWebhookUseCase {
  constructor(
    @Inject('PaymentRepository')
    private readonly paymentRepository: PaymentRepository,
    private readonly mercadoPagoService: MercadoPagoService,
  ) {}

  async execute(dto: MercadoPagoWebhookDto): Promise<{ processed: boolean }> {
    const { type, data } = dto;

    if (type !== 'payment') {
      console.log(`[Webhook] Tipo de notificação ignorado: ${type}`);
      return { processed: false };
    }

    const mercadoPagoPaymentId = data.id;
    
    if (!mercadoPagoPaymentId) {
      console.log('[Webhook] ID do pagamento não fornecido');
      return { processed: false };
    }

    let mercadoPagoPayment;
    try {
      mercadoPagoPayment = await this.mercadoPagoService.getPayment(
        mercadoPagoPaymentId,
      );
    } catch (error) {
      console.error(`[Webhook] Erro ao buscar pagamento no Mercado Pago (ID: ${mercadoPagoPaymentId}):`, error.message);
      return { processed: false };
    }

    const externalReference = mercadoPagoPayment.external_reference;

    let payment = null;

    if (externalReference) {
      payment = await this.paymentRepository.findById(externalReference);
    }

    if (!payment && mercadoPagoPayment.preference_id) {
      const payments = await this.paymentRepository.findAll({
        paymentMethod: 'CREDIT_CARD',
      });
      payment = payments.find(
        (p) => p.mercadoPagoPreferenceId === mercadoPagoPayment.preference_id,
      );
    }

    if (!payment) {
      console.log(`[Webhook] Pagamento não encontrado no sistema (external_reference: ${externalReference}, preference_id: ${mercadoPagoPayment.preference_id})`);
      return { processed: false };
    }

    console.log(`[Webhook] Pagamento encontrado: ${payment.id}, status atual: ${payment.status}`);

    let status = PaymentStatus.PENDING;

    if (mercadoPagoPayment.status === 'approved') {
      status = PaymentStatus.PAID;
    } else if (
      mercadoPagoPayment.status === 'rejected' ||
      mercadoPagoPayment.status === 'cancelled' ||
      mercadoPagoPayment.status === 'refunded' ||
      mercadoPagoPayment.status === 'charged_back'
    ) {
      status = PaymentStatus.FAIL;
    }

    payment.updateStatus(status);
    payment.setMercadoPagoPaymentId(mercadoPagoPaymentId);
    await this.paymentRepository.update(payment);

    return { processed: true };
  }
}
