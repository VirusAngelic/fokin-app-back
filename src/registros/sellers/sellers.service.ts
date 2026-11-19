import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  Seller,
  SellerDocument
} from '@/registros/sellers/schema/seller.schema';
import { Model } from 'mongoose';
import { AddSellerDto } from '@/registros/sellers/dto/add-seller.dto';
import { UpdateSellerDto } from '@/registros/sellers/dto/update-seller.dto';

@Injectable()
export class SellersService {
  constructor(
    @InjectModel(Seller.name)
    private readonly sellerModel: Model<SellerDocument>
  ) {}

  async createSeller(addSellerDto: AddSellerDto) {
    const createdSeller = await this.sellerModel.create(addSellerDto);
    return createdSeller;
  }

  async getAllSellers() {
    const sellers = await this.sellerModel.find();
    return sellers;
  }

  async updateSeller(id: string, updateSellerDto: UpdateSellerDto) {
    const updatedSeller = await this.sellerModel
      .findByIdAndUpdate(id, updateSellerDto, { new: true })
      .exec();
    return updatedSeller;
  }

  async deleteSeller(id: string) {
    const deletedSeller = await this.sellerModel.findByIdAndDelete(id);
    if (deletedSeller === null) {
      throw new Error(`Seller with id ${id} not found`);
    }
    return deletedSeller;
  }
}
