import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SignInDto, SignInPinDto, SignUpDto } from './sign.dto';

const valid = {
  sellerEmail: 'Ana@Example.com ',
  fullName: ' Ana Perez ',
  password: 'secret-pass',
  userName: ' ana.perez ',
  PIN: '1234'
};

const check = (overrides: Record<string, unknown> = {}) => {
  const dto = plainToInstance(SignUpDto, { ...valid, ...overrides });
  return validate(dto).then((errors) => ({ dto, errors }));
};

describe('SignUpDto', () => {
  it('accepts a valid payload and normalizes it', async () => {
    const { dto, errors } = await check();
    expect(errors).toHaveLength(0);
    expect(dto.sellerEmail).toBe('ana@example.com');
    expect(dto.fullName).toBe('Ana Perez');
    expect(dto.userName).toBe('ana.perez');
  });

  it.each([
    ['sellerEmail', 'not-an-email'],
    ['fullName', '   '],
    ['password', 'short'],
    ['userName', 'ab'],
    ['userName', 'has space'],
    ['PIN', '12'],
    ['PIN', 'abcd'],
    ['PIN', '123456789']
  ])('rejects invalid %s (%s)', async (field, value) => {
    const { errors } = await check({ [field]: value });
    expect(errors.map((e) => e.property)).toContain(field);
  });

  it('rejects non-string values', async () => {
    const { errors } = await check({ userName: { $ne: null } });
    expect(errors.map((e) => e.property)).toContain('userName');
  });
});

describe('SignInDto', () => {
  it('trims userName', async () => {
    const dto = plainToInstance(SignInDto, {
      userName: ' ana ',
      password: 'secret-pass'
    });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.userName).toBe('ana');
  });
});

describe('SignInPinDto', () => {
  const check = async (overrides: Record<string, unknown> = {}) => {
    const dto = plainToInstance(SignInPinDto, {
      userName: ' ana ',
      PIN: '1234',
      ...overrides
    });
    return { dto, errors: await validate(dto) };
  };

  it('accepts a valid payload and trims it', async () => {
    const { dto, errors } = await check();
    expect(errors).toHaveLength(0);
    expect(dto.userName).toBe('ana');
  });

  it.each([
    ['userName', ''],
    ['PIN', '12'],
    ['PIN', 'abcd'],
    ['PIN', '123456789']
  ])('rejects invalid %s (%s)', async (field, value) => {
    const { errors } = await check({ [field]: value });
    expect(errors.map((e) => e.property)).toContain(field);
  });
});
