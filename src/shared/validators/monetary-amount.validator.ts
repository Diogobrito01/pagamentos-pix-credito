import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

@ValidatorConstraint({ name: 'isValidMonetaryAmount', async: false })
export class IsValidMonetaryAmountConstraint
  implements ValidatorConstraintInterface
{
  private static readonly MIN_AMOUNT = 0.01;
  private static readonly MAX_AMOUNT = 999999999.99;
  private static readonly MAX_DECIMAL_PLACES = 2;

  validate(amount: number, args: ValidationArguments): boolean {
    if (typeof amount !== 'number' || isNaN(amount) || !isFinite(amount)) {
      return false;
    }

    if (amount <= 0) {
      return false;
    }

    if (amount < IsValidMonetaryAmountConstraint.MIN_AMOUNT || 
        amount > IsValidMonetaryAmountConstraint.MAX_AMOUNT) {
      return false;
    }

    const decimalPlaces = this.getDecimalPlaces(amount);
    if (decimalPlaces > IsValidMonetaryAmountConstraint.MAX_DECIMAL_PLACES) {
      return false;
    }

    if (amount < 0.0001 && amount > 0) {
      return false;
    }

    return true;
  }

  private getDecimalPlaces(num: number): number {
    if (Math.floor(num) === num) return 0;
    const str = num.toString();
    if (str.indexOf('.') !== -1 && str.indexOf('e-') === -1) {
      return str.split('.')[1].length;
    } else if (str.indexOf('e-') !== -1) {
      const parts = str.split('e-');
      return parseInt(parts[1], 10) + (parts[0].split('.')[1] || '').length;
    }
    return 0;
  }

  defaultMessage(args: ValidationArguments): string {
    return `Valor monetário inválido. Deve estar entre R$ ${IsValidMonetaryAmountConstraint.MIN_AMOUNT} e R$ ${IsValidMonetaryAmountConstraint.MAX_AMOUNT} com no máximo ${IsValidMonetaryAmountConstraint.MAX_DECIMAL_PLACES} casas decimais.`;
  }
}

export function IsValidMonetaryAmount(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsValidMonetaryAmountConstraint,
    });
  };
}
