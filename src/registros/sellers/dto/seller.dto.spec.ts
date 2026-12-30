import { ValidationPipe } from '@nestjs/common';
import { AddSellerDto } from './add-seller.dto';
import { UpdateSellerDto } from './update-seller.dto';

describe('Seller DTOs', () => {
  // Same options as main.ts
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true
  });
  const add = (body: unknown) =>
    pipe.transform(body, { type: 'body', metatype: AddSellerDto });
  const update = (body: unknown) =>
    pipe.transform(body, { type: 'body', metatype: UpdateSellerDto });

  const seller = {
    nombre: 'Juan',
    apellido_paterno: 'Pérez',
    apellido_materno: 'López',
    telefono: '555',
    curp: 'XXXX'
  };

  it('accepts a seller with the field names of the schema', async () => {
    await expect(add(seller)).resolves.toMatchObject(seller);
  });

  it('accepts a seller without a maternal surname', async () => {
    const withoutMaternal: Record<string, string> = { ...seller };
    delete withoutMaternal.apellido_materno;

    await expect(add(withoutMaternal)).resolves.toMatchObject(withoutMaternal);
  });

  it('rejects the camelCase surnames: they would never be stored', async () => {
    await expect(
      add({ ...seller, apellidoPaterno: 'Pérez', apellidoMaterno: 'López' })
    ).rejects.toThrow();
  });

  it('rejects a missing required field', async () => {
    const withoutCurp: Record<string, string> = { ...seller };
    delete withoutCurp.curp;

    await expect(add(withoutCurp)).rejects.toThrow();
  });

  it('rejects brands: sellers are not related to brands', async () => {
    await expect(
      add({ ...seller, brands: ['65f1b2c3d4e5f60718293a4b'] })
    ).rejects.toThrow();
  });

  it('accepts a partial update', async () => {
    await expect(update({ nombre: 'Juan 2' })).resolves.toMatchObject({
      nombre: 'Juan 2'
    });
  });

  it('still rejects unknown fields in an update', async () => {
    await expect(update({ brands: [] })).rejects.toThrow();
  });
});
