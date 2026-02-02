import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// Interfaces baseadas na documentação oficial do Mercado Pago
// https://www.mercadopago.com.br/developers/pt/reference/preferences/_checkout_preferences/post
export interface MercadoPagoPreferenceItem {
  id?: string;
  title: string;
  description?: string;
  picture_url?: string;
  category_id?: string;
  quantity: number;
  currency_id?: string;
  unit_price: number;
}

export interface MercadoPagoPayer {
  name?: string;
  surname?: string;
  email?: string;
  phone?: {
    area_code?: string;
    number?: string;
  };
  identification?: {
    type?: string;
    number?: string;
  };
  address?: {
    zip_code?: string;
    street_name?: string;
    street_number?: number;
  };
}

export interface MercadoPagoPaymentMethods {
  excluded_payment_methods?: Array<{ id: string }>;
  excluded_payment_types?: Array<{ id: string }>;
  default_payment_method_id?: string;
  installments?: number;
  default_installments?: number;
}

export interface MercadoPagoPreferenceRequest {
  items: MercadoPagoPreferenceItem[];
  payer?: MercadoPagoPayer;
  payment_methods?: MercadoPagoPaymentMethods;
  external_reference?: string;
  notification_url?: string;
  back_urls?: {
    success?: string;
    failure?: string;
    pending?: string;
  };
  auto_return?: 'approved' | 'all';
  expires?: boolean;
  expiration_date_from?: string;
  expiration_date_to?: string;
}

export interface MercadoPagoPreferenceResponse {
  id: string;
  init_point: string;
  sandbox_init_point?: string;
  collector_id?: number;
  client_id?: string;
  date_created?: string;
  preference_expired?: boolean;
  items?: MercadoPagoPreferenceItem[];
  payer?: MercadoPagoPayer;
  back_urls?: {
    success?: string;
    failure?: string;
    pending?: string;
  };
  notification_url?: string;
  statement_descriptor?: string;
  external_reference?: string;
}

@Injectable()
export class MercadoPagoService {
  private readonly accessToken: string;
  private readonly baseUrl: string;
  private readonly notificationUrl: string;

  constructor(private readonly configService: ConfigService) {
    const accessToken = this.configService.get<string>('MERCADO_PAGO_ACCESS_TOKEN');
    if (!accessToken) {
      throw new Error('MERCADO_PAGO_ACCESS_TOKEN não configurado');
    }
    this.accessToken = accessToken;
    
    this.baseUrl =
      this.configService.get<string>('MERCADO_PAGO_BASE_URL') ||
      'https://api.mercadopago.com';
    
    const notificationUrl = this.configService.get<string>(
      'MERCADO_PAGO_NOTIFICATION_URL',
    );
    this.notificationUrl = notificationUrl || '';
  }

