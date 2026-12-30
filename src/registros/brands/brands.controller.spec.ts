import { Test, TestingModule } from '@nestjs/testing';
import { BrandsController } from './brands.controller';
import { BrandsService } from './brands.service';

describe('BrandsController', () => {
  let controller: BrandsController;
  const brandsService = {
    createBrand: jest.fn(),
    getAllBrands: jest.fn(),
    updateBrand: jest.fn(),
    deleteBrand: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BrandsController],
      providers: [{ provide: BrandsService, useValue: brandsService }]
    }).compile();

    controller = module.get<BrandsController>(BrandsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('addBrand returns the service result directly', async () => {
    const createdBrand = { _id: '1', name: 'Acme' };
    brandsService.createBrand.mockResolvedValue(createdBrand);

    const result = await controller.addBrand({ name: 'Acme' } as any);

    expect(result).toBe(createdBrand);
  });

  it('getAllBrands returns the service result directly', async () => {
    const brands = [{ _id: '1' }];
    brandsService.getAllBrands.mockResolvedValue(brands);

    const result = await controller.getAllBrands();

    expect(result).toBe(brands);
  });

  it('editBrand passes the id and the body to the service and returns its result directly', async () => {
    const updatedBrand = { _id: '1', name: 'Acme 2' };
    brandsService.updateBrand.mockResolvedValue(updatedBrand);

    const result = await controller.editBrand('1', { name: 'Acme 2' });

    expect(brandsService.updateBrand).toHaveBeenCalledWith('1', {
      name: 'Acme 2'
    });
    expect(result).toBe(updatedBrand);
  });

  it('removeBrand returns the service result directly', async () => {
    const deletedBrand = { _id: '1' };
    brandsService.deleteBrand.mockResolvedValue(deletedBrand);

    const result = await controller.removeBrand('1');

    expect(result).toBe(deletedBrand);
  });
});
