import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from './users.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly usersModel: Model<User>
  ) {}

  async create(user: User) {
    return this.usersModel.create(user);
  }

  async findAll() {
    return this.usersModel.find();
  }

  async findOne(id: string) {
    return this.usersModel.findById(id);
  }

  async update(id: string, user: User) {
    return this.usersModel.findByIdAndUpdate(id, user);
  }

  async remove(id: string) {
    return this.usersModel.findByIdAndDelete(id);
  }
}
