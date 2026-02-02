import { PaymentValidatorService } from './payment-validator.service';

describe('PaymentValidatorService', () => {
  describe('validateCPF', () => {
    it('deve validar CPF válido', () => {
      expect(PaymentValidatorService.validateCPF('12345678909')).toBe(true);
    });

    it('deve rejeitar CPF com formato inválido', () => {
      expect(PaymentValidatorService.validateCPF('123')).toBe(false);
      expect(PaymentValidatorService.validateCPF('123456789012')).toBe(false);
    });

    it('deve rejeitar CPF com todos dígitos iguais', () => {
      expect(PaymentValidatorService.validateCPF('11111111111')).toBe(false);
    });

    it('deve aceitar CPF com formatação e remover caracteres não numéricos', () => {
      expect(PaymentValidatorService.validateCPF('123.456.789-09')).toBe(true);
    });
  });

  describe('validateAmount', () => {
    it('deve validar valor válido', () => {
      expect(PaymentValidatorService.validateAmount(100.5)).toBe(true);
      expect(PaymentValidatorService.validateAmount(0.01)).toBe(true);
      expect(PaymentValidatorService.validateAmount(999999.99)).toBe(true);
    });

    it('deve rejeitar valor menor que mínimo', () => {
      expect(PaymentValidatorService.validateAmount(0)).toBe(false);
      expect(PaymentValidatorService.validateAmount(-10)).toBe(false);
    });

    it('deve rejeitar valor maior que máximo', () => {
      expect(PaymentValidatorService.validateAmount(1000000)).toBe(false);
    });

    it('deve rejeitar valor com mais de 2 casas decimais', () => {
      expect(PaymentValidatorService.validateAmount(100.999)).toBe(false);
    });
  });

  describe('validateDescription', () => {
    it('deve validar descrição válida', () => {
      expect(PaymentValidatorService.validateDescription('Pagamento de serviços')).toBe(
        true,
      );
    });

    it('deve rejeitar descrição muito curta', () => {
      expect(PaymentValidatorService.validateDescription('AB')).toBe(false);
    });

    it('deve rejeitar descrição muito longa', () => {
      const longDescription = 'A'.repeat(256);
      expect(PaymentValidatorService.validateDescription(longDescription)).toBe(false);
    });

    it('deve rejeitar descrição vazia', () => {
      expect(PaymentValidatorService.validateDescription('')).toBe(false);
    });
  });
});

