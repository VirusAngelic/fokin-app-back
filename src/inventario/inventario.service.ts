import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { ProductDto } from './dto/product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import {
  Suppliers,
  SuppliersDocument
} from '@/registros/suppliers/schema/suppliers.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Product, ProductDocument } from '@/inventario/schema/product.schema';
import {
  Classification,
  ClassificationDocument
} from '@/registros/classifications/schema/classification.schema';
import { Cost, CostDocument } from '@/registros/costs/schema/costs.schema';
import { Sale, SaleDocument } from '@/registros/sales/schema/sales.schema';
import { Model, Types } from 'mongoose';
import { AddProductImageDto } from './dto/add-product-image.dto';
import {
  MAX_IMAGES_PER_PRODUCT,
  MAX_IMAGE_BYTES
} from './product-images.const';
import { GenerateProductQrCode } from './generators/codes-generator';

@Injectable()
export class InventarioService {
  constructor(
    @InjectModel(Product.name) private productoModel: Model<ProductDocument>,
    @InjectModel(Suppliers.name)
    private suppliersModel: Model<SuppliersDocument>,
    @InjectModel(Classification.name)
    private classificationModel: Model<ClassificationDocument>,
    @InjectModel(Cost.name) private costModel: Model<CostDocument>,
    @InjectModel(Sale.name) private saleModel: Model<SaleDocument>
  ) {}

  /**
   * A product must give a value for each property its classification
   * declares, and only for those.
   */
  private async assertProperties(
    classificationId: string,
    properties: Record<string, unknown> = {}
  ) {
    const classification = await this.classificationModel
      .findById(classificationId)
      .lean();
    if (!classification) {
      throw new BadRequestException('Classification does not exist');
    }
    const required = Object.keys(classification.properties ?? {});
    const missing = required.filter((key) => {
      const value = properties[key];
      return (
        value === undefined ||
        value === null ||
        (typeof value === 'string' && value.trim() === '')
      );
    });
    const unknown = Object.keys(properties).filter(
      (key) => !required.includes(key)
    );
    if (missing.length > 0) {
      throw new BadRequestException(
        `Missing values for properties: ${missing.join(', ')}`
      );
    }
    if (unknown.length > 0) {
      throw new BadRequestException(
        `Properties not defined by the classification: ${unknown.join(', ')}`
      );
    }
  }

  /**
   * The product's current cost must exist and its supplier must be one of the
   * product's suppliers.
   */
  private async assertCostSupplier(costId: string, suppliers: unknown[]) {
    const cost = await this.costModel.findById(costId).lean();
    if (!cost) {
      throw new BadRequestException('Cost does not exist');
    }
    if (!suppliers.some((s) => String(s) === String(cost.supplier))) {
      throw new BadRequestException(
        'The supplier of the current cost must be one of the product suppliers'
      );
    }
  }

  async registerProduct(registerProduct: ProductDto) {
    await this.assertProperties(
      registerProduct.classification,
      registerProduct.properties
    );
    // Costs are normally registered apart, once the product has suppliers.
    if (!registerProduct.currentCost) {
      return await this.withQrCode(
        await this.productoModel.create(registerProduct)
      );
    }
    // Pointing to an existing cost: without explicit suppliers, the product
    // starts with that cost's supplier.
    const cost = await this.costModel
      .findById(registerProduct.currentCost)
      .lean();
    if (!cost) {
      throw new BadRequestException('Cost does not exist');
    }
    const suppliers = registerProduct.suppliers?.length
      ? registerProduct.suppliers
      : [String(cost.supplier)];
    await this.assertCostSupplier(registerProduct.currentCost, suppliers);
    const register = await this.productoModel.create({
      ...registerProduct,
      suppliers,
      costHistory: [registerProduct.currentCost]
    });
    return await this.withQrCode(register);
  }

  /**
   * Generates and stores the product's QR right after its registration. A QR
   * failure must not lose the product: it is returned without QR and the QR
   * can still be generated later (POST /inventory/:id/generateQrCode).
   */
  private async withQrCode<T extends { _id?: unknown; UUID?: string }>(
    created: T
  ): Promise<T> {
    try {
      const withQr = await this.storeQrCode(String(created._id), created.UUID);
      return (withQr as unknown as T) ?? created;
    } catch {
      return created;
    }
  }

  findAll() {
    // Images are fetched apart (GET /inventory/:id/images): they are heavy.
    return this.productoModel.find().select('-images');
  }

  findOne(id: string) {
    const product = this.productoModel.findById(id);
    return product;
  }

