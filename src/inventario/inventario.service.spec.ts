import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { InventarioService } from './inventario.service';
import { Product } from '@/inventario/schema/product.schema';

describe('InventarioService', () => {
  let service: InventarioService;
  const productoModel = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventarioService,
        { provide: getModelToken(Product.name), useValue: productoModel },
      ],
    }).compile();

    service = module.get<InventarioService>(InventarioService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('registerProduct returns the created document directly, without a status/message/data wrapper', async () => {
    const createdProduct = { _id: '1', name: 'Widget' };
    productoModel.create.mockResolvedValue(createdProduct);

    const result = await service.registerProduct({ name: 'Widget' } as any);

    expect(result).toBe(createdProduct);
    expect(result).not.toHaveProperty('status');
    expect(result).not.toHaveProperty('message');
    expect(result).not.toHaveProperty('data');
  });
});
