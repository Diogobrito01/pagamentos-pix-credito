import { Injectable } from '@nestjs/common';
import { Client, Connection } from '@temporalio/client';
import { ConfigService } from '@nestjs/config';
import { paymentWorkflow, PaymentWorkflowOutput } from '../../infrastructure/temporal/workflows/payment-workflow';

export interface StartPaymentWorkflowInput {
  paymentId: string;
  cpf: string;
  description: string;
  amount: number;
}

/**
 * Use Case para iniciar workflow do Temporal.io para pagamentos com cartão de crédito
 * 
 * Este use case:
 * 1. Conecta ao Temporal Server
 * 2. Inicia o workflow de pagamento
 * 3. Retorna o workflow handle para acompanhamento
 */
@Injectable()
export class StartPaymentWorkflowUseCase {
  private client: Client | null = null;
  private connection: Connection | null = null;

  constructor(private readonly configService: ConfigService) {}

  /**
   * Inicializa conexão com Temporal Server
   */
  private async getClient(): Promise<Client> {
    if (this.client) {
      return this.client;
    }

    const temporalAddress = this.configService.get<string>('TEMPORAL_ADDRESS', 'localhost:7233');
    const temporalNamespace = this.configService.get<string>('TEMPORAL_NAMESPACE', 'default');

    try {
      this.connection = await Connection.connect({
        address: temporalAddress,
      });

      this.client = new Client({
        connection: this.connection,
        namespace: temporalNamespace,
      });

      return this.client;
    } catch (error) {
      console.error(`[Temporal] Erro ao conectar ao Temporal Server (${temporalAddress}):`, error.message);
      throw new Error(`Temporal Server não está disponível. Verifique se está rodando em ${temporalAddress}`);
    }
  }

  /**
   * Inicia o workflow de pagamento no Temporal.io
   */
  async execute(input: StartPaymentWorkflowInput): Promise<{
    workflowId: string;
    runId: string;
    preferenceId?: string;
    initPoint?: string;
  }> {
    try {
      const client = await this.getClient();

      // Cria um workflow ID único baseado no paymentId
      const workflowId = `payment-${input.paymentId}`;

      // Inicia o workflow
      const handle = await client.workflow.start(paymentWorkflow, {
        taskQueue: 'payment-processing',
        workflowId,
        args: [input],
      });

      console.log(`[Temporal] Workflow iniciado: ${workflowId} (runId: ${handle.firstExecutionRunId})`);

      // Aguarda a primeira activity (criação da preferência) ser concluída
      // A activity cria a preferência e atualiza o pagamento no banco
      // Aguardamos até 15 segundos para obter preferenceId e initPoint
      try {
        const result = await Promise.race([
          handle.result() as Promise<PaymentWorkflowOutput>,
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 15000)), // Timeout de 15s
        ]);

        if (result && result.preferenceId) {
          console.log(`[Temporal] Workflow concluído: preferenceId=${result.preferenceId}`);
          return {
            workflowId: handle.workflowId,
            runId: handle.firstExecutionRunId,
            preferenceId: result.preferenceId,
            initPoint: result.initPoint,
          };
        }
      } catch (error) {
        console.log('[Temporal] Aguardando resultado do workflow...', error.message);
      }

      // Se não obteve resultado ainda, retorna workflowId
      // O workflow continuará processando em background
      console.log('[Temporal] Workflow iniciado, processando em background...');
      return {
        workflowId: handle.workflowId,
        runId: handle.firstExecutionRunId,
      };
    } catch (error) {
      console.error('[Temporal] Erro ao iniciar workflow:', error);
      throw error;
    }
  }

  /**
   * Fecha conexão com Temporal
   */
  async onModuleDestroy() {
    if (this.connection) {
      await this.connection.close();
    }
  }
}
