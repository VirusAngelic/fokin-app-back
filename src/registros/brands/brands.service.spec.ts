import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BrandsService } from './brands.service';
import { Brand } from '@/registros/brands/schema/brand.schema';

describe('BrandsService', () => {
  let service: BrandsService;
  const brandModel = {
    create: jest.fn(),
    find: jest.fn(),
    findByIdAndDelete: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BrandsService,
        { provide: getModelToken(Brand.name), useValue: brandModel },
      ],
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

  it('deleteBrand returns the deleted document directly, without __v (versionKey: false)', async () => {
    const deletedBrand = { _id: '1', name: 'Acme' };
    brandModel.findByIdAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue(deletedBrand),
    });

    const result = await service.deleteBrand('1');

    expect(result).toBe(deletedBrand);
    expect(result).not.toHaveProperty('__v');
  });
});
