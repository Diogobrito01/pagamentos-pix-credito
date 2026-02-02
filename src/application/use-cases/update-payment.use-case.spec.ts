import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { UpdatePaymentUseCase } from './update-payment.use-case';
import { PaymentRepository } from '../../domain/repositories/payment.repository.interface';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';

describe('UpdatePaymentUseCase', () => {
  let useCase: UpdatePaymentUseCase;
  let repository: jest.Mocked<PaymentRepository>;

  beforeEach(async () => {
    const mockRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdatePaymentUseCase,
        {
          provide: 'PaymentRepository',
          useValue: mockRepository,
        },
      ],
    }).compile();

    useCase = module.get<UpdatePaymentUseCase>(UpdatePaymentUseCase);
    repository = module.get('PaymentRepository');
  });

  it('deve atualizar status de pagamento pendente', async () => {
    const paymentId = '123';
    const pendingPayment = Payment.create(
      '12345678901',
      'Teste',
      100,
      PaymentMethod.PIX,
    );
    pendingPayment.id = paymentId;

    repository.findById.mockResolvedValue(pendingPayment);
    repository.update.mockResolvedValue(pendingPayment);

    const result = await useCase.execute(paymentId, { status: PaymentStatus.PAID });

    expect(result.status).toBe(PaymentStatus.PAID);
    expect(repository.update).toHaveBeenCalledTimes(1);
  });

  it('deve lançar erro quando pagamento não existe', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(
      useCase.execute('123', { status: PaymentStatus.PAID }),
    ).rejects.toThrow(NotFoundException);
  });

  it('deve lançar erro quando pagamento não pode ser atualizado', async () => {
    const paidPayment = Payment.create(
      '12345678901',
      'Teste',
      100,
      PaymentMethod.PIX,
    );
    paidPayment.id = '123';
    paidPayment.updateStatus(PaymentStatus.PAID);

    repository.findById.mockResolvedValue(paidPayment);

    await expect(
      useCase.execute('123', { status: PaymentStatus.PENDING }),
    ).rejects.toThrow(BadRequestException);
  });
});

