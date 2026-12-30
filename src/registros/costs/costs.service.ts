import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Cost, CostDocument } from '@/registros/costs/schema/costs.schema';
import {
  AddCostDto,
  FindCostsQueryDto,
  UpdateCostDto
} from '@/registros/costs/dto';
import { Sale, SaleDocument } from '@/registros/sales/schema/sales.schema';
import { Product, ProductDocument } from '@/inventario/schema/product.schema';
import {
  Suppliers,
  SuppliersDocument
} from '@/registros/suppliers/schema/suppliers.schema';

@Injectable()
export class CostsService {
  constructor(
    @InjectModel(Cost.name)
    private readonly costModel: Model<CostDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    @InjectModel(Suppliers.name)
    private readonly supplierModel: Model<SuppliersDocument>,
    @InjectModel(Sale.name)
    private readonly saleModel: Model<SaleDocument>
  ) {}

  // A cost is the price a supplier charges. A product points to its current
  // cost through `Product.currentCost`; when `product` is given, the new cost
  // becomes that product's current one and the previous cost is retired (it
  // stays as history). The supplier must belong to the product's `suppliers`.
  // Without `product`, the cost is just created (e.g. to register a new
  // product, which needs its `currentCost` up front).
  async createCost(addCostDto: AddCostDto) {
    const { product: productId, ...costData } = addCostDto;
    if (!(await this.supplierModel.exists({ _id: costData.supplier }))) {
      throw new BadRequestException(
        `Supplier with id ${costData.supplier} not found`
      );
    }
    if (!productId) {
      return await this.costModel.create(costData);
    }

    const product = await this.productModel.findById(productId).exec();
    if (product === null) {
      throw new BadRequestException(`Product with id ${productId} not found`);
    }
    if (!product.suppliers.some((s) => String(s) === costData.supplier)) {
      throw new BadRequestException(
        `Supplier ${costData.supplier} is not a supplier of product ${productId}`
      );
    }

    const cost = await this.costModel.create(costData);
    const previousCost = product.currentCost;
    try {
      await this.productModel.updateOne(
        { _id: productId },
        { currentCost: cost._id, $push: { costHistory: cost._id } }
      );
    } catch (error) {
      await this.costModel.deleteOne({ _id: cost._id });
      throw error;
    }
    if (previousCost) {
      await this.costModel.updateOne({ _id: previousCost }, { active: false });
    }
    return cost;
  }

  async getAllCosts(filters: FindCostsQueryDto = {}) {
    const query: Record<string, unknown> = {};
    if (filters.product) {
      const product = await this.productModel
        .findById(filters.product)
        .select('costHistory')
        .lean();
      query._id = { $in: product?.costHistory ?? [] };
    }
    if (filters.supplier) query.supplier = filters.supplier;
    if (filters.active !== undefined) query.active = filters.active;
    return await this.costModel
      .find(query)
      .sort({ purchase_date: -1 })
      .populate('supplier', 'name');
  }

  async getCostById(id: string) {
    const cost = await this.costModel.findById(id).exec();
    if (cost === null) {
      throw new NotFoundException(`Cost with id ${id} not found`);
    }
    return cost;
  }

  // A cost's `active` flag is the only mutable field. Which cost is the
  // current one of a product is decided by `Product.currentCost`.
  async updateCost(id: string, updateCostDto: UpdateCostDto) {
    const updatedCost = await this.costModel
      .findByIdAndUpdate(id, { active: updateCostDto.active }, { new: true })
      .exec();
    if (updatedCost === null) {
      throw new NotFoundException(`Cost with id ${id} not found`);
    }
    return updatedCost;
  }

  // A cost used by a sale is part of its record and cannot be deleted. The
  // product loses it from its history; if it was the current one, the latest
  // remaining cost takes its place (or the product is left without cost).
  async deleteCost(id: string) {
    const cost = await this.costModel.findById(id).select('_id').lean();
    if (cost === null) {
      throw new NotFoundException(`Cost with id ${id} not found`);
    }
    if (await this.saleModel.exists({ 'items.cost': id })) {
      throw new ConflictException(
        'The cost is used by sales and cannot be deleted'
      );
    }
    const product = await this.productModel
      .findOne({ costHistory: id })
      .select('currentCost costHistory')
      .lean();
    if (product) {
      const remaining = product.costHistory.filter((c) => String(c) !== id);
      const update: Record<string, unknown> = { $pull: { costHistory: id } };
      let promoted: unknown = null;
      if (String(product.currentCost) === id) {
        const latest = remaining.length
          ? await this.costModel
              .findOne({ _id: { $in: remaining } })
              .sort({ purchase_date: -1 })
              .select('_id')
              .lean()
          : null;
        if (latest) {
          promoted = latest._id;
          update.currentCost = latest._id;
        } else {
          update.$unset = { currentCost: '' };
        }
      }
      await this.productModel.updateOne({ _id: product._id }, update);
      if (promoted) {
        await this.costModel.updateOne({ _id: promoted }, { active: true });
      }
    }
    await this.costModel.deleteOne({ _id: id });
    return { _id: id };
  }
}
