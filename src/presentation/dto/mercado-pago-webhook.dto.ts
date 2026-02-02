import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsObject, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class MercadoPagoWebhookDataDto {
  @ApiProperty({
    description: 'ID do pagamento no Mercado Pago (não o ID do nosso sistema). Este é o ID que o Mercado Pago envia automaticamente nas notificações.',
    example: '1234567890',
  })
  @IsString()
  @IsNotEmpty()
  id: string;
}

export class MercadoPagoWebhookDto {
  @ApiProperty({
    description: 'Tipo de notificação. Deve ser "payment" para processar.',
    example: 'payment',
    enum: ['payment'],
  })
  @IsString()
  @IsNotEmpty()
  type: string;

  @ApiProperty({
    description: 'Dados da notificação contendo o ID do pagamento',
    type: MercadoPagoWebhookDataDto,
  })
  @IsObject()
  @ValidateNested()
  @Type(() => MercadoPagoWebhookDataDto)
  data: MercadoPagoWebhookDataDto;
}
