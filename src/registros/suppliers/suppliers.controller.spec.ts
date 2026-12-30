import { Test, TestingModule } from '@nestjs/testing';
import { SuppliersController } from './suppliers.controller';
import { SuppliersService } from './suppliers.service';

describe('SuppliersController', () => {
  let controller: SuppliersController;
  const suppliersService = {
    createSupplier: jest.fn(),
    updateSupplier: jest.fn(),
    deleteSupplier: jest.fn(),
    getAllSuppliers: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SuppliersController],
      providers: [{ provide: SuppliersService, useValue: suppliersService }]
    }).compile();

    controller = module.get<SuppliersController>(SuppliersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('addSuppliers returns the service result directly on success (unchanged from before this feature)', async () => {
    const created = { _id: '1', name: 'Acme Supplies' };
    suppliersService.createSupplier.mockResolvedValue(created);

    const result = await controller.addSuppliers({
      name: 'Acme Supplies'
    } as any);

    expect(result).toBe(created);
  });

  it('addSuppliers still uses HttpStatus.INTERNAL_SERVER_ERROR for its catch block (unchanged from before this feature)', () => {
    const source = controller.addSuppliers.toString();
    expect(source).toContain('INTERNAL_SERVER_ERROR');
  });

  it('getAllSuppliers returns the service result directly', async () => {
    const suppliers = [{ _id: '1' }];
    suppliersService.getAllSuppliers.mockResolvedValue(suppliers);

    const result = await controller.getAllSuppliers();

    expect(result).toBe(suppliers);
  });

  it('deleteSuppliers returns the service result directly (unrelated to the shared-response removal)', async () => {
    suppliersService.deleteSupplier.mockResolvedValue('1');

    const result = await controller.deleteSuppliers('1');

    expect(result).toBe('1');
  });

  it('editSupplier passes the id and the body to the service and returns its result directly', async () => {
    const updated = { _id: '1', name: 'Acme 2' };
    suppliersService.updateSupplier.mockResolvedValue(updated);

    const result = await controller.editSupplier('1', { name: 'Acme 2' });

    expect(suppliersService.updateSupplier).toHaveBeenCalledWith('1', {
      name: 'Acme 2'
    });
    expect(result).toBe(updated);
  });
});