  async update(id: string, dto: UpdateProductDto) {
    if (dto.classification || dto.properties) {
      // The rule applies to the final state, so the missing half comes from
      // the stored product.
      const current = await this.productoModel.findById(id).lean();
      if (!current) {
        throw new NotFoundException('Product not found');
      }
      await this.assertProperties(
        dto.classification ?? String(current.classification),
        dto.properties ?? (current.properties as Record<string, unknown>)
      );
    }
    if (dto.currentCost || dto.suppliers) {
      const current = await this.productoModel.findById(id).lean();
      if (!current) {
        throw new NotFoundException('Product not found');
      }
      const costId =
        dto.currentCost ??
        (current.currentCost ? String(current.currentCost) : undefined);
      // A product without cost has no supplier constraint yet.
      if (costId) {
        await this.assertCostSupplier(
          costId,
          dto.suppliers ?? current.suppliers
        );
      }
    }
    if (dto.suppliers?.length) {
      const found = await this.suppliersModel.countDocuments({
        _id: { $in: dto.suppliers }
      });
      if (found !== dto.suppliers.length) {
        throw new BadRequestException('Some suppliers do not exist');
      }
    }
    // A new current cost also joins the product's cost history.
    const changes = dto.currentCost
      ? { ...dto, $addToSet: { costHistory: dto.currentCost } }
      : dto;
    const product = await this.productoModel.findByIdAndUpdate(id, changes, {
      new: true,
      runValidators: true
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  // A product with costs or sales is part of the records: it is not deleted.
  async remove(id: string) {
    const product = await this.productoModel
      .findById(id)
      .select('currentCost costHistory')
      .lean();
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    if (product.currentCost || product.costHistory?.length) {
      throw new ConflictException('The product has costs: delete them first');
    }
    if (await this.saleModel.exists({ 'items.product': id })) {
      throw new ConflictException(
        'The product has sales and cannot be deleted'
      );
    }
    await this.productoModel.deleteOne({ _id: id });
    return { _id: id };
  }

  private assertObjectId(id: string, label = 'id') {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(`Invalid ${label}`);
    }
  }

  async listImages(id: string) {
    this.assertObjectId(id);
    const product = await this.productoModel.findById(id).select('images');
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return (product.images ?? []).map((image) => ({
      _id: String((image as { _id?: unknown })._id),
      name: image.name,
      mimeType: image.mimeType,
      data: Buffer.from(image.data).toString('base64')
    }));
  }

  async addImage(id: string, dto: AddProductImageDto) {
    this.assertObjectId(id);
    const bytes = Buffer.from(dto.data, 'base64');
    if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) {
      throw new BadRequestException(
        `The image must weigh between 1 byte and ${MAX_IMAGE_BYTES / 1024} KB`
      );
    }
    const product = await this.productoModel
      .findById(id)
      .select('images._id')
      .lean();
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    if ((product.images?.length ?? 0) >= MAX_IMAGES_PER_PRODUCT) {
      throw new ConflictException(
        `A product can have at most ${MAX_IMAGES_PER_PRODUCT} images`
      );
    }
    const _id = new Types.ObjectId();
    const isFirst = (product.images?.length ?? 0) === 0;
    await this.productoModel.updateOne(
      { _id: id },
      {
        $push: {
          images: {
            _id,
            name: dto.name,
            mimeType: dto.mimeType,
            data: bytes,
            thumbnail: dto.thumbnail
          }
        },
        ...(isFirst && dto.thumbnail && { $set: { thumbnail: dto.thumbnail } })
      }
    );
    return { _id: String(_id), name: dto.name, mimeType: dto.mimeType };
  }

  async removeImage(id: string, imageId: string) {
    this.assertObjectId(id);
    this.assertObjectId(imageId, 'image id');
    const result = await this.productoModel.updateOne(
      { _id: id },
      { $pull: { images: { _id: imageId } } }
    );
    if (result.matchedCount === 0) {
      throw new NotFoundException('Product not found');
    }
    if (result.modifiedCount === 0) {
      throw new NotFoundException('Image not found');
    }
    await this.syncThumbnail(id);
    return { _id: imageId };
  }

  // The product's thumbnail is the one of its first image (if it has one).
  private async syncThumbnail(id: string) {
    const product = await this.productoModel
      .findById(id)
      .select('images.thumbnail')
      .lean();
    const thumbnail = product?.images?.[0]?.thumbnail;
    await this.productoModel.updateOne(
      { _id: id },
      thumbnail ? { $set: { thumbnail } } : { $unset: { thumbnail: '' } }
    );
  }

  /** (Re)generates the QR of an existing product from its UUID. */
  async generateQrCode(id: string) {
    const product = await this.productoModel.findById(id).select('UUID').lean();
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    if (!product.UUID) {
      throw new BadRequestException('The product has no UUID');
    }
    return this.storeQrCode(id, product.UUID);
  }

  private async storeQrCode(id: string, uuid: string | undefined) {
    if (!uuid) {
      throw new BadRequestException('The product has no UUID');
    }
    return this.productoModel.findByIdAndUpdate(
      id,
      { qrcode: await GenerateProductQrCode({ uuid }) },
      { new: true, runValidators: true }
    );
  }
}
