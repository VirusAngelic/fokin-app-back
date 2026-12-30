import 'reflect-metadata';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { ProductDto } from './product.dto';

const ID = '507f1f77bcf86cd799439011';
const base = { name: 'Cable', brand: ID, classification: ID, currentCost: ID };

const errorsFor = (input: object) =>
  validate(plainToInstance(ProductDto, input));

describe('ProductDto currentCost', () => {
  it('is optional but must be a mongo id when given', async () => {
    const { currentCost: _omit, ...withoutCost } = base;
    expect(await errorsFor(withoutCost)).toHaveLength(0);
    expect(await errorsFor({ ...base, currentCost: 'nope' })).not.toHaveLength(
      0
    );
  });
});

describe('ProductDto currentPrice', () => {
  it('is optional', async () => {
    expect(await errorsFor(base)).toHaveLength(0);
  });

  it('accepts a number of zero or more', async () => {
    expect(await errorsFor({ ...base, currentPrice: 12.5 })).toHaveLength(0);
    expect(await errorsFor({ ...base, currentPrice: 0 })).toHaveLength(0);
  });

  it('rejects negative and non-numeric values', async () => {
    expect(await errorsFor({ ...base, currentPrice: -1 })).not.toHaveLength(0);
    expect(await errorsFor({ ...base, currentPrice: '10' })).not.toHaveLength(
      0
    );
  });
});

describe('ProductDto suppliers', () => {
  it('accepts a product without suppliers', async () => {
    expect(await errorsFor(base)).toHaveLength(0);
  });

  it('accepts a list of supplier ids', async () => {
    expect(
      await errorsFor({ ...base, suppliers: [ID, '507f1f77bcf86cd799439012'] })
    ).toHaveLength(0);
  });

  it('rejects an invalid supplier id', async () => {
    expect(await errorsFor({ ...base, suppliers: ['nope'] })).not.toHaveLength(
      0
    );
  });

  it('rejects duplicated suppliers', async () => {
    expect(await errorsFor({ ...base, suppliers: [ID, ID] })).not.toHaveLength(
      0
    );
  });

  it('rejects a non-array value', async () => {
    expect(await errorsFor({ ...base, suppliers: ID })).not.toHaveLength(0);
  });
});
