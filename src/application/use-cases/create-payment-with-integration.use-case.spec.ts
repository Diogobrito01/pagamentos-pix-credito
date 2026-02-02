import { Test, TestingModule } from '@nestjs/testing';
import { CreatePaymentWithIntegrationUseCase } from './create-payment-with-integration.use-case';
import { CreatePaymentUseCase } from './create-payment.use-case';
import { ProcessCreditCardPaymentUseCase } from './process-credit-card-payment.use-case';
import { StartPaymentWorkflowUseCase } from './start-payment-workflow.use-case';
import { ConfigService } from '@nestjs/config';
import { PaymentRepository } from '../../domain/repositories/payment.repository.interface';
import { MercadoPagoService } from '../../infrastructure/external/mercado-pago.service';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';

describe('CreatePaymentWithIntegrationUseCase', () => {
  let useCase: CreatePaymentWithIntegrationUseCase;
  let createPaymentUseCase: jest.Mocked<CreatePaymentUseCase>;
  let processCreditCardPaymentUseCase: jest.Mocked<ProcessCreditCardPaymentUseCase>;
  let startPaymentWorkflowUseCase: jest.Mocked<StartPaymentWorkflowUseCase>;
  let configService: jest.Mocked<ConfigService>;
  let paymentRepository: jest.Mocked<PaymentRepository>;

  const mockPayment: Payment = Payment.create(
    '12345678909',
    'Pagamento de Teste',
    100.5,
    PaymentMethod.PIX,
  );

  beforeEach(async () => {
    const mockCreatePaymentUseCase = {
      execute: jest.fn(),
    };

    const mockProcessCreditCardPaymentUseCase = {
      execute: jest.fn(),
    };

    const mockStartPaymentWorkflowUseCase = {
      execute: jest.fn(),
    };

    const mockConfigService = {
      get: jest.fn().mockReturnValue(null),
    };

    const mockRepository = {
      findById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreatePaymentWithIntegrationUseCase,
        {
          provide: CreatePaymentUseCase,
          useValue: mockCreatePaymentUseCase,
        },
        {
          provide: ProcessCreditCardPaymentUseCase,
          useValue: mockProcessCreditCardPaymentUseCase,
        },
        {
          provide: StartPaymentWorkflowUseCase,
          useValue: mockStartPaymentWorkflowUseCase,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: 'PaymentRepository',
          useValue: mockRepository,
        },
        {
          provide: MercadoPagoService,
          useValue: {},
        },
      ],
    }).compile();

    useCase = module.get<CreatePaymentWithIntegrationUseCase>(
      CreatePaymentWithIntegrationUseCase,
    );
    createPaymentUseCase = module.get(CreatePaymentUseCase);
    processCreditCardPaymentUseCase = module.get(ProcessCreditCardPaymentUseCase);
    startPaymentWorkflowUseCase = module.get(StartPaymentWorkflowUseCase);
    configService = module.get(ConfigService);
    paymentRepository = module.get('PaymentRepository');
  });

  it('deve estar definido', () => {
    expect(useCase).toBeDefined();
  });

  describe('Pagamentos PIX', () => {
    it('deve criar pagamento PIX sem integração', async () => {
      const pixPayment = Payment.create(
        '12345678909',
        'Pagamento de Teste',
        100.5,
        PaymentMethod.PIX,
      );

      createPaymentUseCase.execute.mockResolvedValue(pixPayment);

      const result = await useCase.execute({
        cpf: '12345678909',
        description: 'Pagamento de Teste',
        amount: 100.5,
        paymentMethod: PaymentMethod.PIX,
      });

      expect(result.payment).toEqual(pixPayment);
      expect(result.mercadoPagoData).toBeUndefined();
      expect(createPaymentUseCase.execute).toHaveBeenCalled();
      expect(processCreditCardPaymentUseCase.execute).not.toHaveBeenCalled();
      expect(startPaymentWorkflowUseCase.execute).not.toHaveBeenCalled();
    });
  });

  describe('Pagamentos com Cartão de Crédito', () => {
    const creditCardPayment = Payment.create(
      '12345678909',
      'Pagamento de Teste',
      100.5,
      PaymentMethod.CREDIT_CARD,
    );

    beforeEach(() => {
      (creditCardPayment as any).id = 'test-payment-id-123';
      createPaymentUseCase.execute.mockResolvedValue(creditCardPayment);
    });

    it('deve usar Temporal.io quando configurado', async () => {
      configService.get.mockImplementation((key: string) => {
        if (key === 'TEMPORAL_ADDRESS') return 'localhost:7233';
        return null;
      });
      // Recria use case para pegar nova configuração
      const useCaseWithTemporal = new CreatePaymentWithIntegrationUseCase(
        createPaymentUseCase as any,
        processCreditCardPaymentUseCase as any,
        startPaymentWorkflowUseCase as any,
        configService as any,
        paymentRepository as any,
        {} as any,
      );
      startPaymentWorkflowUseCase.execute.mockResolvedValue({
        workflowId: 'workflow-123',
        runId: 'run-123',
        preferenceId: 'pref-123',
        initPoint: 'https://mercadopago.com/checkout',
      });

      const result = await useCaseWithTemporal.execute({
        cpf: '12345678909',
        description: 'Pagamento de Teste',
        amount: 100.5,
        paymentMethod: PaymentMethod.CREDIT_CARD,
      });

      expect(result.payment).toEqual(creditCardPayment);
      expect(result.mercadoPagoData).toEqual({
        preferenceId: 'pref-123',
        initPoint: 'https://mercadopago.com/checkout',
      });
      expect(startPaymentWorkflowUseCase.execute).toHaveBeenCalled();
      expect(processCreditCardPaymentUseCase.execute).not.toHaveBeenCalled();
    });

    it('deve usar processamento direto quando Temporal.io não está configurado', async () => {
      configService.get.mockImplementation((key: string) => {
        if (key === 'TEMPORAL_ADDRESS') return null;
        return null;
      });
      processCreditCardPaymentUseCase.execute.mockResolvedValue({
        preferenceId: 'pref-123',
        initPoint: 'https://mercadopago.com/checkout',
      });

      const result = await useCase.execute({
        cpf: '12345678909',
        description: 'Pagamento de Teste',
        amount: 100.5,
        paymentMethod: PaymentMethod.CREDIT_CARD,
      });

      expect(result.payment).toEqual(creditCardPayment);
      expect(result.mercadoPagoData).toEqual({
        preferenceId: 'pref-123',
        initPoint: 'https://mercadopago.com/checkout',
      });
      expect(processCreditCardPaymentUseCase.execute).toHaveBeenCalled();
      expect(startPaymentWorkflowUseCase.execute).not.toHaveBeenCalled();
    });

    it('deve fazer fallback para processamento direto quando Temporal.io falha', async () => {
      configService.get.mockImplementation((key: string) => {
        if (key === 'TEMPORAL_ADDRESS') return 'localhost:7233';
        return null;
      });
      startPaymentWorkflowUseCase.execute.mockRejectedValue(
        new Error('Erro do Temporal'),
      );
      processCreditCardPaymentUseCase.execute.mockResolvedValue({
        preferenceId: 'pref-123',
        initPoint: 'https://mercadopago.com/checkout',
      });

      const result = await useCase.execute({
        cpf: '12345678909',
        description: 'Pagamento de Teste',
        amount: 100.5,
        paymentMethod: PaymentMethod.CREDIT_CARD,
      });

      expect(result.payment).toEqual(creditCardPayment);
      expect(result.mercadoPagoData).toEqual({
        preferenceId: 'pref-123',
        initPoint: 'https://mercadopago.com/checkout',
      });
      expect(processCreditCardPaymentUseCase.execute).toHaveBeenCalled();
    });

    it('deve tratar workflow sem preferenceId imediato', async () => {
      configService.get.mockImplementation((key: string) => {
        if (key === 'TEMPORAL_ADDRESS') return 'localhost:7233';
        return null;
      });
      const useCaseWithTemporal = new CreatePaymentWithIntegrationUseCase(
        createPaymentUseCase as any,
        processCreditCardPaymentUseCase as any,
        startPaymentWorkflowUseCase as any,
        configService as any,
        paymentRepository as any,
        {} as any,
      );
      startPaymentWorkflowUseCase.execute.mockResolvedValue({
        workflowId: 'workflow-123',
        runId: 'run-123',
      });
      const paymentWithPreference = Payment.create(
        '12345678909',
        'Pagamento de Teste',
        100.5,
        PaymentMethod.CREDIT_CARD,
      );
      paymentWithPreference.setMercadoPagoPreferenceId('pref-123');
      (paymentWithPreference as any).id = 'test-payment-id-123';
      paymentRepository.findById.mockResolvedValue(paymentWithPreference);

      const setTimeoutSpy = jest.spyOn(global, 'setTimeout').mockImplementation((callback: any) => {
        callback();
        return {} as any;
      });

      const result = await useCaseWithTemporal.execute({
        cpf: '12345678909',
        description: 'Pagamento de Teste',
        amount: 100.5,
        paymentMethod: PaymentMethod.CREDIT_CARD,
      });

      setTimeoutSpy.mockRestore();

      expect(result.payment.mercadoPagoPreferenceId).toBe('pref-123');
      expect(result.mercadoPagoData?.preferenceId).toBe('pref-123');
      expect(paymentRepository.findById).toHaveBeenCalledWith('test-payment-id-123');
    });
  });
});
