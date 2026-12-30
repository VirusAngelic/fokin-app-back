import { model } from 'mongoose';
import { Cost, CostSchema } from './costs.schema';

describe('Cost schema UUID', () => {
  const CostModel = model(Cost.name, CostSchema);
  const base = {
    supplier: '64b7f0c2a1b2c3d4e5f60719'
  };

  it('generates a v4 UUID when none is given', () => {
    const cost = new CostModel(base);

    expect(cost.UUID).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
  });

  it('generates a different UUID for every cost', () => {
    expect(new CostModel(base).UUID).not.toBe(new CostModel(base).UUID);
  });

  it('is valid without the client sending a UUID', () => {
    expect(
      new CostModel({ ...base, value: 10 }).validateSync()
    ).toBeUndefined();
  });
});
