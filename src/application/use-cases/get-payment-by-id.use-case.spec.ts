import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { GetPaymentByIdUseCase } from './get-payment-by-id.use-case';
import { PaymentRepository } from '../../domain/repositories/payment.repository.interface';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';

describe('GetPaymentByIdUseCase', () => {
  let useCase: GetPaymentByIdUseCase;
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
        GetPaymentByIdUseCase,
        {
          provide: 'PaymentRepository',
          useValue: mockRepository,
        },
      ],
    }).compile();

    useCase = module.get<GetPaymentByIdUseCase>(GetPaymentByIdUseCase);
    repository = module.get('PaymentRepository');
  });

  it('deve retornar pagamento quando encontrado', async () => {
    const payment = Payment.create('12345678901', 'Teste', 100, PaymentMethod.PIX);
    payment.id = '123';

    repository.findById.mockResolvedValue(payment);

    const result = await useCase.execute('123');

    expect(result).toEqual(payment);
    expect(repository.findById).toHaveBeenCalledWith('123');
  });

  it('deve lançar erro quando pagamento não encontrado', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(useCase.execute('123')).rejects.toThrow(NotFoundException);
  });
});

