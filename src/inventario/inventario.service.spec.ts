import * as QRCode from 'qrcode';
import {
  BadRequestException,
  ConflictException,
  NotFoundException
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { InventarioService } from './inventario.service';
import { Suppliers } from '@/registros/suppliers/schema/suppliers.schema';
import { Classification } from '@/registros/classifications/schema/classification.schema';
import { Cost } from '@/registros/costs/schema/costs.schema';
import { Sale } from '@/registros/sales/schema/sales.schema';
import { Product } from '@/inventario/schema/product.schema';

describe('InventarioService', () => {
  let service: InventarioService;
  const productoModel = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    deleteOne: jest.fn(),
    updateOne: jest.fn()
  };
  const saleModel = { exists: jest.fn() };
  const suppliersModel = { countDocuments: jest.fn() };
  const classificationModel = { findById: jest.fn() };
  const costModel = { findById: jest.fn() };
  const lean = (value: unknown) => ({
    lean: jest.fn().mockResolvedValue(value)
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    costModel.findById.mockReturnValue(lean({ _id: 'k1', supplier: 's1' }));
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventarioService,
        { provide: getModelToken(Product.name), useValue: productoModel },
        { provide: getModelToken(Suppliers.name), useValue: suppliersModel },
        { provide: getModelToken(Cost.name), useValue: costModel },
        { provide: getModelToken(Sale.name), useValue: saleModel },
        {
          provide: getModelToken(Classification.name),
          useValue: classificationModel
        }
      ]
    }).compile();

    service = module.get<InventarioService>(InventarioService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('registerProduct returns the created document directly, without a status/message/data wrapper', async () => {
    const createdProduct = { _id: '1', name: 'Widget' };
    productoModel.create.mockResolvedValue(createdProduct);
    classificationModel.findById.mockReturnValue(lean({ properties: {} }));

    const result = await service.registerProduct({
      name: 'Widget',
      classification: 'c1',
      currentCost: 'k1'
    } as any);

    expect(result).toBe(createdProduct);
    expect(result).not.toHaveProperty('status');
    expect(result).not.toHaveProperty('message');
    expect(result).not.toHaveProperty('data');
  });

  describe('remove', () => {
    const found = (value: unknown) => ({
      select: () => ({ lean: jest.fn().mockResolvedValue(value) })
    });

    beforeEach(() => saleModel.exists.mockResolvedValue(null));

    it('deletes a product without costs or sales', async () => {
      productoModel.findById.mockReturnValue(
        found({ _id: 'p1', costHistory: [] })
      );
      await expect(service.remove('p1')).resolves.toEqual({ _id: 'p1' });
      expect(productoModel.deleteOne).toHaveBeenCalledWith({ _id: 'p1' });
    });

    it('fails with 404 when the product does not exist', async () => {
      productoModel.findById.mockReturnValue(found(null));
      await expect(service.remove('p1')).rejects.toThrow('Product not found');
    });

    it('rejects with 409 when the product has costs', async () => {
      productoModel.findById.mockReturnValue(
        found({ _id: 'p1', costHistory: ['k1'], currentCost: 'k1' })
      );
      await expect(service.remove('p1')).rejects.toThrow(ConflictException);
      expect(productoModel.deleteOne).not.toHaveBeenCalled();
    });

    it('rejects with 409 when the product has sales', async () => {
      productoModel.findById.mockReturnValue(
        found({ _id: 'p1', costHistory: [] })
      );
      saleModel.exists.mockResolvedValue({ _id: 's1' });
      await expect(service.remove('p1')).rejects.toThrow(ConflictException);
      expect(saleModel.exists).toHaveBeenCalledWith({ 'items.product': 'p1' });
      expect(productoModel.deleteOne).not.toHaveBeenCalled();
    });
  });

  describe('images', () => {
    const OID = '507f1f77bcf86cd799439011';
    const IMG = '507f1f77bcf86cd799439012';
    const dto = {
      name: 'front.jpg',
      mimeType: 'image/jpeg',
      data: Buffer.from('abc').toString('base64')
    };
    const leanSelect = (value: unknown) => ({
      select: () => ({ lean: jest.fn().mockResolvedValue(value) })
    });

    it('lists the images with their bytes in base64', async () => {
      productoModel.findById.mockReturnValue({
        select: () =>
          Promise.resolve({
            images: [
              {
                _id: IMG,
                name: 'a.png',
                mimeType: 'image/png',
                data: Buffer.from('abc')
              }
            ]
          })
      });
      await expect(service.listImages(OID)).resolves.toEqual([
        { _id: IMG, name: 'a.png', mimeType: 'image/png', data: 'YWJj' }
      ]);
    });

    it('adds an image to the product', async () => {
      productoModel.findById.mockReturnValue(leanSelect({ images: [] }));
      const result = await service.addImage(OID, dto);
      expect(result).toEqual({
        _id: expect.any(String),
        name: 'front.jpg',
        mimeType: 'image/jpeg'
      });
      expect(productoModel.updateOne).toHaveBeenCalledWith(
        { _id: OID },
        {
          $push: {
            images: expect.objectContaining({
              name: 'front.jpg',
              data: expect.any(Buffer)
            })
          }
        }
      );
    });

    it('keeps the thumbnail of the first image on the product', async () => {
      productoModel.findById.mockReturnValue(leanSelect({ images: [] }));
      await service.addImage(OID, { ...dto, thumbnail: 'dGh1bWI=' });
      expect(productoModel.updateOne).toHaveBeenCalledWith(
        { _id: OID },
        {
          $push: {
            images: expect.objectContaining({ thumbnail: 'dGh1bWI=' })
          },
          $set: { thumbnail: 'dGh1bWI=' }
        }
      );
    });

    it('does not replace the product thumbnail with a later image', async () => {
      productoModel.findById.mockReturnValue(
        leanSelect({ images: [{ _id: IMG }] })
      );
      await service.addImage(OID, { ...dto, thumbnail: 'dGh1bWI=' });
      expect(productoModel.updateOne.mock.calls[0][1]).not.toHaveProperty(
        '$set'
      );
    });

    it('rejects an image over the size limit', async () => {
      const big = Buffer.alloc(1024 * 1024 + 1).toString('base64');
      await expect(
        service.addImage(OID, { ...dto, data: big })
      ).rejects.toThrow(BadRequestException);
      expect(productoModel.updateOne).not.toHaveBeenCalled();
    });

    it('rejects with 409 when the product already has the maximum', async () => {
      productoModel.findById.mockReturnValue(
        leanSelect({ images: new Array(8).fill({}) })
      );
      await expect(service.addImage(OID, dto)).rejects.toThrow(
        ConflictException
      );
    });

    it('fails with 404 when the product does not exist', async () => {
      productoModel.findById.mockReturnValue(leanSelect(null));
      await expect(service.addImage(OID, dto)).rejects.toThrow(
        NotFoundException
      );
    });

    it('removes an image by id', async () => {
      productoModel.updateOne.mockResolvedValue({
        matchedCount: 1,
        modifiedCount: 1
      });
      await expect(service.removeImage(OID, IMG)).resolves.toEqual({
        _id: IMG
      });
      expect(productoModel.updateOne).toHaveBeenCalledWith(
        { _id: OID },
        { $pull: { images: { _id: IMG } } }
      );
    });

    it('moves the thumbnail to the next image, or clears it', async () => {
      productoModel.updateOne.mockResolvedValue({
        matchedCount: 1,
        modifiedCount: 1
      });
      productoModel.findById.mockReturnValueOnce(
        leanSelect({ images: [{ thumbnail: 'bmV4dA==' }] })
      );
      await service.removeImage(OID, IMG);
      expect(productoModel.updateOne).toHaveBeenLastCalledWith(
        { _id: OID },
        { $set: { thumbnail: 'bmV4dA==' } }
      );

      productoModel.findById.mockReturnValueOnce(leanSelect({ images: [] }));
      await service.removeImage(OID, IMG);
      expect(productoModel.updateOne).toHaveBeenLastCalledWith(
        { _id: OID },
        { $unset: { thumbnail: '' } }
      );
    });

    it('fails with 404 when the image is not in the product', async () => {
      productoModel.updateOne.mockResolvedValue({
        matchedCount: 1,
        modifiedCount: 0
      });
      await expect(service.removeImage(OID, IMG)).rejects.toThrow(
        'Image not found'
      );
    });

    it('rejects malformed ids with 400', async () => {
      await expect(service.removeImage('nope', IMG)).rejects.toThrow(
        BadRequestException
      );
      await expect(service.listImages('nope')).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('QR code', () => {
    beforeEach(() =>
      classificationModel.findById.mockReturnValue(lean({ properties: {} }))
    );

    it('generates and stores the QR right after registering the product', async () => {
      productoModel.create.mockResolvedValue({ _id: 'p1', UUID: 'u-1' });
      const withQr = { _id: 'p1', qrcode: Buffer.from('qr') };
      productoModel.findByIdAndUpdate.mockResolvedValue(withQr);

      const result = await service.registerProduct({
        name: 'x',
        classification: 'c1'
      } as any);

      expect(productoModel.findByIdAndUpdate).toHaveBeenCalledWith(
        'p1',
        { qrcode: expect.any(Buffer) },
        { new: true, runValidators: true }
      );
      expect(result).toBe(withQr);
    });

    it('encodes the product UUID in the QR', async () => {
      const spy = jest.spyOn(QRCode, 'toBuffer');
      productoModel.create.mockResolvedValue({ _id: 'p1', UUID: 'u-1' });
      productoModel.findByIdAndUpdate.mockResolvedValue({ _id: 'p1' });

      await service.registerProduct({ name: 'x', classification: 'c1' } as any);

      expect(spy).toHaveBeenCalledWith('u-1');
    });

    it('generateQrCode reads the stored UUID of the product', async () => {
      const spy = jest.spyOn(QRCode, 'toBuffer');
      productoModel.findById.mockReturnValue({
        select: () => lean({ _id: 'p1', UUID: 'u-2' })
      });
      productoModel.findByIdAndUpdate.mockResolvedValue({ _id: 'p1' });

      await service.generateQrCode('p1');

      expect(spy).toHaveBeenCalledWith('u-2');
    });

    it('generateQrCode fails for a missing product', async () => {
      productoModel.findById.mockReturnValue({ select: () => lean(null) });
      await expect(service.generateQrCode('p1')).rejects.toThrow(
        'Product not found'
      );
    });

    it('still returns the product when the QR cannot be stored', async () => {
      const created = { _id: 'p1', UUID: 'u-1' };
      productoModel.create.mockResolvedValue(created);
      productoModel.findByIdAndUpdate.mockRejectedValue(new Error('boom'));

      const result = await service.registerProduct({
        name: 'x',
        classification: 'c1'
      } as any);

      expect(result).toBe(created);
    });
  });

  describe('classification properties', () => {
    const base = {
      name: 'Cable',
      brand: 'b1',
      classification: 'c1',
      currentCost: 'k1'
    } as any;
    const withClassification = (properties: object | null) =>
      classificationModel.findById.mockReturnValue(
        lean(properties === null ? null : { properties })
      );

    it('registers the product when it gives a value for every property', async () => {
      withClassification({ calibre: 'mm', largo: 'm' });
      productoModel.create.mockResolvedValue({ _id: '1' });
      const dto = { ...base, properties: { calibre: '12', largo: '100' } };

      await service.registerProduct(dto);

      expect(productoModel.create).toHaveBeenCalledWith({
        ...dto,
        suppliers: ['s1'],
        costHistory: ['k1']
      });
    });

    it('rejects with 400 naming the properties without a value', async () => {
      withClassification({ calibre: 'mm', largo: 'm', color: '' });

      await expect(
        service.registerProduct({
          ...base,
          properties: { calibre: '12', largo: '  ' }
        })
      ).rejects.toThrow('Missing values for properties: largo, color');
      expect(productoModel.create).not.toHaveBeenCalled();
    });

    it('rejects a product without properties when the classification has some', async () => {
      withClassification({ calibre: 'mm' });

      await expect(service.registerProduct(base)).rejects.toBeInstanceOf(
        BadRequestException
      );
    });

    it('rejects properties the classification does not define', async () => {
      withClassification({ calibre: 'mm' });

      await expect(
        service.registerProduct({
          ...base,
          properties: { calibre: '12', extra: 'x' }
        })
      ).rejects.toThrow('not defined by the classification: extra');
    });

    it('accepts a product without properties when the classification has none', async () => {
      withClassification({});
      productoModel.create.mockResolvedValue({ _id: '1' });

      await service.registerProduct(base);

      expect(productoModel.create).toHaveBeenCalled();
    });

    it('rejects with 400 when the classification does not exist', async () => {
      withClassification(null);

      await expect(service.registerProduct(base)).rejects.toThrow(
        'Classification does not exist'
      );
    });

    it('validates an update against the stored classification and the new properties', async () => {
      productoModel.findById.mockReturnValue(
        lean({ classification: 'c1', properties: { calibre: '12' } })
      );
      withClassification({ calibre: 'mm' });
      productoModel.findByIdAndUpdate.mockResolvedValue({ _id: '1' });

      await service.update('1', { properties: { calibre: '14' } });

      expect(classificationModel.findById).toHaveBeenCalledWith('c1');
      expect(productoModel.findByIdAndUpdate).toHaveBeenCalled();
    });

    it('rejects an update that changes the classification but keeps incompatible properties', async () => {
      productoModel.findById.mockReturnValue(
        lean({ classification: 'c1', properties: { calibre: '12' } })
      );
      withClassification({ color: 'text' });

      await expect(
        service.update('1', { classification: 'c2' })
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(productoModel.findByIdAndUpdate).not.toHaveBeenCalled();
    });

    it('skips the check when the update touches neither classification nor properties', async () => {
      productoModel.findByIdAndUpdate.mockResolvedValue({ _id: '1' });

      await service.update('1', { name: 'x' });

      expect(classificationModel.findById).not.toHaveBeenCalled();
    });
  });

  describe('current cost', () => {
    it("defaults the suppliers to the cost's supplier", async () => {
      classificationModel.findById.mockReturnValue(lean({ properties: {} }));
      productoModel.create.mockResolvedValue({ _id: '1' });
      const dto = {
        name: 'x',
        classification: 'c1',
        currentCost: 'k1'
      } as any;

      await service.registerProduct(dto);

      expect(productoModel.create).toHaveBeenCalledWith({
        ...dto,
        suppliers: ['s1'],
        costHistory: ['k1']
      });
    });

    it('adds a new current cost to the cost history on update', async () => {
      productoModel.findById.mockReturnValue(
        lean({ currentCost: 'k0', suppliers: ['s1'] })
      );
      productoModel.findByIdAndUpdate.mockResolvedValue({ _id: '1' });

      await service.update('1', { currentCost: 'k1' });

      expect(productoModel.findByIdAndUpdate).toHaveBeenCalledWith(
        '1',
        { currentCost: 'k1', $addToSet: { costHistory: 'k1' } },
        { new: true, runValidators: true }
      );
    });

    it('registers a product without cost, keeping its suppliers as given', async () => {
      classificationModel.findById.mockReturnValue(lean({ properties: {} }));
      productoModel.create.mockResolvedValue({ _id: '1' });
      const dto = { name: 'x', classification: 'c1', suppliers: ['s1'] } as any;

      await service.registerProduct(dto);

      expect(costModel.findById).not.toHaveBeenCalled();
      expect(productoModel.create).toHaveBeenCalledWith(dto);
    });

    it('updates the suppliers of a product that has no cost yet', async () => {
      productoModel.findById.mockReturnValue(lean({ suppliers: [] }));
      suppliersModel.countDocuments.mockResolvedValue(1);
      productoModel.findByIdAndUpdate.mockResolvedValue({ _id: '1' });

      await service.update('1', { suppliers: ['s1'] });

      expect(costModel.findById).not.toHaveBeenCalled();
      expect(productoModel.findByIdAndUpdate).toHaveBeenCalled();
    });

    it('rejects a cost that does not exist', async () => {
      classificationModel.findById.mockReturnValue(lean({ properties: {} }));
      costModel.findById.mockReturnValue(lean(null));

      await expect(
        service.registerProduct({
          classification: 'c1',
          currentCost: 'k1'
        } as any)
      ).rejects.toThrow('Cost does not exist');
      expect(productoModel.create).not.toHaveBeenCalled();
    });

    it("rejects a cost whose supplier is not in the product's suppliers", async () => {
      classificationModel.findById.mockReturnValue(lean({ properties: {} }));

      await expect(
        service.registerProduct({
          classification: 'c1',
          currentCost: 'k1',
          suppliers: ['other']
        } as any)
      ).rejects.toThrow(/supplier of the current cost/);
      expect(productoModel.create).not.toHaveBeenCalled();
    });

    it('validates an update of the cost against the stored suppliers', async () => {
      productoModel.findById.mockReturnValue(
        lean({ currentCost: 'k0', suppliers: ['other'] })
      );

      await expect(
        service.update('1', { currentCost: 'k1' })
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(productoModel.findByIdAndUpdate).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const A = '507f1f77bcf86cd799439011';
    const B = '507f1f77bcf86cd799439012';

    beforeEach(() => {
      costModel.findById.mockReturnValue(lean({ _id: 'k1', supplier: A }));
      productoModel.findById.mockReturnValue(lean({ currentCost: 'k1' }));
    });

    it('replaces the suppliers of an existing product', async () => {
      suppliersModel.countDocuments.mockResolvedValue(2);
      const updated = { _id: '1', suppliers: [A, B] };
      productoModel.findByIdAndUpdate.mockResolvedValue(updated);

      const result = await service.update('1', { suppliers: [A, B] });

      expect(suppliersModel.countDocuments).toHaveBeenCalledWith({
        _id: { $in: [A, B] }
      });
      expect(productoModel.findByIdAndUpdate).toHaveBeenCalledWith(
        '1',
        { suppliers: [A, B] },
        { new: true, runValidators: true }
      );
      expect(result).toBe(updated);
    });

    it('rejects with 400 when a supplier does not exist', async () => {
      productoModel.findById.mockReturnValue(lean({ currentCost: 'k1' }));
      suppliersModel.countDocuments.mockResolvedValue(1);

      await expect(
        service.update('1', { suppliers: [A, B] })
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(productoModel.findByIdAndUpdate).not.toHaveBeenCalled();
    });

    it("rejects removing the current cost's supplier from the product", async () => {
      await expect(
        service.update('1', { suppliers: [] })
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(productoModel.findByIdAndUpdate).not.toHaveBeenCalled();
    });

    it('throws 404 when the product does not exist', async () => {
      productoModel.findByIdAndUpdate.mockResolvedValue(null);

      await expect(service.update('1', { name: 'x' })).rejects.toBeInstanceOf(
        NotFoundException
      );
    });
  });
});
