import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import {
  BadRequestException,
  ConflictException,
  NotFoundException
} from '@nestjs/common';
import { CostsService } from './costs.service';
import { Cost } from '@/registros/costs/schema/costs.schema';
import { Product } from '@/inventario/schema/product.schema';
import { Sale } from '@/registros/sales/schema/sales.schema';
import { Suppliers } from '@/registros/suppliers/schema/suppliers.schema';

describe('CostsService', () => {
  let service: CostsService;
  const exec = (value: unknown) => ({
    exec: jest.fn().mockResolvedValue(value)
  });
  const lean = (value: unknown) => ({
    select: () => ({ lean: () => Promise.resolve(value) })
  });
  const costModel = {
    create: jest.fn(),
    updateOne: jest.fn(),
    deleteOne: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findOne: jest.fn()
  };
  const productModel = {
    findById: jest.fn(),
    findOne: jest.fn(),
    updateOne: jest.fn()
  };
  const saleModel = { exists: jest.fn() };
  const supplierModel = { exists: jest.fn() };
  const populated = (value: unknown) => {
    const chain: any = {
      populate: jest.fn(() => chain),
      sort: jest.fn(() => chain),
      then: (resolve: any, reject: any) =>
        Promise.resolve(value).then(resolve, reject)
    };
    return chain;
  };
  const dto = { product: 'p1', supplier: 's1', value: 10 } as any;
  const costData = { supplier: 's1', value: 10 };

  beforeEach(async () => {
    jest.clearAllMocks();
    productModel.findById.mockReturnValue(
      exec({ _id: 'p1', suppliers: ['s1'], currentCost: 'old1' })
    );
    supplierModel.exists.mockResolvedValue({ _id: 's1' });
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CostsService,
        { provide: getModelToken(Cost.name), useValue: costModel },
        { provide: getModelToken(Product.name), useValue: productModel },
        { provide: getModelToken(Suppliers.name), useValue: supplierModel },
        { provide: getModelToken(Sale.name), useValue: saleModel }
      ]
    }).compile();
    service = module.get(CostsService);
  });

  describe('deleteCost', () => {
    const sorted = (value: unknown) => ({
      sort: () => lean(value)
    });

    beforeEach(() => {
      costModel.findById.mockReturnValue(lean({ _id: 'c1' }));
      saleModel.exists.mockResolvedValue(null);
    });

    it('fails with 404 when the cost does not exist', async () => {
      costModel.findById.mockReturnValue(lean(null));
      await expect(service.deleteCost('c1')).rejects.toThrow(NotFoundException);
    });

    it('rejects with 409 when a sale uses the cost', async () => {
      saleModel.exists.mockResolvedValue({ _id: 's1' });
      await expect(service.deleteCost('c1')).rejects.toThrow(ConflictException);
      expect(saleModel.exists).toHaveBeenCalledWith({ 'items.cost': 'c1' });
      expect(costModel.deleteOne).not.toHaveBeenCalled();
    });

    it('removes a non-current cost from the product history', async () => {
      productModel.findOne.mockReturnValue(
        lean({ _id: 'p1', currentCost: 'c2', costHistory: ['c1', 'c2'] })
      );

      await service.deleteCost('c1');

      expect(productModel.updateOne).toHaveBeenCalledWith(
        { _id: 'p1' },
        { $pull: { costHistory: 'c1' } }
      );
      expect(costModel.deleteOne).toHaveBeenCalledWith({ _id: 'c1' });
    });

    it('promotes the latest remaining cost when the current one is deleted', async () => {
      productModel.findOne.mockReturnValue(
        lean({ _id: 'p1', currentCost: 'c1', costHistory: ['c0', 'c1'] })
      );
      costModel.findOne.mockReturnValue(sorted({ _id: 'c0' }));

      await service.deleteCost('c1');

      expect(productModel.updateOne).toHaveBeenCalledWith(
        { _id: 'p1' },
        { $pull: { costHistory: 'c1' }, currentCost: 'c0' }
      );
      expect(costModel.updateOne).toHaveBeenCalledWith(
        { _id: 'c0' },
        { active: true }
      );
    });

    it('leaves the product without cost when it was the only one', async () => {
      productModel.findOne.mockReturnValue(
        lean({ _id: 'p1', currentCost: 'c1', costHistory: ['c1'] })
      );

      await service.deleteCost('c1');

      expect(productModel.updateOne).toHaveBeenCalledWith(
        { _id: 'p1' },
        { $pull: { costHistory: 'c1' }, $unset: { currentCost: '' } }
      );
    });
  });

  describe('createCost', () => {
    it('creates the cost without a product link and makes it the product current cost', async () => {
      const created = { _id: 'c1', supplier: 's1' };
      costModel.create.mockResolvedValue(created);

      expect(await service.createCost(dto)).toBe(created);

      expect(costModel.create).toHaveBeenCalledWith(costData);
      expect(productModel.updateOne).toHaveBeenCalledWith(
        { _id: 'p1' },
        { currentCost: 'c1', $push: { costHistory: 'c1' } }
      );
    });

    it('retires the previous current cost of the product', async () => {
      costModel.create.mockResolvedValue({ _id: 'c2' });

      await service.createCost(dto);

      expect(costModel.updateOne).toHaveBeenCalledWith(
        { _id: 'old1' },
        { active: false }
      );
    });

    it('only creates the cost when no product is given', async () => {
      costModel.create.mockResolvedValue({ _id: 'c1' });

      await service.createCost({ supplier: 's1', value: 10 } as any);

      expect(costModel.create).toHaveBeenCalledWith(costData);
      expect(productModel.findById).not.toHaveBeenCalled();
      expect(productModel.updateOne).not.toHaveBeenCalled();
    });

    it('removes the new cost when linking it to the product fails', async () => {
      costModel.create.mockResolvedValue({ _id: 'c2' });
      productModel.updateOne.mockRejectedValue(new Error('boom'));

      await expect(service.createCost(dto)).rejects.toThrow('boom');

      expect(costModel.deleteOne).toHaveBeenCalledWith({ _id: 'c2' });
      expect(costModel.updateOne).not.toHaveBeenCalled();
    });

    it('rejects an unknown product or supplier without writing anything', async () => {
      productModel.findById.mockReturnValue(exec(null));
      await expect(service.createCost(dto)).rejects.toThrow(
        BadRequestException
      );

      productModel.findById.mockReturnValue(
        exec({ _id: 'p1', suppliers: ['s1'] })
      );
      supplierModel.exists.mockResolvedValue(null);
      await expect(service.createCost(dto)).rejects.toThrow(
        /Supplier with id s1 not found/
      );

      expect(costModel.create).not.toHaveBeenCalled();
      expect(productModel.updateOne).not.toHaveBeenCalled();
    });

    it('rejects a supplier that is not in Product.suppliers without writing anything', async () => {
      productModel.findById.mockReturnValue(
        exec({ _id: 'p1', suppliers: ['other'] })
      );

      await expect(service.createCost(dto)).rejects.toThrow(
        /is not a supplier of product/
      );

      expect(costModel.create).not.toHaveBeenCalled();
      expect(productModel.updateOne).not.toHaveBeenCalled();
    });
  });

  it('getAllCosts lists everything populated, or filters by supplier and active', async () => {
    const costs = [{ _id: '1' }];
    const chain = populated(costs);
    costModel.find.mockReturnValue(chain);

    expect(await service.getAllCosts()).toBe(costs);
    expect(chain.sort).toHaveBeenCalledWith({ purchase_date: -1 });
    expect(costModel.find).toHaveBeenLastCalledWith({});
    expect(chain.populate).toHaveBeenCalledWith('supplier', 'name');

    await service.getAllCosts({ supplier: 's1', active: false });
    expect(costModel.find).toHaveBeenLastCalledWith({
      supplier: 's1',
      active: false
    });
  });

  it('getAllCosts by product returns its cost history', async () => {
    productModel.findById.mockReturnValue(lean({ costHistory: ['c8', 'c9'] }));
    costModel.find.mockReturnValue(populated([]));

    await service.getAllCosts({ product: 'p1' });

    expect(costModel.find).toHaveBeenLastCalledWith({
      _id: { $in: ['c8', 'c9'] }
    });
  });

  it('getCostById returns the cost, or throws NotFoundException', async () => {
    const cost = { _id: '1' };
    costModel.findById.mockReturnValue(exec(cost));
    expect(await service.getCostById('1')).toBe(cost);

    costModel.findById.mockReturnValue(exec(null));
    await expect(service.getCostById('x')).rejects.toThrow(NotFoundException);
  });

  describe('updateCost', () => {
    it('throws NotFoundException when the cost does not exist', async () => {
      costModel.findByIdAndUpdate.mockReturnValue(exec(null));

      await expect(service.updateCost('x', { active: true })).rejects.toThrow(
        NotFoundException
      );
    });

    it('only writes `active`', async () => {
      const updated = { _id: 'c1', active: false };
      costModel.findByIdAndUpdate.mockReturnValue(exec(updated));

      expect(
        await service.updateCost('c1', { active: false, value: 99 } as any)
      ).toBe(updated);
      expect(costModel.findByIdAndUpdate).toHaveBeenCalledWith(
        'c1',
        { active: false },
        { new: true }
      );
    });
  });
});
