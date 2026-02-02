/**
 * Utilitários de formatação seguindo padrões bancários e financeiros
 */

export class FormatUtil {
  /**
   * Formata CPF: 12345678909 -> 123.456.789-09
   */
  static formatCPF(cpf: string): string {
    if (!cpf) return '';
    const cleanCPF = cpf.replace(/\D/g, '');
    if (cleanCPF.length !== 11) return cpf;
    return cleanCPF.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }

  /**
   * Formata valor monetário: 1234.56 -> R$ 1.234,56
   * Segue padrão brasileiro
   */
  static formatCurrency(value: number, currency: string = 'BRL'): string {
    if (value === null || value === undefined || isNaN(value)) {
      return 'R$ 0,00';
    }

    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  }

  /**
   * Remove formatação de CPF
   */
  static unformatCPF(cpf: string): string {
    if (!cpf) return '';
    return cpf.replace(/\D/g, '');
  }

  /**
   * Valida e normaliza CPF (remove formatação)
   */
  static normalizeCPF(cpf: string): string {
    return this.unformatCPF(cpf);
  }
}
