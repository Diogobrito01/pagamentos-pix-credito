import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';
import { PaymentRepository } from '../../domain/repositories/payment.repository.interface';

export interface UpdatePaymentDto {
  status?: PaymentStatus;
}

@Injectable()
export class UpdatePaymentUseCase {
  constructor(
    @Inject('PaymentRepository')
    private readonly paymentRepository: PaymentRepository,
  ) {}

  async execute(id: string, dto: UpdatePaymentDto): Promise<Payment> {
    const payment = await this.paymentRepository.findById(id);

    if (!payment) {
      throw new NotFoundException(`Pagamento com ID ${id} não encontrado`);
    }

    if (!payment.canBeUpdated()) {
      throw new BadRequestException(
        'Pagamento não pode ser atualizado. Apenas pagamentos com status PENDING podem ser atualizados',
      );
    }

    if (dto.status) {
      if (!Object.values(PaymentStatus).includes(dto.status)) {
        throw new BadRequestException('Status inválido');
      }
      payment.updateStatus(dto.status);
    }

    return await this.paymentRepository.update(payment);
  }
}

