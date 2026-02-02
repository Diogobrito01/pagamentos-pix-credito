import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsEnum, IsNotEmpty, Length, Matches } from 'class-validator';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { IsValidCPF } from '../../shared/validators/cpf.validator';
import { IsValidMonetaryAmount } from '../../shared/validators/monetary-amount.validator';

export class CreatePaymentDto {
  @ApiProperty({
    description: 'CPF do cliente (aceita com ou sem formatação: 123.456.789-09 ou 12345678909)',
    example: '12345678909',
    minLength: 11,
    maxLength: 14,
    required: true,
  })
  @IsNotEmpty({ message: 'CPF é obrigatório' })
  @IsString({ message: 'CPF deve ser uma string' })
  @IsValidCPF({ message: 'CPF inválido. Verifique se o CPF está correto e contém 11 dígitos válidos.' })
  cpf: string;

  @ApiProperty({
    description: 'Descrição da cobrança',
    example: 'Pagamento de serviços',
    minLength: 3,
    maxLength: 255,
    required: true,
  })
  @IsNotEmpty({ message: 'Descrição é obrigatória' })
  @IsString({ message: 'Descrição deve ser uma string' })
  @Length(3, 255, { message: 'Descrição deve ter entre 3 e 255 caracteres' })
  @Matches(/^[a-zA-Z0-9\s\-_.,áàâãéèêíïóôõöúçñÁÀÂÃÉÈÊÍÏÓÔÕÖÚÇÑ]+$/, {
    message: 'Descrição contém caracteres inválidos. Use apenas letras, números, espaços e os seguintes caracteres: -_.,',
  })
  description: string;

  @ApiProperty({
    description: 'Valor da transação em reais (R$)',
    example: 100.50,
    minimum: 0.01,
    maximum: 999999999.99,
    required: true,
  })
  @IsNotEmpty({ message: 'Valor é obrigatório' })
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Valor deve ser um número com no máximo 2 casas decimais' },
  )
  @IsValidMonetaryAmount({
    message: 'Valor monetário inválido. Deve estar entre R$ 0,01 e R$ 999.999.999,99 com no máximo 2 casas decimais.',
  })
  amount: number;

  @ApiProperty({
    description: 'Método de pagamento',
    enum: PaymentMethod,
    example: PaymentMethod.PIX,
    required: true,
  })
  @IsNotEmpty({ message: 'Método de pagamento é obrigatório' })
  @IsEnum(PaymentMethod, { message: 'Método de pagamento inválido. Valores permitidos: PIX, CREDIT_CARD' })
  paymentMethod: PaymentMethod;
}

