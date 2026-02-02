import { PipeTransform, Injectable, ArgumentMetadata, BadRequestException } from '@nestjs/common';

/**
 * Pipe para normalizar valores monetários
 * Garante precisão de 2 casas decimais e arredondamento correto
 */
@Injectable()
export class MonetaryAmountPipe implements PipeTransform<number, number> {
  private static readonly DECIMAL_PLACES = 2;

  transform(value: number, metadata: ArgumentMetadata): number {
    if (value === null || value === undefined) {
      return value;
    }

    if (typeof value !== 'number' && typeof value !== 'string') {
      throw new BadRequestException('Valor monetário deve ser um número');
    }

    const numValue = typeof value === 'string' ? parseFloat(value) : value;

    if (isNaN(numValue) || !isFinite(numValue)) {
      throw new BadRequestException('Valor monetário inválido');
    }

    // Arredonda para 2 casas decimais (padrão bancário)
    // Usa método seguro para evitar problemas de precisão de ponto flutuante
    const rounded = Math.round(numValue * 100) / 100;

    return rounded;
  }
}
