import { NestFactory } from '@nestjs/core';
import { ValidationPipe, BadRequestException } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { TimezoneInterceptor } from './shared/interceptors/timezone.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Configuração de validação global com mensagens customizadas
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Remove propriedades não definidas no DTO
      forbidNonWhitelisted: true, // Rejeita requisições com propriedades extras
      transform: true, // Transforma tipos automaticamente
      transformOptions: {
        enableImplicitConversion: true, // Converte tipos implicitamente
      },
      // Mensagens de erro customizadas e detalhadas
      exceptionFactory: (errors) => {
        const messages = errors.map((error) => {
          const constraints = error.constraints || {};
          return Object.values(constraints).join(', ');
        });
        return new BadRequestException({
          statusCode: 400,
          message: messages,
          error: 'Validation Error',
        });
      },
    }),
  );

  // Interceptor global para conversão de timezone
  // Converte timestamps UTC para timezone local (America/Sao_Paulo) na resposta
  app.useGlobalInterceptors(new TimezoneInterceptor());

  // Configuração do CORS
  app.enableCors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // Configuração do Swagger
  const config = new DocumentBuilder()
    .setTitle('Payment API')
    .setDescription('API REST para gerenciamento de pagamentos com integração Mercado Pago')
    .setVersion('1.0')
    .addTag('Payments', 'Endpoints para gerenciamento de pagamentos')
    .addTag('Webhooks', 'Endpoints para callbacks externos')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(`Application is running on: http://localhost:${port}`);
  console.log(`Swagger documentation: http://localhost:${port}/api/docs`);
}

bootstrap();

