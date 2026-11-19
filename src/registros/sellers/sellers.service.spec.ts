import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { SellersService } from './sellers.service';
import { Seller } from '@/registros/sellers/schema/seller.schema';

describe('SellersService', () => {
  let service: SellersService;
  const sellerModel = {
    create: jest.fn(),
    find: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SellersService,
        { provide: getModelToken(Seller.name), useValue: sellerModel }
      ]
    }).compile();

    service = module.get<SellersService>(SellersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('createSeller returns the created document directly, without a status/message/data wrapper', async () => {
    const createdSeller = { _id: '1', nombre: 'Juan' };
    sellerModel.create.mockResolvedValue(createdSeller);

    const result = await service.createSeller({ nombre: 'Juan' } as any);

    expect(result).toBe(createdSeller);
    expect(result).not.toHaveProperty('status');
    expect(result).not.toHaveProperty('message');
    expect(result).not.toHaveProperty('data');
  });

  it('getAllSellers returns the raw array directly, without a wrapper', async () => {
    const sellers = [{ _id: '1' }, { _id: '2' }];
    sellerModel.find.mockResolvedValue(sellers);

    const result = await service.getAllSellers();

    expect(result).toBe(sellers);
  });

  it('updateSeller updates by id and returns the updated document (new: true)', async () => {
    const updated = { _id: '1', nombre: 'Juan 2' };
    sellerModel.findByIdAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(updated)
    });

    const result = await service.updateSeller('1', { nombre: 'Juan 2' });

    expect(sellerModel.findByIdAndUpdate).toHaveBeenCalledWith(
      '1',
      { nombre: 'Juan 2' },
      { new: true }
    );
    expect(result).toBe(updated);
  });

  it('updateSeller returns null when the id does not exist', async () => {
    sellerModel.findByIdAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null)
    });

    expect(await service.updateSeller('missing', { nombre: 'x' })).toBeNull();
  });

  it('deleteSeller returns the deleted document when found', async () => {
    const deletedSeller = { _id: '1', nombre: 'Juan' };
    sellerModel.findByIdAndDelete.mockResolvedValue(deletedSeller);

    const result = await service.deleteSeller('1');

    expect(result).toBe(deletedSeller);
  });

  it('deleteSeller throws when the id does not exist, instead of returning a {status: 500} body', async () => {
    sellerModel.findByIdAndDelete.mockResolvedValue(null);

    await expect(service.deleteSeller('missing-id')).rejects.toThrow();
  });
});
