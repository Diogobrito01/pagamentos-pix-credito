import { IsValidMonetaryAmount } from './monetary-amount.validator';
import { validate } from 'class-validator';
import { plainToClass } from 'class-transformer';

class TestDto {
  @IsValidMonetaryAmount()
  amount: number;
}

describe('IsValidMonetaryAmount Validator', () => {
  it('deve validar valor monetário válido', async () => {
    const dto = plainToClass(TestDto, { amount: 100.50 });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('deve validar valor mínimo (R$ 0,01)', async () => {
    const dto = plainToClass(TestDto, { amount: 0.01 });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('deve rejeitar valor zero', async () => {
    const dto = plainToClass(TestDto, { amount: 0 });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('deve rejeitar valor negativo', async () => {
    const dto = plainToClass(TestDto, { amount: -10 });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('deve rejeitar valor com mais de 2 casas decimais', async () => {
    const dto = plainToClass(TestDto, { amount: 100.999 });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('deve validar valor com exatamente 2 casas decimais', async () => {
    const dto = plainToClass(TestDto, { amount: 1234.56 });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });
});
