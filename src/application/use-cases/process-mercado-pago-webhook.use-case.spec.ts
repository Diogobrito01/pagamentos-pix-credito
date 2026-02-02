import { Test, TestingModule } from '@nestjs/testing';
import { ProcessMercadoPagoWebhookUseCase } from './process-mercado-pago-webhook.use-case';
import { PaymentRepository } from '../../domain/repositories/payment.repository.interface';
import { MercadoPagoService } from '../../infrastructure/external/mercado-pago.service';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';

describe('ProcessMercadoPagoWebhookUseCase', () => {
  let useCase: ProcessMercadoPagoWebhookUseCase;
  let paymentRepository: jest.Mocked<PaymentRepository>;
  let mercadoPagoService: jest.Mocked<MercadoPagoService>;

  const mockPayment: Payment = Payment.create(
    '12345678909',
    'Pagamento de Teste',
    100.5,
    PaymentMethod.CREDIT_CARD,
  );

  beforeEach(async () => {
    const mockRepository = {
      findById: jest.fn(),
      findAll: jest.fn().mockResolvedValue([]),
      update: jest.fn(),
    };

    const mockMercadoPagoService = {
      getPayment: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProcessMercadoPagoWebhookUseCase,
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

    useCase = module.get<ProcessMercadoPagoWebhookUseCase>(
      ProcessMercadoPagoWebhookUseCase,
    );
    paymentRepository = module.get('PaymentRepository');
    mercadoPagoService = module.get(MercadoPagoService);
  });

  it('deve estar definido', () => {
    expect(useCase).toBeDefined();
  });

  it('deve ignorar notificações que não são de pagamento', async () => {
    const result = await useCase.execute({
      type: 'preference',
      data: { id: '123' },
    });

    expect(result.processed).toBe(false);
    expect(mercadoPagoService.getPayment).not.toHaveBeenCalled();
  });

  it('deve processar notificação de pagamento e atualizar status para PAID', async () => {
    const payment = Payment.create(
      '12345678909',
      'Pagamento de Teste',
      100.5,
      PaymentMethod.CREDIT_CARD,
    );
    (payment as any).id = 'payment-id-123';
    
    const mercadoPagoPayment = {
      id: 'mp-payment-123',
      status: 'approved',
      external_reference: 'payment-id-123',
      preference_id: 'pref-123',
    };

    mercadoPagoService.getPayment.mockResolvedValue(mercadoPagoPayment);
    paymentRepository.findById.mockResolvedValue(payment);
    paymentRepository.update.mockResolvedValue(payment);

    const result = await useCase.execute({
      type: 'payment',
      data: { id: 'mp-payment-123' },
    });

    expect(result.processed).toBe(true);
    expect(payment.status).toBe(PaymentStatus.PAID);
    expect(payment.mercadoPagoPaymentId).toBe('mp-payment-123');
    expect(paymentRepository.update).toHaveBeenCalledWith(payment);
  });

  it('deve processar notificação de pagamento e atualizar status para FAIL', async () => {
    const payment = Payment.create(
      '12345678909',
      'Pagamento de Teste',
      100.5,
      PaymentMethod.CREDIT_CARD,
    );
    (payment as any).id = 'payment-id-456';
    
    const mercadoPagoPayment = {
      id: 'mp-payment-123',
      status: 'rejected',
      external_reference: 'payment-id-456',
      preference_id: 'pref-123',
    };

    mercadoPagoService.getPayment.mockResolvedValue(mercadoPagoPayment);
    paymentRepository.findById.mockResolvedValue(payment);
    paymentRepository.update.mockResolvedValue(payment);

    const result = await useCase.execute({
      type: 'payment',
      data: { id: 'mp-payment-123' },
    });

    expect(result.processed).toBe(true);
    expect(payment.status).toBe(PaymentStatus.FAIL);
    expect(payment.mercadoPagoPaymentId).toBe('mp-payment-123');
  });

  it('deve tratar pagamento não encontrado no Mercado Pago', async () => {
    mercadoPagoService.getPayment.mockRejectedValue(
      new Error('Pagamento não encontrado'),
    );

    const result = await useCase.execute({
      type: 'payment',
      data: { id: 'id-invalido' },
    });

    expect(result.processed).toBe(false);
    expect(paymentRepository.findById).not.toHaveBeenCalled();
  });

  it('deve tratar pagamento não encontrado no banco de dados local', async () => {
    const mercadoPagoPayment = {
      id: 'mp-payment-123',
      status: 'approved',
      external_reference: 'id-inexistente',
      preference_id: 'pref-123',
    };

    mercadoPagoService.getPayment.mockResolvedValue(mercadoPagoPayment);
    paymentRepository.findById.mockResolvedValue(null);
    paymentRepository.findAll.mockResolvedValue([]);

    const result = await useCase.execute({
      type: 'payment',
      data: { id: 'mp-payment-123' },
    });

    expect(result.processed).toBe(false);
    expect(paymentRepository.update).not.toHaveBeenCalled();
  });

  it('deve encontrar pagamento por preference_id como fallback', async () => {
    const mercadoPagoPayment = {
      id: 'mp-payment-123',
      status: 'approved',
      external_reference: null,
      preference_id: 'pref-123',
    };

    const paymentWithPreference = Payment.create(
      '12345678909',
      'Pagamento de Teste',
      100.5,
      PaymentMethod.CREDIT_CARD,
    );
    paymentWithPreference.setMercadoPagoPreferenceId('pref-123');

    mercadoPagoService.getPayment.mockResolvedValue(mercadoPagoPayment);
    paymentRepository.findById.mockResolvedValue(null);
    paymentRepository.findAll.mockResolvedValue([paymentWithPreference]);
    paymentRepository.update.mockResolvedValue(paymentWithPreference);

    const result = await useCase.execute({
      type: 'payment',
      data: { id: 'mp-payment-123' },
    });

    expect(result.processed).toBe(true);
    expect(paymentRepository.update).toHaveBeenCalled();
  });

  it('deve tratar status pendente', async () => {
    const payment = Payment.create(
      '12345678909',
      'Pagamento de Teste',
      100.5,
      PaymentMethod.CREDIT_CARD,
    );
    (payment as any).id = 'payment-id-789';
    
    const mercadoPagoPayment = {
      id: 'mp-payment-123',
      status: 'pending',
      external_reference: 'payment-id-789',
      preference_id: 'pref-123',
    };

    mercadoPagoService.getPayment.mockResolvedValue(mercadoPagoPayment);
    paymentRepository.findById.mockResolvedValue(payment);
    paymentRepository.update.mockResolvedValue(payment);

    const result = await useCase.execute({
      type: 'payment',
      data: { id: 'mp-payment-123' },
    });

    expect(result.processed).toBe(true);
    expect(payment.status).toBe(PaymentStatus.PENDING);
  });
});
