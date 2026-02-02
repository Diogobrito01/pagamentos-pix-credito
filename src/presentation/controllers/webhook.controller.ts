import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { ProcessMercadoPagoWebhookUseCase } from '../../application/use-cases/process-mercado-pago-webhook.use-case';
import { MercadoPagoWebhookDto } from '../dto/mercado-pago-webhook.dto';

@ApiTags('Webhooks')
@Controller('api/webhook')
export class WebhookController {
  constructor(
    private readonly processMercadoPagoWebhookUseCase: ProcessMercadoPagoWebhookUseCase,
  ) {}

  @Post('mercado-pago')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Callback do Mercado Pago para atualizar status de pagamento',
    description: 'Recebe notificações do Mercado Pago quando há mudança no status de um pagamento. O formato esperado é: { "type": "payment", "data": { "id": "1234567890" } }',
  })
  @ApiBody({
    type: MercadoPagoWebhookDto,
    description: 'Payload do webhook do Mercado Pago. IMPORTANTE: O campo "data.id" deve conter o ID do pagamento no Mercado Pago (não o ID do nosso sistema). O Mercado Pago envia este ID automaticamente nas notificações.',
    examples: {
      payment: {
        summary: 'Notificação de pagamento',
        description: 'Exemplo de notificação quando um pagamento é processado. O "data.id" é o ID do pagamento no Mercado Pago (ex: 1234567890), não o ID do nosso sistema.',
        value: {
          type: 'payment',
          data: {
            id: '1234567890',
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Webhook processado com sucesso',
    schema: {
      type: 'object',
      properties: {
        received: {
          type: 'boolean',
          description: 'Indica se o webhook foi processado com sucesso',
          example: true,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Webhook recebido mas não processado (tipo inválido ou pagamento não encontrado)',
    schema: {
      type: 'object',
      properties: {
        received: {
          type: 'boolean',
          description: 'Indica se o webhook foi processado com sucesso',
          example: false,
        },
      },
    },
  })
  async mercadoPagoWebhook(@Body() body: MercadoPagoWebhookDto): Promise<{ received: boolean }> {
    try {
      const result = await this.processMercadoPagoWebhookUseCase.execute(body);
      return { received: result.processed };
    } catch (error) {
      console.error('Erro ao processar webhook do Mercado Pago:', error);
      return { received: false };
    }
  }
}

