export class PaymentValidatorService {
  private static readonly CPF_REGEX = /^\d{11}$/;
  private static readonly MIN_AMOUNT = 0.01;
  private static readonly MAX_AMOUNT = 999999.99;

  static validateCPF(cpf: string): boolean {
    if (!cpf || typeof cpf !== 'string') {
      return false;
    }

    const cleanCPF = cpf.replace(/\D/g, '');

    if (cleanCPF.length !== 11) {
      return false;
    }

    if (!this.CPF_REGEX.test(cleanCPF)) {
      return false;
    }

    if (this.isAllSameDigits(cleanCPF)) {
      return false;
    }

    return this.validateCPFDigits(cleanCPF);
  }

  private static isAllSameDigits(cpf: string): boolean {
    return /^(\d)\1{10}$/.test(cpf);
  }

  private static validateCPFDigits(cpf: string): boolean {
    let sum = 0;
    let remainder: number;

    for (let i = 1; i <= 9; i++) {
      sum += parseInt(cpf.substring(i - 1, i)) * (11 - i);
    }

    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cpf.substring(9, 10))) return false;

    sum = 0;
    for (let i = 1; i <= 10; i++) {
      sum += parseInt(cpf.substring(i - 1, i)) * (12 - i);
    }

    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cpf.substring(10, 11))) return false;

    return true;
  }

  static validateAmount(amount: number): boolean {
    if (typeof amount !== 'number' || isNaN(amount)) {
      return false;
    }

    if (amount < this.MIN_AMOUNT || amount > this.MAX_AMOUNT) {
      return false;
    }

    const decimalPlaces = (amount.toString().split('.')[1] || '').length;
    return decimalPlaces <= 2;
  }

  static validateDescription(description: string): boolean {
    if (!description || typeof description !== 'string') {
      return false;
    }

    const trimmed = description.trim();
    return trimmed.length >= 3 && trimmed.length <= 255;
  }
}

