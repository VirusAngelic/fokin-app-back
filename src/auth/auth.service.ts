import { User } from '@/users/users.schema';
import { PasswordHasher, SignInService } from '@nestjs/authentication';
import {
  ConflictException,
  Injectable,
  UnauthorizedException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { timingSafeEqual } from 'node:crypto';
import { SignInDto, SignInPinDto, SignUpDto } from './dto/sign.dto';

const MONGO_DUPLICATE_KEY = 11000;
const HASH_PREFIX = '$scrypt$';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly passwordHasher: PasswordHasher,
    private readonly signInService: SignInService
  ) {}

  async register(user: SignUpDto) {
    const { userName, password, PIN, sellerEmail, fullName } = user;

    const userInstance = new User();
    userInstance.userName = userName;
    userInstance.password = await this.passwordHasher.hash(password);
    userInstance.PIN = await this.passwordHasher.hash(PIN);
    userInstance.sellerEmail = sellerEmail;
    userInstance.fullName = fullName;
    userInstance.isActive = true;

    const resultByUserName = await this.userModel.findOne({ userName });
    const resultByEmail = await this.userModel.findOne({
      sellerEmail: sellerEmail
    });
    if (resultByUserName || resultByEmail) {
      throw new ConflictException('User already exists');
    }
    let result;
    try {
      result = await this.userModel.create(userInstance);
    } catch (error) {
      // The unique indexes close the race the findOne checks above leave open
      if ((error as { code?: number }).code === MONGO_DUPLICATE_KEY) {
        throw new ConflictException('User already exists');
      }
      throw error;
    }

    return result ? result._id.toString() : null;
  }

  async login(user: SignInDto) {
    const { userName, password } = user;
    const userFetched = await this.userModel
      .findOne({ userName })
      .select('+password');
    const isPasswordValid = await this.passwordHasher.verify(
      password,
      userFetched?.password
    );
    if (!userFetched || !isPasswordValid) {
      throw new UnauthorizedException('Forbidden session');
    }

    await this.signInService.signIn(userFetched._id.toString());
    return {
      id: userFetched._id,
      userName: userFetched.userName,
      fullName: userFetched.fullName,
      role: userFetched.role
    };
  }

  async loginWithPin({ userName, PIN }: SignInPinDto) {
    const userFetched = await this.userModel
      .findOne({ userName })
      .select('+PIN');
    const isPinValid = await this.verifyPin(PIN, userFetched);
    if (!userFetched || !isPinValid) {
      throw new UnauthorizedException('Forbidden session');
    }

    await this.signInService.signIn(userFetched._id.toString());
    return {
      id: userFetched._id,
      userName: userFetched.userName,
      fullName: userFetched.fullName,
      role: userFetched.role
    };
  }

  private async verifyPin(pin: string, user: User & { _id?: unknown }) {
    const stored = user?.PIN;
    if (stored && !stored.startsWith(HASH_PREFIX)) {
      // Legacy plaintext PIN (saved before PINs were hashed): compare in
      // constant time and upgrade it to a hash on the first successful login.
      const given = Buffer.from(pin);
      const expected = Buffer.from(stored);
      const matches =
        given.length === expected.length && timingSafeEqual(given, expected);
      if (matches) {
        await this.userModel.updateOne(
          { _id: user._id },
          { $set: { PIN: await this.passwordHasher.hash(pin) } }
        );
      }
      return matches;
    }
    return this.passwordHasher.verify(pin, stored);
  }

  logout() {
    return this.signInService.signOut();
  }

  whoami(user: User & { _id: unknown }) {
    return {
      id: user._id,
      userName: user.userName,
      fullName: user.fullName,
      role: user.role
    };
  }
}
