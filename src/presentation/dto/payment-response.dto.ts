import { ApiProperty } from '@nestjs/swagger';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';

export class PaymentResponseDto {
  @ApiProperty({ description: 'ID único do pagamento' })
  id: string;

  @ApiProperty({ description: 'CPF do cliente' })
  cpf: string;

  @ApiProperty({ description: 'Descrição da cobrança' })
  description: string;

  @ApiProperty({ description: 'Valor da transação' })
  amount: number;

  @ApiProperty({ description: 'Método de pagamento', enum: PaymentMethod })
  paymentMethod: PaymentMethod;

  @ApiProperty({ description: 'Status do pagamento', enum: PaymentStatus })
  status: PaymentStatus;

  @ApiProperty({
    description: 'ID da preferência do Mercado Pago',
    required: false,
  })
  mercadoPagoPreferenceId?: string;

  @ApiProperty({
    description: 'ID do pagamento no Mercado Pago',
    required: false,
  })
  mercadoPagoPaymentId?: string;

  @ApiProperty({
    description: 'URL de checkout do Mercado Pago (init_point). Disponível apenas para pagamentos com CREDIT_CARD.',
    required: false,
    example: 'https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=3175458354-1dcb083a-243c-4f44-83c8-e60faa170977',
  })
  initPoint?: string;

  @ApiProperty({ description: 'Data de criação' })
  createdAt: Date;

  @ApiProperty({ description: 'Data de atualização' })
  updatedAt: Date;
}

