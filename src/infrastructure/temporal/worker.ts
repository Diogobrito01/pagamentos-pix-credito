import { NativeConnection, Worker } from '@temporalio/worker';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { paymentWorkflow } from './workflows/payment-workflow';
import { PaymentActivities } from './activities/payment-activities';

/**
 * Temporal Worker para processamento de pagamentos
 * 
 * Este worker:
 * 1. Conecta ao Temporal Server
 * 2. Registra workflows e activities
 * 3. Processa workflows de pagamento
 * 
 * Para executar:
 * 1. Certifique-se de que o Temporal Server está rodando
 * 2. Configure TEMPORAL_ADDRESS e TEMPORAL_NAMESPACE no .env
 * 3. Execute: npm run start:temporal-worker
 */
async function runWorker() {
  // Inicializa NestJS para ter acesso aos serviços
  const app = await NestFactory.createApplicationContext(AppModule);
  const configService = app.get(ConfigService);

  const temporalAddress = configService.get<string>('TEMPORAL_ADDRESS', 'localhost:7233');
  const temporalNamespace = configService.get<string>('TEMPORAL_NAMESPACE', 'default');
  const taskQueue = 'payment-processing';

  console.log(`[Temporal Worker] Conectando ao Temporal Server: ${temporalAddress}`);
  console.log(`[Temporal Worker] Namespace: ${temporalNamespace}`);
  console.log(`[Temporal Worker] Task Queue: ${taskQueue}`);

  // Conecta ao Temporal Server
  let connection;
  try {
    connection = await NativeConnection.connect({
      address: temporalAddress,
      // namespace é opcional, usa default se não especificado
    });
  } catch (error) {
    console.error(`[Temporal Worker] Erro ao conectar ao Temporal Server (${temporalAddress}):`, error.message);
    console.error('[Temporal Worker] Certifique-se de que o Temporal Server está rodando.');
    console.error('[Temporal Worker] Para iniciar: docker-compose up -d temporal');
    process.exit(1);
  }

  // Obtém instâncias dos serviços do NestJS
  const paymentActivities = app.get(PaymentActivities);

  // Cria o worker
  const worker = await Worker.create({
    connection,
    namespace: temporalNamespace,
    taskQueue,
    workflowsPath: require.resolve('./workflows/payment-workflow'),
    activities: {
      createMercadoPagoPreference: paymentActivities.createMercadoPagoPreference.bind(paymentActivities),
      checkPaymentStatus: paymentActivities.checkPaymentStatus.bind(paymentActivities),
      updatePaymentStatus: paymentActivities.updatePaymentStatus.bind(paymentActivities),
    },
  });

  console.log('[Temporal Worker] Worker criado e aguardando workflows...');

  // Inicia o worker
  await worker.run();

  // Cleanup
  await connection.close();
  await app.close();
}

// Tratamento de erros
runWorker().catch((err) => {
  console.error('[Temporal Worker] Erro fatal:', err);
  process.exit(1);
});