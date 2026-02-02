import * as workflow from '@temporalio/workflow';
import { proxyActivities } from '@temporalio/workflow';
import { PaymentStatus } from '../../../domain/enums/payment-status.enum';

// Define interface das activities (deve corresponder aos métodos de PaymentActivities)
interface PaymentActivitiesInterface {
  createMercadoPagoPreference(input: {
    paymentId: string;
    cpf: string;
    description: string;
    amount: number;
  }): Promise<{
    success: boolean;
    preferenceId?: string;
    initPoint?: string;
    error?: string;
  }>;
  checkPaymentStatus(
    preferenceId: string,
    paymentId: string,
  ): Promise<{
    status: PaymentStatus;
    mercadoPagoPaymentId?: string;
  }>;
  updatePaymentStatus(
    paymentId: string,
    status: PaymentStatus,
    mercadoPagoPaymentId?: string,
    preferenceId?: string,
  ): Promise<void>;
}

// Cria proxy das activities
const activities = proxyActivities<PaymentActivitiesInterface>({
  startToCloseTimeout: '5 minutes',
  retry: {
    initialInterval: '1s',
    backoffCoefficient: 2,
    maximumInterval: '100s',
    maximumAttempts: 5,
  },
});

export interface PaymentWorkflowInput {
  paymentId: string;
  cpf: string;
  description: string;
  amount: number;
}

export interface PaymentWorkflowOutput {
  paymentId: string;
  status: PaymentStatus;
  preferenceId?: string;
  initPoint?: string;
  mercadoPagoPaymentId?: string;
}

/**
 * Workflow Temporal.io para processamento de pagamentos com cartão de crédito
 * 
 * Este workflow garante:
 * 1. Registro do pagamento no banco com status PENDING
 * 2. Criação da preferência no Mercado Pago
 * 3. Aguarda callback do Mercado Pago (via webhook ou polling)
 * 4. Atualiza status do pagamento (PAID ou FAIL)
 * 
 * O workflow é durável - se o servidor cair, ele continua de onde parou
 */
export async function paymentWorkflow(
  input: PaymentWorkflowInput,
): Promise<PaymentWorkflowOutput> {
  const { paymentId, cpf, description, amount } = input;

  try {
    // 1. Cria a preferência no Mercado Pago
    const preferenceResult = await activities.createMercadoPagoPreference({
      paymentId,
      cpf,
      description,
      amount,
    });

    if (!preferenceResult.success) {
      // Se falhar, atualiza status para FAIL
      await activities.updatePaymentStatus(
        paymentId,
        PaymentStatus.FAIL,
        undefined,
        preferenceResult.preferenceId,
      );
      return {
        paymentId,
        status: PaymentStatus.FAIL,
        preferenceId: preferenceResult.preferenceId,
      };
    }

    // 2. Aguarda o callback do Mercado Pago
    // Usa polling para verificar o status periodicamente
    // O webhook também pode atualizar diretamente via signal
    const maxWaitTime = 30 * 60 * 1000; // 30 minutos
    const pollInterval = 10 * 1000; // 10 segundos
    const startTime = Date.now();

    let paymentStatus = PaymentStatus.PENDING;
    let mercadoPagoPaymentId: string | undefined;

    while (Date.now() - startTime < maxWaitTime) {
      // Verifica status no Mercado Pago
      const statusResult = await activities.checkPaymentStatus(
        preferenceResult.preferenceId!,
        paymentId,
      );

      if (statusResult.status !== PaymentStatus.PENDING) {
        paymentStatus = statusResult.status;
        mercadoPagoPaymentId = statusResult.mercadoPagoPaymentId;
        break;
      }

      // Aguarda antes de verificar novamente
      await workflow.sleep(pollInterval);
    }

    // 3. Atualiza status final no banco de dados
    await activities.updatePaymentStatus(
      paymentId,
      paymentStatus,
      mercadoPagoPaymentId,
      preferenceResult.preferenceId,
    );

    return {
      paymentId,
      status: paymentStatus,
      preferenceId: preferenceResult.preferenceId,
      initPoint: preferenceResult.initPoint,
      mercadoPagoPaymentId,
    };
  } catch (error) {
    // Em caso de erro, atualiza para FAIL
    await activities.updatePaymentStatus(
      paymentId,
      PaymentStatus.FAIL,
      undefined,
      undefined,
    );

    throw error;
  }
}
