import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { SuppliersService } from './suppliers.service';
import { Suppliers } from '@/registros/suppliers/schema/suppliers.schema';
import { Brand } from '@/registros/brands/schema/brand.schema';

const BRAND_A = '65f1b2c3d4e5f60718293a4b';
const BRAND_B = '65f1b2c3d4e5f60718293a4c';

describe('SuppliersService', () => {
  let service: SuppliersService;
  const suppliersModel = {
    create: jest.fn(),
    find: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn()
  };
  const brandModel = { countDocuments: jest.fn() };

  // find() / findByIdAndUpdate() resolve through populate('brands') and exec()
  const populated = (result: unknown) => {
    const exec = jest.fn().mockResolvedValue(result);
    const populate = jest.fn().mockReturnValue({ exec });
    return { populate, exec };
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    brandModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(2)
    });
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SuppliersService,
        { provide: getModelToken(Suppliers.name), useValue: suppliersModel },
        { provide: getModelToken(Brand.name), useValue: brandModel }
      ]
    }).compile();

    service = module.get<SuppliersService>(SuppliersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createSupplier', () => {
    const dto = { name: 'Acme Supplies', address: 'Calle 1', phoneNumbers: [] };

    it('returns the created document with its brands populated', async () => {
      const result = { _id: '1', name: 'Acme Supplies', brands: [] };
      const created = { populate: jest.fn().mockResolvedValue(result) };
      suppliersModel.create.mockResolvedValue(created);

      const returned = await service.createSupplier(dto);

      expect(created.populate).toHaveBeenCalledWith('brands');
      expect(returned).toBe(result);
      expect(returned).not.toHaveProperty('__v');
    });

    it('does not look the brands up when none are sent', async () => {
      suppliersModel.create.mockResolvedValue({
        populate: jest.fn().mockResolvedValue({})
      });

      await service.createSupplier(dto);

      expect(brandModel.countDocuments).not.toHaveBeenCalled();
      expect(suppliersModel.create).toHaveBeenCalledWith(dto);
    });

    it('stores each brand once, even if it is sent twice', async () => {
      suppliersModel.create.mockResolvedValue({
        populate: jest.fn().mockResolvedValue({})
      });

      await service.createSupplier({
        ...dto,
        brands: [BRAND_A, BRAND_B, BRAND_A]
      });

      expect(suppliersModel.create).toHaveBeenCalledWith({
        ...dto,
        brands: [BRAND_A, BRAND_B]
      });
    });

    it('rejects with 400 and creates nothing when a brand does not exist', async () => {
      brandModel.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(1)
      });

      await expect(
        service.createSupplier({ ...dto, brands: [BRAND_A, BRAND_B] })
      ).rejects.toThrow(BadRequestException);
      expect(suppliersModel.create).not.toHaveBeenCalled();
    });
  });

  describe('getAllSuppliers', () => {
    it('returns the suppliers with their brands populated', async () => {
      const suppliers = [{ _id: '1' }, { _id: '2' }];
      const query = populated(suppliers);
      suppliersModel.find.mockReturnValue(query);

      const result = await service.getAllSuppliers();

      expect(query.populate).toHaveBeenCalledWith('brands');
      expect(result).toBe(suppliers);
    });
  });

  describe('updateSupplier', () => {
    it('updates by id and returns the updated document with brands populated (new: true)', async () => {
      const updated = { _id: '1', name: 'Acme 2' };
      const query = populated(updated);
      suppliersModel.findByIdAndUpdate.mockReturnValue(query);

      const result = await service.updateSupplier('1', { name: 'Acme 2' });

      expect(suppliersModel.findByIdAndUpdate).toHaveBeenCalledWith(
        '1',
        { name: 'Acme 2' },
        { new: true }
      );
      expect(query.populate).toHaveBeenCalledWith('brands');
      expect(result).toBe(updated);
    });

    it('replaces the brands with the deduplicated list sent', async () => {
      suppliersModel.findByIdAndUpdate.mockReturnValue(populated({}));

      await service.updateSupplier('1', {
        brands: [BRAND_A, BRAND_B, BRAND_B]
      });

      expect(suppliersModel.findByIdAndUpdate).toHaveBeenCalledWith(
        '1',
        { brands: [BRAND_A, BRAND_B] },
        { new: true }
      );
    });

    it('accepts an empty list to remove every brand', async () => {
      suppliersModel.findByIdAndUpdate.mockReturnValue(populated({}));

      await service.updateSupplier('1', { brands: [] });

      expect(brandModel.countDocuments).not.toHaveBeenCalled();
      expect(suppliersModel.findByIdAndUpdate).toHaveBeenCalledWith(
        '1',
        { brands: [] },
        { new: true }
      );
    });

    it('rejects with 400 and updates nothing when a brand does not exist', async () => {
      brandModel.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(0)
      });

      await expect(
        service.updateSupplier('1', { brands: [BRAND_A] })
      ).rejects.toThrow(BadRequestException);
      expect(suppliersModel.findByIdAndUpdate).not.toHaveBeenCalled();
    });

    it('returns null when the id does not exist', async () => {
      suppliersModel.findByIdAndUpdate.mockReturnValue(populated(null));

      expect(await service.updateSupplier('missing', { name: 'x' })).toBeNull();
    });
  });

  it('deleteSupplier returns the deleted document id, unchanged from before this feature', async () => {
    suppliersModel.findByIdAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ id: '1' })
    });

    const result = await service.deleteSupplier('1');

    expect(result).toBe('1');
  });
});
