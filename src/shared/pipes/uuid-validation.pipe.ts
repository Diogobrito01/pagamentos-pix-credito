import { PipeTransform, Injectable, BadRequestException, ArgumentMetadata } from '@nestjs/common';
import { IsValidUUIDConstraint } from '../validators/uuid.validator';

/**
 * Pipe para validar UUIDs em parâmetros de rota
 * Garante que IDs sejam UUIDs válidos antes de processar
 */
@Injectable()
export class UUIDValidationPipe implements PipeTransform<string, string> {
  private readonly uuidValidator = new IsValidUUIDConstraint();

  transform(value: string, metadata: ArgumentMetadata): string {
    if (!value) {
      throw new BadRequestException('ID é obrigatório');
    }

    if (!this.uuidValidator.validate(value, {} as any)) {
      throw new BadRequestException(
        'ID inválido. Deve ser um UUID válido no formato: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx',
      );
    }

    return value;
  }
}
