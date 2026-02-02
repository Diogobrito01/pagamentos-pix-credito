import { PaymentMethod } from '../enums/payment-method.enum';
import { PaymentStatus } from '../enums/payment-status.enum';

export class Payment {
  constructor(
    public id: string,
    public cpf: string,
    public description: string,
    public amount: number,
    public paymentMethod: PaymentMethod,
    public status: PaymentStatus,
    public mercadoPagoPreferenceId?: string,
    public mercadoPagoPaymentId?: string,
    public createdAt?: Date,
    public updatedAt?: Date,
  ) {}

  static create(
    cpf: string,
    description: string,
    amount: number,
    paymentMethod: PaymentMethod,
  ): Payment {
    return new Payment(
      '',
      cpf,
      description,
      amount,
      paymentMethod,
      PaymentStatus.PENDING,
      undefined,
      undefined,
      new Date(),
      new Date(),
    );
  }

  updateStatus(status: PaymentStatus): void {
    this.status = status;
    this.updatedAt = new Date();
  }

  setMercadoPagoPreferenceId(preferenceId: string): void {
    this.mercadoPagoPreferenceId = preferenceId;
    this.updatedAt = new Date();
  }

  setMercadoPagoPaymentId(paymentId: string): void {
    this.mercadoPagoPaymentId = paymentId;
    this.updatedAt = new Date();
  }

  canBeUpdated(): boolean {
    return this.status === PaymentStatus.PENDING;
  }
}

