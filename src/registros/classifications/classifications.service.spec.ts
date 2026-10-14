import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ClassificationsService } from './classifications.service';
import { Classification } from '@/registros/classifications/schema/classification.schema';

describe('ClassificationsService', () => {
  let service: ClassificationsService;
  const classificationModel = {
    create: jest.fn(),
    find: jest.fn(),
    findByIdAndDelete: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClassificationsService,
        {
          provide: getModelToken(Classification.name),
          useValue: classificationModel,
        },
      ],
    }).compile();

    service = module.get<ClassificationsService>(ClassificationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('createClassification returns the created document directly, without __v (versionKey: false)', async () => {
    const created = { _id: '1', name: 'Electronics' };
    classificationModel.create.mockResolvedValue(created);

    const result = await service.createClassification({
      name: 'Electronics',
    } as any);

    expect(result).toBe(created);
    expect(result).not.toHaveProperty('__v');
  });

  it('getAllClassifications returns the raw array directly', async () => {
    const classifications = [{ _id: '1' }, { _id: '2' }];
    classificationModel.find.mockResolvedValue(classifications);

    const result = await service.getAllClassifications();

    expect(result).toBe(classifications);
  });

  it('deleteClassification returns the deleted document directly, without __v (versionKey: false)', async () => {
    const deleted = { _id: '1' };
    classificationModel.findByIdAndDelete.mockReturnValue({
      exec: jest.fn().mockResolvedValue(deleted),
    });

    const result = await service.deleteClassification('1');

    expect(result).toBe(deleted);
    expect(result).not.toHaveProperty('__v');
  });
});
