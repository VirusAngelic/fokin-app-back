import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  HttpStatus,
  NotFoundException
} from '@nestjs/common';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';

describe('SalesController', () => {
  let controller: SalesController;
  const service = {
    createSale: jest.fn(),
    getAllSales: jest.fn(),
    getSaleById: jest.fn(),
    updateSale: jest.fn(),
    deleteSale: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SalesController],
      providers: [{ provide: SalesService, useValue: service }]
    }).compile();
    controller = module.get(SalesController);
  });

  it('addSale returns the service result directly', async () => {
    const created = { _id: 's1' };
    service.createSale.mockResolvedValue(created);

    expect(await controller.addSale({} as any)).toBe(created);
  });

  it('addSale keeps the 400 raised by the service validations', async () => {
    service.createSale.mockRejectedValue(new BadRequestException('bad'));

    await expect(controller.addSale({} as any)).rejects.toMatchObject({
      status: HttpStatus.BAD_REQUEST
    });
  });

  it('addSale maps unexpected errors to a 500 HttpException', async () => {
    service.createSale.mockRejectedValue(new Error('boom'));

    await expect(controller.addSale({} as any)).rejects.toMatchObject({
      status: HttpStatus.INTERNAL_SERVER_ERROR
    });
  });

  it('getAllSales returns the raw array', async () => {
    const sales = [{ _id: 's1' }];
    service.getAllSales.mockResolvedValue(sales);

    expect(await controller.getAllSales()).toBe(sales);
  });

  it('getSale keeps the 404 of the service', async () => {
    service.getSaleById.mockRejectedValue(new NotFoundException('nope'));

    await expect(controller.getSale('x')).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND
    });
  });

  it('editSale passes id and body to the service', async () => {
    const updated = { _id: 's1', status: 'delivered' };
    service.updateSale.mockResolvedValue(updated);

    expect(await controller.editSale('s1', { status: 'delivered' })).toBe(
      updated
    );
    expect(service.updateSale).toHaveBeenCalledWith('s1', {
      status: 'delivered'
    });
  });

  it('removeSale returns the deleted document', async () => {
    service.deleteSale.mockResolvedValue({ _id: 's1' });

    expect(await controller.removeSale('s1')).toEqual({ _id: 's1' });
  });
});
