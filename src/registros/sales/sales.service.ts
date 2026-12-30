import {
  BadRequestException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Sale, SaleDocument } from '@/registros/sales/schema/sales.schema';
import { Cost, CostDocument } from '@/registros/costs/schema/costs.schema';
import {
  Customer,
  CustomerDocument
} from '@/registros/customer/schema/customers.schema';
import {
  PaymentMethod,
  PaymentMethodDocument
} from '@/registros/payment-method/schema/payment-method.schema';
import { Product, ProductDocument } from '@/inventario/schema/product.schema';
import { AddSaleDto, UpdateSaleDto } from '@/registros/sales/dto';

// Money is rounded to 2 decimals to avoid float artifacts (0.1 + 0.2).
const roundMoney = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

@Injectable()
export class SalesService {
  constructor(
    @InjectModel(Sale.name) private readonly saleModel: Model<SaleDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(PaymentMethod.name)
    private readonly paymentMethodModel: Model<PaymentMethodDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    @InjectModel(Cost.name) private readonly costModel: Model<CostDocument>
  ) {}

  async createSale(addSaleDto: AddSaleDto) {
    await this.assertReferencesExist(addSaleDto);

    const items = addSaleDto.items.map((item) => ({
      ...item,
      totalPrice: roundMoney(item.unitPrice * item.quantity)
    }));
    const subtotal = roundMoney(
      items.reduce((sum, item) => sum + item.totalPrice, 0)
    );
    const discount = roundMoney(addSaleDto.discount ?? 0);
    const shippingCost = roundMoney(addSaleDto.shippingCost ?? 0);
    if (discount > subtotal) {
      throw new BadRequestException(
        'discount cannot be greater than the sale subtotal'
      );
    }

    return await this.saleModel.create({
      ...addSaleDto,
      items,
      saleDate: addSaleDto.saleDate ?? new Date(),
      subtotal,
      discount,
      shippingCost,
      amount: roundMoney(subtotal - discount + shippingCost)
    });
  }

  async getAllSales() {
    return await this.saleModel
      .find()
      .populate('customer')
      .populate('paymentMethod');
  }

  async getSaleById(id: string) {
    const sale = await this.saleModel
      .findById(id)
      .populate('customer')
      .populate('paymentMethod')
      .exec();
    if (sale === null) {
      throw new NotFoundException(`Sale with id ${id} not found`);
    }
    return sale;
  }

  async updateSale(id: string, updateSaleDto: UpdateSaleDto) {
    const updatedSale = await this.saleModel
      .findByIdAndUpdate(id, updateSaleDto, { new: true })
      .exec();
    if (updatedSale === null) {
      throw new NotFoundException(`Sale with id ${id} not found`);
    }
    return updatedSale;
  }

  async deleteSale(id: string) {
    const deletedSale = await this.saleModel.findByIdAndDelete(id).exec();
    if (deletedSale === null) {
      throw new NotFoundException(`Sale with id ${id} not found`);
    }
    return deletedSale;
  }

  private async assertReferencesExist(addSaleDto: AddSaleDto) {
    if (!(await this.customerModel.exists({ _id: addSaleDto.customer }))) {
      throw new BadRequestException(
        `Customer with id ${addSaleDto.customer} not found`
      );
    }
    if (
      !(await this.paymentMethodModel.exists({ _id: addSaleDto.paymentMethod }))
    ) {
      throw new BadRequestException(
        `Payment method with id ${addSaleDto.paymentMethod} not found`
      );
    }

    const productIds = [...new Set(addSaleDto.items.map((i) => i.product))];
    const products = await this.productModel
      .find({ _id: { $in: productIds } })
      .select('currentCost')
      .lean();
    if (products.length !== productIds.length) {
      throw new BadRequestException('One or more products were not found');
    }

    const costIds = [...new Set(addSaleDto.items.map((i) => i.cost))];
    const costCount = await this.costModel.countDocuments({
      _id: { $in: costIds }
    });
    if (costCount !== costIds.length) {
      throw new BadRequestException('One or more costs were not found');
    }
    // The item is sold against the product's current cost.
    const currentCostByProduct = new Map(
      products.map((p) => [String(p._id), String(p.currentCost ?? '')])
    );
    for (const item of addSaleDto.items) {
      if (currentCostByProduct.get(item.product) !== item.cost) {
        throw new BadRequestException(
          `Cost ${item.cost} is not the current cost of product ${item.product}`
        );
      }
    }
  }
}
