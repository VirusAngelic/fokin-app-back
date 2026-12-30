import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { InventoryController } from './inventario.controller';
import { InventarioService } from './inventario.service';

describe('InventarioController', () => {
  let controller: InventoryController;
  const inventarioService = {
    registerProduct: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    listImages: jest.fn(),
    addImage: jest.fn(),
    removeImage: jest.fn(),
    generateQrCode: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InventoryController],
      providers: [{ provide: InventarioService, useValue: inventarioService }]
    }).compile();

    controller = module.get<InventoryController>(InventoryController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('registerProduct returns the service result directly, without a status/message/data wrapper', async () => {
    const createdProduct = { _id: '1', name: 'Widget' };
    inventarioService.registerProduct.mockResolvedValue(createdProduct);

    const result = await controller.registerProduct({ name: 'Widget' } as any);

    expect(result).toBe(createdProduct);
  });

  it('registerProduct keeps the status of an HttpException from the service', async () => {
    inventarioService.registerProduct.mockRejectedValue(
      new BadRequestException('Missing values for properties: color')
    );

    await expect(controller.registerProduct({} as any)).rejects.toThrow(
      BadRequestException
    );
  });

  it('registerProduct throws a real HttpException when the service fails, instead of a 200/201 with status:500 in the body', async () => {
    inventarioService.registerProduct.mockRejectedValue(new Error('boom'));

    await expect(controller.registerProduct({} as any)).rejects.toThrow(
      HttpException
    );
    try {
      await controller.registerProduct({} as any);
    } catch (error) {
      expect(error.getStatus()).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    }
  });
});
