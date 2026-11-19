import { ValidationPipe } from '@nestjs/common';
import { AddBrandDto } from './add-brand.dto';

describe('AddBrandDto', () => {
  // Same options as main.ts
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true
  });
  const validate = (body: unknown) =>
    pipe.transform(body, { type: 'body', metatype: AddBrandDto });

  it('accepts a brand with only name and description', async () => {
    await expect(
      validate({ name: 'Acme', description: 'Acme brand' })
    ).resolves.toMatchObject({ name: 'Acme', description: 'Acme brand' });
  });

  it('rejects a website: the brand does not store one', async () => {
    await expect(
      validate({
        name: 'Acme',
        description: 'Acme brand',
        website: 'https://acme.example.com'
      })
    ).rejects.toThrow();
  });
});
