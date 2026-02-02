import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PaymentController } from '../presentation/controllers/payment.controller';
import { WebhookController } from '../presentation/controllers/webhook.controller';
import { PaymentOrmEntity } from '../infrastructure/database/entities/payment.orm-entity';
import { PaymentRepository } from '../infrastructure/database/repositories/payment.repository';
import { MercadoPagoService } from '../infrastructure/external/mercado-pago.service';
import { CreatePaymentUseCase } from '../application/use-cases/create-payment.use-case';
import { CreatePaymentWithIntegrationUseCase } from '../application/use-cases/create-payment-with-integration.use-case';
import { UpdatePaymentUseCase } from '../application/use-cases/update-payment.use-case';
import { GetPaymentByIdUseCase } from '../application/use-cases/get-payment-by-id.use-case';
import { ListPaymentsUseCase } from '../application/use-cases/list-payments.use-case';
import { ProcessCreditCardPaymentUseCase } from '../application/use-cases/process-credit-card-payment.use-case';
import { ProcessMercadoPagoWebhookUseCase } from '../application/use-cases/process-mercado-pago-webhook.use-case';
import { StartPaymentWorkflowUseCase } from '../application/use-cases/start-payment-workflow.use-case';
import { PaymentActivities } from '../infrastructure/temporal/activities/payment-activities';
import { getTypeOrmConfig } from '../infrastructure/database/config/typeorm.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: getTypeOrmConfig,
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([PaymentOrmEntity]),
  ],
  controllers: [PaymentController, WebhookController],
  providers: [
    {
      provide: 'PaymentRepository',
      useClass: PaymentRepository,
    },
    CreatePaymentUseCase,
    CreatePaymentWithIntegrationUseCase,
    UpdatePaymentUseCase,
    GetPaymentByIdUseCase,
    ListPaymentsUseCase,
    ProcessCreditCardPaymentUseCase,
    ProcessMercadoPagoWebhookUseCase,
    StartPaymentWorkflowUseCase,
    PaymentActivities,
    MercadoPagoService,
  ],
  exports: ['PaymentRepository', PaymentActivities],
})
export class PaymentModule {}

