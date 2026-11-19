import { ValidationPipe } from '@nestjs/common';
import { AddSupplierDto } from './add-supplier.dto';
import { UpdateSupplierDto } from './update-supplier.dto';

describe('Supplier DTOs', () => {
  // Same options as main.ts
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true
  });
  const add = (body: unknown) =>
    pipe.transform(body, { type: 'body', metatype: AddSupplierDto });
  const update = (body: unknown) =>
    pipe.transform(body, { type: 'body', metatype: UpdateSupplierDto });

  const supplier = {
    name: 'Acme Supplies',
    address: 'Calle 1',
    phoneNumbers: [{ number: '5551234567', label: 'Ventas' }]
  };

  it('accepts a supplier with phone numbers', async () => {
    await expect(add(supplier)).resolves.toMatchObject(supplier);
  });

  it('accepts a supplier without phone numbers', async () => {
    await expect(
      add({ name: 'Acme Supplies', address: 'Calle 1', phoneNumbers: [] })
    ).resolves.toMatchObject({ phoneNumbers: [] });
  });

  it('rejects a phone number without a label', async () => {
    await expect(
      add({ ...supplier, phoneNumbers: [{ number: '5551234567' }] })
    ).rejects.toThrow();
  });

  it('rejects unknown fields', async () => {
    await expect(add({ ...supplier, website: 'x' })).rejects.toThrow();
  });

  it('accepts brand ids', async () => {
    const brands = ['65f1b2c3d4e5f60718293a4b', '65f1b2c3d4e5f60718293a4c'];
    await expect(add({ ...supplier, brands })).resolves.toMatchObject({
      brands
    });
  });

  it('accepts a supplier without brands', async () => {
    await expect(add(supplier)).resolves.not.toHaveProperty('brands');
  });

  it('rejects brands that are not Mongo ids', async () => {
    await expect(add({ ...supplier, brands: ['not-an-id'] })).rejects.toThrow();
  });

  it('rejects brands that are not a list', async () => {
    await expect(
      add({ ...supplier, brands: '65f1b2c3d4e5f60718293a4b' })
    ).rejects.toThrow();
  });

  it('accepts a list of brand ids in an update, including an empty one', async () => {
    await expect(update({ brands: [] })).resolves.toMatchObject({ brands: [] });
    await expect(update({ brands: ['bad'] })).rejects.toThrow();
  });

  it('accepts a partial update', async () => {
    await expect(update({ name: 'Acme 2' })).resolves.toMatchObject({
      name: 'Acme 2'
    });
  });

  it('still validates the phone numbers of an update', async () => {
    await expect(
      update({ phoneNumbers: [{ number: 1, label: 'x' }] })
    ).rejects.toThrow();
  });
});
