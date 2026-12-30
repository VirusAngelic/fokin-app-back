import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BrandsService } from './brands.service';
import { Brand } from '@/registros/brands/schema/brand.schema';
import { Suppliers } from '@/registros/suppliers/schema/suppliers.schema';

describe('BrandsService', () => {
  let service: BrandsService;
  const brandModel = {
    create: jest.fn(),
    find: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn()
  };
  const suppliersModel = { updateMany: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BrandsService,
        { provide: getModelToken(Brand.name), useValue: brandModel },
        { provide: getModelToken(Suppliers.name), useValue: suppliersModel }
      ]
    }).compile();

    service = module.get<BrandsService>(BrandsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('createBrand returns the created document directly, without __v (versionKey: false)', async () => {
    const createdBrand = { _id: '1', name: 'Acme' };
    brandModel.create.mockResolvedValue(createdBrand);

    const result = await service.createBrand({ name: 'Acme' } as any);

    expect(result).toBe(createdBrand);
    expect(result).not.toHaveProperty('__v');
  });

  it('getAllBrands returns the raw array directly, without __v (versionKey: false)', async () => {
    const brands = [{ _id: '1' }, { _id: '2' }];
    brandModel.find.mockResolvedValue(brands);

    const result = await service.getAllBrands();

    expect(result).toBe(brands);
    expect(result.every((brand) => !('__v' in brand))).toBe(true);
  });

  it('updateBrand updates by id and returns the updated document (new: true)', async () => {
    const updatedBrand = { _id: '1', name: 'Acme 2' };
    const exec = jest.fn().mockResolvedValue(updatedBrand);
    brandModel.findByIdAndUpdate.mockReturnValue({ exec });

    const result = await service.updateBrand('1', { name: 'Acme 2' });

    expect(brandModel.findByIdAndUpdate).toHaveBeenCalledWith(
      '1',
      { name: 'Acme 2' },
      { new: true }
    );
    expect(result).toBe(updatedBrand);
  });

  it('updateBrand returns null when the id does not exist', async () => {
    brandModel.findByIdAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null)
    });

    expect(await service.updateBrand('missing', { name: 'x' })).toBeNull();
  });

  it('deleteBrand returns the deleted document directly, without __v (versionKey: false)', async () => {
    const deletedBrand = { _id: '1', name: 'Acme' };
    brandModel.findByIdAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue(deletedBrand)
    });
    suppliersModel.updateMany.mockReturnValue({
      exec: jest.fn().mockResolvedValue({})
    });

    const result = await service.deleteBrand('1');

    expect(result).toBe(deletedBrand);
    expect(result).not.toHaveProperty('__v');
  });

  it('deleteBrand removes the brand from every supplier that lists it', async () => {
    brandModel.findByIdAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: '1', name: 'Acme' })
    });
    suppliersModel.updateMany.mockReturnValue({
      exec: jest.fn().mockResolvedValue({})
    });

    await service.deleteBrand('1');

    expect(suppliersModel.updateMany).toHaveBeenCalledWith(
      { brands: '1' },
      { $pull: { brands: '1' } }
    );
  });

  it('deleteBrand leaves the suppliers alone when the brand does not exist', async () => {
    brandModel.findByIdAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null)
    });

    expect(await service.deleteBrand('missing')).toBeNull();
    expect(suppliersModel.updateMany).not.toHaveBeenCalled();
  });
});
