import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentRepository } from '../../domain/repositories/payment.repository.interface';
import { MercadoPagoService } from '../../infrastructure/external/mercado-pago.service';

@Injectable()
export class ProcessCreditCardPaymentUseCase {
  constructor(
    @Inject('PaymentRepository')
    private readonly paymentRepository: PaymentRepository,
    private readonly mercadoPagoService: MercadoPagoService,
  ) {}

  async execute(paymentId: string): Promise<{ preferenceId: string; initPoint: string }> {
    const payment = await this.paymentRepository.findById(paymentId);

    if (!payment) {
      throw new NotFoundException(`Pagamento com ID ${paymentId} não encontrado`);
    }

    const preference = await this.mercadoPagoService.createPreference(
      {
        title: payment.description,
        quantity: 1,
        unit_price: payment.amount,
        description: payment.description,
      },
      payment.id,
      payment.cpf,
    );

    payment.setMercadoPagoPreferenceId(preference.id);
    await this.paymentRepository.update(payment);

    return {
      preferenceId: preference.id,
      initPoint: preference.init_point,
    };
  }
}

