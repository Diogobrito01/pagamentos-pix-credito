import { Injectable, BadRequestException, Inject } from '@nestjs/common';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentRepository } from '../../domain/repositories/payment.repository.interface';
import { PaymentValidatorService } from '../../domain/services/payment-validator.service';

export interface CreatePaymentDto {
  cpf: string;
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
}

@Injectable()
export class CreatePaymentUseCase {
  constructor(
    @Inject('PaymentRepository')
    private readonly paymentRepository: PaymentRepository,
  ) {}

  async execute(dto: CreatePaymentDto): Promise<Payment> {
    if (!PaymentValidatorService.validateCPF(dto.cpf)) {
      throw new BadRequestException('CPF inválido');
    }

    if (!PaymentValidatorService.validateAmount(dto.amount)) {
      throw new BadRequestException(
        'Valor inválido. Deve estar entre R$ 0,01 e R$ 999.999,99',
      );
    }

    if (!PaymentValidatorService.validateDescription(dto.description)) {
      throw new BadRequestException(
        'Descrição inválida. Deve ter entre 3 e 255 caracteres',
      );
    }

    if (!Object.values(PaymentMethod).includes(dto.paymentMethod)) {
      throw new BadRequestException('Método de pagamento inválido');
    }

    const normalizedCPF = dto.cpf.replace(/\D/g, '');

    const payment = Payment.create(
      normalizedCPF,
      dto.description.trim(),
      dto.amount,
      dto.paymentMethod,
    );

    return await this.paymentRepository.create(payment);
  }
}

