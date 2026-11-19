import { Test, TestingModule } from '@nestjs/testing';
import { HttpException, HttpStatus } from '@nestjs/common';
import { SellersController } from './sellers.controller';
import { SellersService } from './sellers.service';

describe('SellersController', () => {
  let controller: SellersController;
  const sellersService = {
    createSeller: jest.fn(),
    getAllSellers: jest.fn(),
    updateSeller: jest.fn(),
    deleteSeller: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SellersController],
      providers: [{ provide: SellersService, useValue: sellersService }]
    }).compile();

    controller = module.get<SellersController>(SellersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('addSeller returns the service result directly, without a status/message/data wrapper', async () => {
    const createdSeller = { _id: '1', nombre: 'Juan' };
    sellersService.createSeller.mockResolvedValue(createdSeller);

    const result = await controller.addSeller({ nombre: 'Juan' } as any);

    expect(result).toBe(createdSeller);
  });

  it('addSeller throws a real HttpException when the service fails, instead of a 200/201 with status:500 in the body', async () => {
    sellersService.createSeller.mockRejectedValue(new Error('boom'));

    await expect(controller.addSeller({} as any)).rejects.toThrow(
      HttpException
    );
    try {
      await controller.addSeller({} as any);
    } catch (error) {
      expect(error.getStatus()).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    }
  });

  it('getAllSellers returns the raw array directly', async () => {
    const sellers = [{ _id: '1' }];
    sellersService.getAllSellers.mockResolvedValue(sellers);

    const result = await controller.getAllSellers();

    expect(result).toBe(sellers);
  });

  it('editSeller passes the id and the body to the service and returns its result directly', async () => {
    const updatedSeller = { _id: '1', nombre: 'Juan 2' };
    sellersService.updateSeller.mockResolvedValue(updatedSeller);

    const result = await controller.editSeller('1', { nombre: 'Juan 2' });

    expect(sellersService.updateSeller).toHaveBeenCalledWith('1', {
      nombre: 'Juan 2'
    });
    expect(result).toBe(updatedSeller);
  });

  it('editSeller throws a real HttpException when the service fails', async () => {
    sellersService.updateSeller.mockRejectedValue(new Error('boom'));

    await expect(controller.editSeller('1', {})).rejects.toMatchObject({
      status: HttpStatus.INTERNAL_SERVER_ERROR
    });
  });

  it('removeSeller returns the deleted document directly', async () => {
    const deletedSeller = { _id: '1' };
    sellersService.deleteSeller.mockResolvedValue(deletedSeller);

    const result = await controller.removeSeller('1');

    expect(result).toBe(deletedSeller);
  });

  it('removeSeller throws a real HttpException when the id does not exist', async () => {
    sellersService.deleteSeller.mockRejectedValue(
      new Error('Seller with id missing-id not found')
    );

    await expect(controller.removeSeller('missing-id')).rejects.toThrow(
      HttpException
    );
  });
});
