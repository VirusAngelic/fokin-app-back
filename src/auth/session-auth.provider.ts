import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord
} from '@nestjs/authentication';
import { User } from '@/users/users.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class SessionAuthProvider extends SessionCookieProvider<User> {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    registry: AuthenticationRegistry
  ) {
    super();
    registry.registerProvider(this);
  }

  validate(session: SessionRecord) {
    return this.userModel.findById(session.userId);
  }
}
