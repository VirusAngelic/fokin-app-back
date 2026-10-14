import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { SuppliersService } from './suppliers.service';
import { Suppliers } from '@/registros/suppliers/schema/suppliers.schema';

describe('SuppliersService', () => {
  let service: SuppliersService;
  const suppliersModel = {
    create: jest.fn(),
    find: jest.fn(),
    findByIdAndDelete: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SuppliersService,
        { provide: getModelToken(Suppliers.name), useValue: suppliersModel },
      ],
    }).compile();

    service = module.get<SuppliersService>(SuppliersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('createSupplier returns the created document directly, without __v (versionKey: false)', async () => {
    const created = { _id: '1', name: 'Acme Supplies' };
    suppliersModel.create.mockResolvedValue(created);

    const result = await service.createSupplier({
      name: 'Acme Supplies',
    } as any);

    expect(result).toBe(created);
    expect(result).not.toHaveProperty('__v');
  });

  it('getAllSuppliers returns the raw array directly', async () => {
    const suppliers = [{ _id: '1' }, { _id: '2' }];
    suppliersModel.find.mockResolvedValue(suppliers);

    const result = await service.getAllSuppliers();

    expect(result).toBe(suppliers);
  });

  it('deleteSupplier returns the deleted document id, unchanged from before this feature', async () => {
    suppliersModel.findByIdAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ id: '1' }),
    });

    const result = await service.deleteSupplier('1');

    expect(result).toBe('1');
  });
});
