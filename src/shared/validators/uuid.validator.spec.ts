import { IsValidUUID } from './uuid.validator';
import { validate } from 'class-validator';
import { plainToClass } from 'class-transformer';

class TestDto {
  @IsValidUUID()
  id: string;
}

describe('IsValidUUID Validator', () => {
  it('deve validar UUID v4 válido', async () => {
    const dto = plainToClass(TestDto, { id: '123e4567-e89b-42d3-a456-426614174000' });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('deve validar UUID v4 válido com letras maiúsculas', async () => {
    const dto = plainToClass(TestDto, { id: '123E4567-E89B-42D3-A456-426614174000' });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('deve rejeitar UUID inválido (formato incorreto)', async () => {
    const dto = plainToClass(TestDto, { id: '123e4567-e89b-12d3-a456' });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].constraints).toHaveProperty('isValidUUID');
  });

  it('deve rejeitar UUID inválido (caracteres inválidos)', async () => {
    const dto = plainToClass(TestDto, { id: '123e4567-e89b-12d3-a456-42661417400g' });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('deve rejeitar UUID v3 (versão incorreta)', async () => {
    const dto = plainToClass(TestDto, { id: '123e4567-e89b-32d3-a456-426614174000' });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('deve rejeitar string vazia', async () => {
    const dto = plainToClass(TestDto, { id: '' });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('deve rejeitar valor não string', async () => {
    const dto = plainToClass(TestDto, { id: 123 as any });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
