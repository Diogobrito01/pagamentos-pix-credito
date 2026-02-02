import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { CreatePaymentUseCase } from './create-payment.use-case';
import { PaymentRepository } from '../../domain/repositories/payment.repository.interface';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';

describe('CreatePaymentUseCase', () => {
  let useCase: CreatePaymentUseCase;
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
        CreatePaymentUseCase,
        {
          provide: 'PaymentRepository',
          useValue: mockRepository,
        },
      ],
    }).compile();

    useCase = module.get<CreatePaymentUseCase>(CreatePaymentUseCase);
    repository = module.get('PaymentRepository');
  });

  it('deve criar um pagamento PIX com sucesso', async () => {
    const dto = {
      cpf: '12345678909',
      description: 'Pagamento de serviços',
      amount: 100.5,
      paymentMethod: PaymentMethod.PIX,
    };

    const mockPayment = {
      id: '123',
      cpf: '12345678909',
      description: 'Pagamento de serviços',
      amount: 100.5,
      paymentMethod: PaymentMethod.PIX,
      status: PaymentStatus.PENDING,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    repository.create.mockResolvedValue(mockPayment as any);

    const result = await useCase.execute(dto);

    expect(result).toEqual(mockPayment);
    expect(repository.create).toHaveBeenCalledTimes(1);
  });

  it('deve lançar erro para CPF inválido', async () => {
    const dto = {
      cpf: '123',
      description: 'Pagamento de serviços',
      amount: 100.5,
      paymentMethod: PaymentMethod.PIX,
    };

    await expect(useCase.execute(dto)).rejects.toThrow(BadRequestException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('deve lançar erro para valor inválido', async () => {
    const dto = {
      cpf: '12345678909',
      description: 'Pagamento de serviços',
      amount: -10,
      paymentMethod: PaymentMethod.PIX,
    };

    await expect(useCase.execute(dto)).rejects.toThrow(BadRequestException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('deve lançar erro para descrição inválida', async () => {
    const dto = {
      cpf: '12345678909',
      description: 'AB',
      amount: 100.5,
      paymentMethod: PaymentMethod.PIX,
    };

    await expect(useCase.execute(dto)).rejects.toThrow(BadRequestException);
    expect(repository.create).not.toHaveBeenCalled();
  });
});

