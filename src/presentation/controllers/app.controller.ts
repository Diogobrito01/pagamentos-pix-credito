import { Controller, Get, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Response } from 'express';

@ApiTags('App')
@Controller()
export class AppController {
  @Get()
  @ApiOperation({ summary: 'Informações da API' })
  @ApiResponse({
    status: 200,
    description: 'Informações da API e links úteis',
  })
  getRoot(@Res() res: Response) {
    const port = process.env.PORT || 3000;
    return res.json({
      name: 'Payment API',
      version: '1.0.0',
      description: 'API REST para gerenciamento de pagamentos com integração Mercado Pago',
      documentation: `http://localhost:${port}/api/docs`,
      endpoints: {
        payments: `http://localhost:${port}/api/payment`,
        webhooks: `http://localhost:${port}/api/webhook/mercado-pago`,
      },
      status: 'running',
    });
  }

  @Get('health')
  @ApiOperation({ summary: 'Health check da API' })
  @ApiResponse({
    status: 200,
    description: 'Status da API',
  })
  healthCheck() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }
}
