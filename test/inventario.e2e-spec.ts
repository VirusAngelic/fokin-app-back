import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';

/**
 * Exercises the Product -> Brand/Classification/Suppliers reference
 * contract touched by 001-remove-centralized-responses (the `versionKey:
 * false` schema change on Brand/Classification/Suppliers, and the removal
 * of their centralized response types) end-to-end against a real MongoDB
 * connection, per plan.md Phase 5 (T028) and Constitution Principle IV.
 */
describe('Inventario cross-module reference contract (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('registers a product referencing a real brand, classification, and supplier, and the reference ids round-trip unchanged', async () => {
    const server = app.getHttpServer();

    const brandResponse = await request(server)
      .post('/brands/add')
      .send({
        name: 'Acme',
        description: 'Acme brand',
        website: 'https://acme.example.com'
      })
      .expect(201);
    expect(brandResponse.body).not.toHaveProperty('__v');
    const brandId = brandResponse.body._id;

    const classificationResponse = await request(server)
      .post('/classifications/add')
      .send({ name: 'Electronics', description: 'Electronics category' })
      .expect(201);
    expect(classificationResponse.body).not.toHaveProperty('__v');
    const classificationId = classificationResponse.body._id;

    const supplierResponse = await request(server)
      .post('/suppliers/add')
      .send({
        name: 'Acme Supplies',
        address: '123 Main St',
        phoneNumbers: [{ number: '555-0100', label: 'main' }]
      })
      .expect(201);
    expect(supplierResponse.body).not.toHaveProperty('__v');
    const supplierId = supplierResponse.body._id;

    const productResponse = await request(server)
      .post('/inventory/add')
      .send({
        name: 'Widget',
        brand: brandId,
        classification: classificationId,
        supplier: supplierId
      })
      .expect(201);

    // FR-003/FR-005 (Grupo B): the created Product comes back as the direct
    // Mongoose result, not wrapped in {status, message, data}.
    expect(productResponse.body).not.toHaveProperty('status');
    expect(productResponse.body).not.toHaveProperty('message');
    expect(productResponse.body).not.toHaveProperty('data');

    // The cross-module reference contract: the ids Product stores for
    // brand/classification/supplier are exactly the ones just created.
    expect(productResponse.body.brand).toBe(brandId);
    expect(productResponse.body.classification).toBe(classificationId);
    expect(productResponse.body.supplier).toBe(supplierId);

    const allProducts = await request(server).get('/inventory').expect(200);
    const created = allProducts.body.find(
      (product: { _id: string }) => product._id === productResponse.body._id
    );
    expect(created).toBeDefined();
    expect(created.brand).toBe(brandId);
    expect(created.classification).toBe(classificationId);
    expect(created.supplier).toBe(supplierId);
  });
});
