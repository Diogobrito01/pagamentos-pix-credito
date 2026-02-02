import { Test, TestingModule } from '@nestjs/testing';
import { ListPaymentsUseCase } from './list-payments.use-case';
import { PaymentRepository } from '../../domain/repositories/payment.repository.interface';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';

describe('ListPaymentsUseCase', () => {
  let useCase: ListPaymentsUseCase;
  let paymentRepository: jest.Mocked<PaymentRepository>;

  const mockPayment: Payment = Payment.create(
    '12345678909',
    'Pagamento de Teste',
    100.5,
    PaymentMethod.PIX,
  );

  beforeEach(async () => {
    const mockRepository = {
      findAll: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListPaymentsUseCase,
        {
          provide: 'PaymentRepository',
          useValue: mockRepository,
        },
      ],
    }).compile();

    useCase = module.get<ListPaymentsUseCase>(ListPaymentsUseCase);
    paymentRepository = module.get('PaymentRepository');
  });

  it('deve estar definido', () => {
    expect(useCase).toBeDefined();
  });

  it('deve listar todos os pagamentos quando nenhum filtro é fornecido', async () => {
    const payments = [mockPayment];
    paymentRepository.findAll.mockResolvedValue(payments);

    const result = await useCase.execute({});

    expect(result).toEqual(payments);
    expect(paymentRepository.findAll).toHaveBeenCalledWith({});
  });

  it('deve filtrar pagamentos por CPF', async () => {
    const payments = [mockPayment];
    paymentRepository.findAll.mockResolvedValue(payments);

    const result = await useCase.execute({ cpf: '12345678909' });

    expect(result).toEqual(payments);
    expect(paymentRepository.findAll).toHaveBeenCalledWith({
      cpf: '12345678909',
    });
  });

  it('deve filtrar pagamentos por método de pagamento', async () => {
    const payments = [mockPayment];
    paymentRepository.findAll.mockResolvedValue(payments);

    const result = await useCase.execute({ paymentMethod: PaymentMethod.PIX });

    expect(result).toEqual(payments);
    expect(paymentRepository.findAll).toHaveBeenCalledWith({
      paymentMethod: PaymentMethod.PIX,
    });
  });

  it('deve filtrar pagamentos por status', async () => {
    const payments = [mockPayment];
    paymentRepository.findAll.mockResolvedValue(payments);

    const result = await useCase.execute({ status: PaymentStatus.PENDING });

    expect(result).toEqual(payments);
    expect(paymentRepository.findAll).toHaveBeenCalledWith({
      status: PaymentStatus.PENDING,
    });
  });

  it('deve filtrar pagamentos por múltiplos critérios', async () => {
    const payments = [mockPayment];
    paymentRepository.findAll.mockResolvedValue(payments);

    const result = await useCase.execute({
      cpf: '12345678909',
      paymentMethod: PaymentMethod.PIX,
      status: PaymentStatus.PENDING,
    });

    expect(result).toEqual(payments);
    expect(paymentRepository.findAll).toHaveBeenCalledWith({
      cpf: '12345678909',
      paymentMethod: PaymentMethod.PIX,
      status: PaymentStatus.PENDING,
    });
  });

  it('deve retornar array vazio quando nenhum pagamento corresponde aos filtros', async () => {
    paymentRepository.findAll.mockResolvedValue([]);

    const result = await useCase.execute({ cpf: '99999999999' });

    expect(result).toEqual([]);
    expect(paymentRepository.findAll).toHaveBeenCalledWith({
      cpf: '99999999999',
    });
  });
});
