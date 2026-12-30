import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { SalesService } from './sales.service';
import { Sale } from '@/registros/sales/schema/sales.schema';
import { Cost } from '@/registros/costs/schema/costs.schema';
import { Customer } from '@/registros/customer/schema/customers.schema';
import { PaymentMethod } from '@/registros/payment-method/schema/payment-method.schema';
import { Product } from '@/inventario/schema/product.schema';

describe('SalesService', () => {
  let service: SalesService;
  const exec = (value: unknown) => ({
    exec: jest.fn().mockResolvedValue(value)
  });
  // populate().populate() chain that ends either awaited directly or via exec()
  const populated = (value: unknown) => {
    const chain: any = {
      populate: jest.fn(() => chain),
      exec: jest.fn().mockResolvedValue(value),
      then: (resolve: any, reject: any) =>
        Promise.resolve(value).then(resolve, reject)
    };
    return chain;
  };

  const saleModel = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn()
  };
  const customerModel = { exists: jest.fn() };
  const paymentMethodModel = { exists: jest.fn() };
  const productModel = { find: jest.fn() };
  const costModel = { countDocuments: jest.fn() };
  const products = (...rows: object[]) =>
    productModel.find.mockReturnValue({
      select: () => ({ lean: () => Promise.resolve(rows) })
    });

  const validDto = () => ({
    customer: 'cu1',
    paymentMethod: 'pm1',
    items: [
      { product: 'p1', cost: 'c1', quantity: 2, unitPrice: 50 },
      { product: 'p2', cost: 'c2', quantity: 1, unitPrice: 30 }
    ]
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    customerModel.exists.mockResolvedValue({ _id: 'cu1' });
    paymentMethodModel.exists.mockResolvedValue({ _id: 'pm1' });
    products(
      { _id: 'p1', currentCost: 'c1' },
      { _id: 'p2', currentCost: 'c2' }
    );
    costModel.countDocuments.mockResolvedValue(2);
    saleModel.create.mockImplementation(async (doc) => ({ _id: 's1', ...doc }));

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesService,
        { provide: getModelToken(Sale.name), useValue: saleModel },
        { provide: getModelToken(Customer.name), useValue: customerModel },
        {
          provide: getModelToken(PaymentMethod.name),
          useValue: paymentMethodModel
        },
        { provide: getModelToken(Product.name), useValue: productModel },
        { provide: getModelToken(Cost.name), useValue: costModel }
      ]
    }).compile();
    service = module.get(SalesService);
  });

  describe('createSale', () => {
    it('computes item totals, subtotal and amount (subtotal - discount + shipping)', async () => {
      const result: any = await service.createSale({
        ...validDto(),
        discount: 10,
        shippingCost: 5
      });

      expect(result.items.map((i: any) => i.totalPrice)).toEqual([100, 30]);
      expect(result.subtotal).toBe(130);
      expect(result.discount).toBe(10);
      expect(result.shippingCost).toBe(5);
      expect(result.amount).toBe(125);
    });

    it('defaults discount and shippingCost to 0 and saleDate to now', async () => {
      const result: any = await service.createSale(validDto());

      expect(result.amount).toBe(130);
      expect(result.discount).toBe(0);
      expect(result.shippingCost).toBe(0);
      expect(result.saleDate).toBeInstanceOf(Date);
    });

    it('rounds item totals, subtotal and amount to 2 decimals', async () => {
      const result: any = await service.createSale({
        ...validDto(),
        items: [
          { product: 'p1', cost: 'c1', quantity: 3, unitPrice: 0.1 },
          { product: 'p2', cost: 'c2', quantity: 1, unitPrice: 0.2 }
        ],
        discount: 0.005,
        shippingCost: 10.333
      });

      // 3 * 0.1 = 0.30000000000000004 in plain floats
      expect(result.items.map((i: any) => i.totalPrice)).toEqual([0.3, 0.2]);
      expect(result.subtotal).toBe(0.5);
      expect(result.discount).toBe(0.01);
      expect(result.shippingCost).toBe(10.33);
      expect(result.amount).toBe(10.82);
    });

    it('ignores client-sent totals: they are always recomputed', async () => {
      const dto: any = { ...validDto(), subtotal: 1, amount: 1 };
      dto.items[0].totalPrice = 1;

      const result: any = await service.createSale(dto);

      expect(result.subtotal).toBe(130);
      expect(result.amount).toBe(130);
      expect(result.items[0].totalPrice).toBe(100);
    });

    it('rejects an unknown customer', async () => {
      customerModel.exists.mockResolvedValue(null);

      await expect(service.createSale(validDto())).rejects.toThrow(
        BadRequestException
      );
      expect(saleModel.create).not.toHaveBeenCalled();
    });

    it('rejects an unknown payment method', async () => {
      paymentMethodModel.exists.mockResolvedValue(null);

      await expect(service.createSale(validDto())).rejects.toThrow(
        BadRequestException
      );
    });

    it('rejects when a product does not exist', async () => {
      products({ _id: 'p1', currentCost: 'c1' });

      await expect(service.createSale(validDto())).rejects.toThrow(
        BadRequestException
      );
    });

    it('rejects an unknown cost', async () => {
      costModel.countDocuments.mockResolvedValue(1);

      await expect(service.createSale(validDto())).rejects.toThrow(
        /costs were not found/
      );
    });

    it("rejects a cost that is not the product's current cost", async () => {
      products(
        { _id: 'p1', currentCost: 'other' },
        { _id: 'p2', currentCost: 'c2' }
      );

      await expect(service.createSale(validDto())).rejects.toThrow(
        /is not the current cost of product p1/
      );
      expect(saleModel.create).not.toHaveBeenCalled();
    });

    it('rejects a discount greater than the subtotal', async () => {
      await expect(
        service.createSale({ ...validDto(), discount: 999 })
      ).rejects.toThrow(BadRequestException);
      expect(saleModel.create).not.toHaveBeenCalled();
    });
  });

  it('getAllSales populates customer and paymentMethod and returns the raw array', async () => {
    const sales = [{ _id: 's1' }];
    const chain = populated(sales);
    saleModel.find.mockReturnValue(chain);

    expect(await service.getAllSales()).toBe(sales);
    expect(chain.populate).toHaveBeenCalledWith('customer');
    expect(chain.populate).toHaveBeenCalledWith('paymentMethod');
  });

  it('getSaleById returns the sale, or throws NotFoundException', async () => {
    const sale = { _id: 's1' };
    saleModel.findById.mockReturnValue(populated(sale));
    expect(await service.getSaleById('s1')).toBe(sale);

    saleModel.findById.mockReturnValue(populated(null));
    await expect(service.getSaleById('x')).rejects.toThrow(NotFoundException);
  });

  it('updateSale updates with new: true, or throws NotFoundException', async () => {
    const updated = { _id: 's1', status: 'delivered' };
    saleModel.findByIdAndUpdate.mockReturnValue(exec(updated));
    expect(await service.updateSale('s1', { status: 'delivered' })).toBe(
      updated
    );
    expect(saleModel.findByIdAndUpdate).toHaveBeenCalledWith(
      's1',
      { status: 'delivered' },
      { new: true }
    );

    saleModel.findByIdAndUpdate.mockReturnValue(exec(null));
    await expect(service.updateSale('x', {})).rejects.toThrow(
      NotFoundException
    );
  });

  it('deleteSale returns the deleted sale, or throws NotFoundException', async () => {
    const deleted = { _id: 's1' };
    saleModel.findByIdAndDelete.mockReturnValue(exec(deleted));
    expect(await service.deleteSale('s1')).toBe(deleted);

    saleModel.findByIdAndDelete.mockReturnValue(exec(null));
    await expect(service.deleteSale('x')).rejects.toThrow(NotFoundException);
  });
});
