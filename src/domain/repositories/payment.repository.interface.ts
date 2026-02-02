import { Payment } from '../entities/payment.entity';

export interface PaymentRepository {
  create(payment: Payment): Promise<Payment>;
  findById(id: string): Promise<Payment | null>;
  findAll(filters?: PaymentFilters): Promise<Payment[]>;
  update(payment: Payment): Promise<Payment>;
}

export interface PaymentFilters {
  cpf?: string;
  paymentMethod?: string;
  status?: string;
}

