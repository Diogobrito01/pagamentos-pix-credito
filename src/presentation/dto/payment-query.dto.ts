import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, ValidateIf } from 'class-validator';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { PaymentStatus } from '../../domain/enums/payment-status.enum';
import { IsValidCPF } from '../../shared/validators/cpf.validator';

export class PaymentQueryDto {
  @ApiProperty({
    description: 'Filtrar por CPF (aceita com ou sem formatação: 123.456.789-09 ou 12345678909)',
    required: false,
    example: '12345678909',
  })
  @IsOptional()
  @ValidateIf((o) => o.cpf !== undefined && o.cpf !== null && o.cpf !== '')
  @IsString({ message: 'CPF deve ser uma string' })
  @IsValidCPF({ message: 'CPF inválido. Se informado, o CPF deve estar correto e conter 11 dígitos válidos.' })
  cpf?: string;

  @ApiProperty({
    description: 'Filtrar por método de pagamento',
    enum: PaymentMethod,
    required: false,
  })
  @IsOptional()
  @IsEnum(PaymentMethod, { message: 'Método de pagamento inválido. Valores permitidos: PIX, CREDIT_CARD' })
  paymentMethod?: PaymentMethod;

  @ApiProperty({
    description: 'Filtrar por status',
    enum: PaymentStatus,
    required: false,
  })
  @IsOptional()
  @IsEnum(PaymentStatus, { message: 'Status inválido. Valores permitidos: PENDING, PAID, FAIL' })
  status?: PaymentStatus;
}

