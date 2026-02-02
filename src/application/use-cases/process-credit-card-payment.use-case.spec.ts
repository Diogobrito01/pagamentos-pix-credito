import { Test, TestingModule } from '@nestjs/testing';
import { ProcessCreditCardPaymentUseCase } from './process-credit-card-payment.use-case';
import { PaymentRepository } from '../../domain/repositories/payment.repository.interface';
import { MercadoPagoService } from '../../infrastructure/external/mercado-pago.service';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { NotFoundException } from '@nestjs/common';

describe('ProcessCreditCardPaymentUseCase', () => {
  let useCase: ProcessCreditCardPaymentUseCase;
  let paymentRepository: jest.Mocked<PaymentRepository>;
  let mercadoPagoService: jest.Mocked<MercadoPagoService>;

  const mockPayment: Payment = Payment.create(
    '12345678909',
    'Pagamento de Teste',
    100.5,
    PaymentMethod.CREDIT_CARD,
  );

  const mockPreference = {
    id: 'preference-123',
    init_point: 'https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=preference-123',
  };

  beforeEach(async () => {
    const mockRepository = {
      findById: jest.fn(),
      update: jest.fn(),
    };

    const mockMercadoPagoService = {
      createPreference: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProcessCreditCardPaymentUseCase,
        {
          provide: 'PaymentRepository',
          useValue: mockRepository,
        },
        {
          provide: MercadoPagoService,
          useValue: mockMercadoPagoService,
        },
      ],
    }).compile();

    useCase = module.get<ProcessCreditCardPaymentUseCase>(
      ProcessCreditCardPaymentUseCase,
    );
    paymentRepository = module.get('PaymentRepository');
    mercadoPagoService = module.get(MercadoPagoService);
  });

  it('deve estar definido', () => {
    expect(useCase).toBeDefined();
  });

  it('deve criar preferência e atualizar pagamento', async () => {
    paymentRepository.findById.mockResolvedValue(mockPayment);
    mercadoPagoService.createPreference.mockResolvedValue(mockPreference);
    paymentRepository.update.mockResolvedValue(mockPayment);

    const result = await useCase.execute(mockPayment.id);

    expect(result).toEqual({
      preferenceId: mockPreference.id,
      initPoint: mockPreference.init_point,
    });
    expect(paymentRepository.findById).toHaveBeenCalledWith(mockPayment.id);
    expect(mercadoPagoService.createPreference).toHaveBeenCalledWith(
      {
        title: mockPayment.description,
        quantity: 1,
        unit_price: mockPayment.amount,
        description: mockPayment.description,
      },
      mockPayment.id,
      mockPayment.cpf,
    );
    expect(mockPayment.mercadoPagoPreferenceId).toBe(mockPreference.id);
    expect(paymentRepository.update).toHaveBeenCalledWith(mockPayment);
  });

  it('deve lançar NotFoundException quando pagamento não existe', async () => {
    paymentRepository.findById.mockResolvedValue(null);

    await expect(useCase.execute('id-inexistente')).rejects.toThrow(
      NotFoundException,
    );
    expect(paymentRepository.findById).toHaveBeenCalledWith('id-inexistente');
    expect(mercadoPagoService.createPreference).not.toHaveBeenCalled();
  });

  it('deve tratar erros do serviço Mercado Pago', async () => {
    paymentRepository.findById.mockResolvedValue(mockPayment);
    mercadoPagoService.createPreference.mockRejectedValue(
      new Error('Erro do Mercado Pago'),
    );

    await expect(useCase.execute(mockPayment.id)).rejects.toThrow(
      'Erro do Mercado Pago',
    );
    expect(paymentRepository.update).not.toHaveBeenCalled();
  });
});
