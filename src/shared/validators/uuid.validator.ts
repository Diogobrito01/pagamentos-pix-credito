import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

/**
 * Validador de UUID v4
 * Valida formato UUID padrão (8-4-4-4-12 caracteres hexadecimais)
 */
@ValidatorConstraint({ name: 'isValidUUID', async: false })
export class IsValidUUIDConstraint implements ValidatorConstraintInterface {
  private static readonly UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  validate(uuid: string, args: ValidationArguments): boolean {
    if (!uuid || typeof uuid !== 'string') {
      return false;
    }

    return IsValidUUIDConstraint.UUID_REGEX.test(uuid);
  }

  defaultMessage(args: ValidationArguments): string {
    return 'ID inválido. Deve ser um UUID válido no formato: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
  }
}

/**
 * Decorator para validar UUID
 * Aceita apenas UUIDs v4 válidos
 */
export function IsValidUUID(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsValidUUIDConstraint,
    });
  };
}
