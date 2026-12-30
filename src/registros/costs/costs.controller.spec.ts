import { Test, TestingModule } from '@nestjs/testing';
import { HttpStatus, NotFoundException } from '@nestjs/common';
import { CostsController } from './costs.controller';
import { CostsService } from './costs.service';

describe('CostsController', () => {
  let controller: CostsController;
  const service = {
    createCost: jest.fn(),
    getAllCosts: jest.fn(),
    getCostById: jest.fn(),
    updateCost: jest.fn(),
    deleteCost: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CostsController],
      providers: [{ provide: CostsService, useValue: service }]
    }).compile();
    controller = module.get(CostsController);
  });

  it('addCost returns the service result directly', async () => {
    const created = { _id: '1' };
    service.createCost.mockResolvedValue(created);

    expect(await controller.addCost({} as any)).toBe(created);
  });

  it('addCost maps unexpected errors (e.g. duplicated UUID) to a 500 HttpException', async () => {
    service.createCost.mockRejectedValue(new Error('E11000'));

    await expect(controller.addCost({} as any)).rejects.toMatchObject({
      status: HttpStatus.INTERNAL_SERVER_ERROR
    });
  });

  it('getAllCosts forwards the filters', async () => {
    const costs = [{ _id: '1' }];
    service.getAllCosts.mockResolvedValue(costs);

    expect(await controller.getAllCosts({ product: 'p1', active: true })).toBe(
      costs
    );
    expect(service.getAllCosts).toHaveBeenCalledWith({
      product: 'p1',
      active: true
    });
  });

  it('getCost keeps the 404 of the service', async () => {
    service.getCostById.mockRejectedValue(new NotFoundException('nope'));

    await expect(controller.getCost('x')).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND
    });
  });

  it('editCost passes id and body to the service', async () => {
    const updated = { _id: '1', active: false };
    service.updateCost.mockResolvedValue(updated);

    expect(await controller.editCost('1', { active: false })).toBe(updated);
    expect(service.updateCost).toHaveBeenCalledWith('1', { active: false });
  });

  it('deleteCost returns the service result and keeps its HTTP errors', async () => {
    service.deleteCost.mockResolvedValue({ _id: '1' });
    expect(await controller.deleteCost('1')).toEqual({ _id: '1' });

    service.deleteCost.mockRejectedValue(new NotFoundException('nope'));
    await expect(controller.deleteCost('1')).rejects.toThrow(NotFoundException);
  });
});
