import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FindCostsQueryDto } from './find-costs-query.dto';

const parse = (query: Record<string, string>) =>
  plainToInstance(FindCostsQueryDto, query);

describe('FindCostsQueryDto', () => {
  it('accepts no filters', async () => {
    expect(await validate(parse({}))).toHaveLength(0);
  });

  it('turns ?active=true / false into booleans', () => {
    expect(parse({ active: 'true' }).active).toBe(true);
    expect(parse({ active: 'false' }).active).toBe(false);
  });

  it('rejects ids that are not Mongo ids and a non boolean active', async () => {
    expect(await validate(parse({ product: 'abc' }))).not.toHaveLength(0);
    expect(await validate(parse({ supplier: 'abc' }))).not.toHaveLength(0);
    expect(await validate(parse({ active: 'maybe' }))).not.toHaveLength(0);
  });

  it('accepts valid Mongo ids', async () => {
    const id = '64b7f0c2a1b2c3d4e5f60718';
    expect(await validate(parse({ product: id, supplier: id }))).toHaveLength(
      0
    );
  });
});
