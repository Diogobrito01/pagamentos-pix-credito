import { Injectable, Inject } from '@nestjs/common';
import { Payment } from '../../domain/entities/payment.entity';
import {
  PaymentRepository,
  PaymentFilters,
} from '../../domain/repositories/payment.repository.interface';

@Injectable()
export class ListPaymentsUseCase {
  constructor(
    @Inject('PaymentRepository')
    private readonly paymentRepository: PaymentRepository,
  ) {}

  async execute(filters?: PaymentFilters): Promise<Payment[]> {
    return await this.paymentRepository.findAll(filters);
  }
}

