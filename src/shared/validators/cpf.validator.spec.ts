import { IsValidCPF } from './cpf.validator';
import { validate } from 'class-validator';
import { plainToClass } from 'class-transformer';

class TestDto {
  @IsValidCPF()
  cpf: string;
}

describe('IsValidCPF Validator', () => {
  it('deve validar CPF válido sem formatação', async () => {
    const dto = plainToClass(TestDto, { cpf: '12345678909' });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('deve validar CPF válido com formatação', async () => {
    const dto = plainToClass(TestDto, { cpf: '123.456.789-09' });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('deve rejeitar CPF inválido', async () => {
    const dto = plainToClass(TestDto, { cpf: '12345678901' });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].constraints).toHaveProperty('isValidCPF');
  });

  it('deve rejeitar CPF com todos dígitos iguais', async () => {
    const dto = plainToClass(TestDto, { cpf: '11111111111' });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('deve rejeitar CPF com tamanho incorreto', async () => {
    const dto = plainToClass(TestDto, { cpf: '123' });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
