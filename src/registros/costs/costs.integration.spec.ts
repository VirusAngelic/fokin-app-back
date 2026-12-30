import { Connection, createConnection, Types } from 'mongoose';
import { CostsService } from './costs.service';
import { Cost, CostSchema } from '@/registros/costs/schema/costs.schema';
import { Product, ProductSchema } from '@/inventario/schema/product.schema';
import { Sale, SaleSchema } from '@/registros/sales/schema/sales.schema';
import {
  Suppliers,
  SuppliersSchema
} from '@/registros/suppliers/schema/suppliers.schema';

// Needs a real MongoDB: run with MONGO_TEST_URL=mongodb://localhost:27017
// (a throwaway database is created and dropped). Skipped otherwise.
const url = process.env.MONGO_TEST_URL;
const describeWithMongo = url ? describe : describe.skip;

describeWithMongo('Costs with a real MongoDB', () => {
  let connection: Connection;
  let service: CostsService;
  let costModel: any;
  let productModel: any;
  let productId: Types.ObjectId;
  let supplierA: Types.ObjectId;
  let supplierB: Types.ObjectId;

  beforeAll(async () => {
    connection = await createConnection(url, {
      dbName: `cost-index-test-${Date.now()}`
    }).asPromise();
    costModel = connection.model(Cost.name, CostSchema);
    productModel = connection.model(Product.name, ProductSchema);
    const supplierModel = connection.model(Suppliers.name, SuppliersSchema);
    await costModel.init();

    supplierA = (await supplierModel.create({ name: 'A' }))._id;
    supplierB = (await supplierModel.create({ name: 'B' }))._id;
    productId = (
      await productModel.create({
        name: 'P',
        brand: new Types.ObjectId(),
        classification: new Types.ObjectId(),
        suppliers: [supplierA, supplierB],
        currentCost: new Types.ObjectId()
      })
    )._id;
    service = new CostsService(
      costModel,
      productModel as any,
      supplierModel as any,
      connection.model(Sale.name, SaleSchema) as any
    );
  });

  afterAll(async () => {
    await connection.dropDatabase();
    await connection.close();
  });

  const add = (supplier: Types.ObjectId, value: number) =>
    service.createCost({
      product: String(productId),
      supplier: String(supplier),
      value
    });
  const current = async () => {
    const product = await productModel.findById(productId).lean();
    return String(product.currentCost);
  };

  it('a new cost becomes the current cost of the product', async () => {
    const first = await add(supplierA, 10);
    expect(await current()).toBe(String(first._id));

    const second = await add(supplierB, 12);
    expect(await current()).toBe(String(second._id));
  });

  it('retires the previous current cost but keeps it as history', async () => {
    const first = await add(supplierA, 10);
    const second = await add(supplierA, 11);

    expect((await costModel.findById(first._id)).active).toBe(false);
    expect((await costModel.findById(second._id)).active).toBe(true);
    expect(await current()).toBe(String(second._id));
  });

  it('keeps every cost in the product history', async () => {
    const product = await productModel.findById(productId).lean();
    const history = product.costHistory.map(String);

    const all = await service.getAllCosts({ product: String(productId) });
    expect(all.map((c: any) => String(c._id)).sort()).toEqual(history.sort());
    expect(history.length).toBeGreaterThanOrEqual(3);
  });

  it('keeps the supplier of the cost, not a product reference', async () => {
    const cost = await add(supplierB, 5);

    const stored = await costModel.findById(cost._id).lean();
    expect(String(stored.supplier)).toBe(String(supplierB));
    expect(stored.product).toBeUndefined();
  });
});
