import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, ValidateIf } from 'class-validator';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';

export class UpdatePaymentDto {
  @ApiProperty({
    description: 'Status do pagamento. Apenas pagamentos com status PENDING podem ser atualizados. Este campo é obrigatório quando informado.',
    enum: PaymentStatus,
    example: PaymentStatus.PAID,
    required: true,
    enumName: 'PaymentStatus',
  })
  @ValidateIf((o) => o.status !== undefined && o.status !== null)
  @IsNotEmpty({ message: 'Status é obrigatório quando informado. Não pode ser vazio.' })
  @IsEnum(PaymentStatus, { message: 'Status inválido. Valores permitidos: PENDING, PAID, FAIL' })
  status: PaymentStatus;
}