  async createPreference(
    item: MercadoPagoPreferenceItem,
    externalReference?: string,
    payerCPF?: string,
  ): Promise<MercadoPagoPreferenceResponse> {
    // Monta o item com campos obrigatórios e opcionais
    const preferenceItem: MercadoPagoPreferenceItem = {
      title: item.title,
      quantity: item.quantity,
      unit_price: item.unit_price,
      currency_id: item.currency_id || 'BRL',
      ...(item.id && { id: item.id }),
      ...(item.description && { description: item.description }),
      ...(item.picture_url && { picture_url: item.picture_url }),
      ...(item.category_id && { category_id: item.category_id }),
    };

    // Monta informações do pagador se CPF fornecido
    const payer: MercadoPagoPayer | undefined = payerCPF
      ? {
          identification: {
            type: 'CPF',
            number: payerCPF.replace(/\D/g, ''),
          },
        }
      : undefined;

    // Configura payment_methods para aceitar apenas cartão de crédito
    // Exclui métodos de pagamento em boleto/ticket (PIX, boleto, etc)
    const paymentMethods: MercadoPagoPaymentMethods = {
      excluded_payment_types: [{ id: 'ticket' }, { id: 'bank_transfer' }],
      installments: 12, // Máximo de parcelas
      default_installments: 1,
    };

    // Configura back_urls - obrigatório quando auto_return está definido
    // IMPORTANTE: Mercado Pago exige HTTPS nas URLs (não aceita HTTP/localhost)
    // Para desenvolvimento local, use ngrok ou configure URLs HTTPS válidas
    const successUrl = 
      this.configService.get<string>('MERCADO_PAGO_SUCCESS_URL')?.trim() || 
      'https://test.com/success'; // URL HTTPS padrão (não localhost)
    const failureUrl = 
      this.configService.get<string>('MERCADO_PAGO_FAILURE_URL')?.trim() || 
      'https://test.com/failure';
    const pendingUrl = 
      this.configService.get<string>('MERCADO_PAGO_PENDING_URL')?.trim() || 
      'https://test.com/pending';

    // Valida que successUrl não está vazio e é HTTPS
    if (!successUrl || successUrl.trim() === '') {
      throw new HttpException(
        'MERCADO_PAGO_SUCCESS_URL não pode estar vazio quando auto_return está habilitado',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    // Verifica se a URL é HTTPS (obrigatório pelo Mercado Pago)
    const isHttps = successUrl.startsWith('https://');
    const isLocalhost = successUrl.includes('localhost') || successUrl.includes('127.0.0.1');
    
    // Se for localhost ou não HTTPS, desabilita auto_return (Mercado Pago rejeita)
    const shouldUseAutoReturn = isHttps && !isLocalhost;

    // Monta requestBody com back_urls diretamente (evita problemas de serialização)
    const requestBody: MercadoPagoPreferenceRequest = {
      items: [preferenceItem],
      ...(payer && { payer }),
      payment_methods: paymentMethods,
      ...(externalReference && { external_reference: externalReference }),
      ...(this.notificationUrl && { notification_url: this.notificationUrl }),
      // Inclui back_urls sempre (mesmo sem auto_return, é útil para o botão "Voltar")
      back_urls: {
        success: successUrl,
        ...(failureUrl && failureUrl.trim() !== '' ? { failure: failureUrl } : {}),
        ...(pendingUrl && pendingUrl.trim() !== '' ? { pending: pendingUrl } : {}),
      },
      // Só inclui auto_return se a URL for HTTPS válida (não localhost)
      ...(shouldUseAutoReturn && { auto_return: 'approved' }),
    };
    
    // Log de aviso se auto_return foi desabilitado
    if (!shouldUseAutoReturn) {
      console.warn('[MercadoPago] AVISO: auto_return desabilitado porque a URL não é HTTPS válida.');
      console.warn('[MercadoPago] Para habilitar auto_return, configure URLs HTTPS válidas (ex: via ngrok ou domínio real).');
      console.warn('[MercadoPago] URL atual:', successUrl);
    }
    
    // Log para debug (remover em produção)
    console.log('[MercadoPago] Request body completo:', JSON.stringify(requestBody, null, 2));
    console.log('[MercadoPago] back_urls object:', JSON.stringify(requestBody.back_urls, null, 2));
    console.log('[MercadoPago] back_urls.success value:', successUrl);
    console.log('[MercadoPago] back_urls.success type:', typeof successUrl);
    console.log('[MercadoPago] back_urls.success is defined?', successUrl !== undefined && successUrl !== null);

    try {
      const requestBodyString = JSON.stringify(requestBody);
      console.log('[MercadoPago] Request body string:', requestBodyString);
      
      const response = await fetch(`${this.baseUrl}/checkout/preferences`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.accessToken}`,
        },
        body: requestBodyString,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new HttpException(
          `Erro ao criar preferência no Mercado Pago: ${errorData.message || response.statusText}`,
          response.status || HttpStatus.BAD_GATEWAY,
        );
      }

      return await response.json();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Erro de comunicação com Mercado Pago: ${error.message}`,
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  async getPayment(paymentId: string): Promise<any> {
    try {
      const response = await fetch(
        `${this.baseUrl}/v1/payments/${paymentId}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
        },
      );

      if (!response.ok) {
        throw new HttpException(
          `Erro ao buscar pagamento no Mercado Pago: ${response.statusText}`,
          response.status || HttpStatus.BAD_GATEWAY,
        );
      }

      return await response.json();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        `Erro de comunicação com Mercado Pago: ${error.message}`,
        HttpStatus.BAD_GATEWAY,
      );
    }
  }
}

