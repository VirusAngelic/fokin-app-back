import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const PIN_PATTERN = /^\d{4,8}$/;
const PIN_MESSAGE = 'PIN must be 4 to 8 digits';

const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class SignUpDto {
  @Transform(normalizeEmail)
  @IsEmail()
  @MaxLength(254)
  readonly sellerEmail: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  readonly fullName: string;

  @IsString()
  @MinLength(8)
  @MaxLength(32)
  @IsNotEmpty()
  readonly password: string;

  @Transform(trim)
  @IsString()
  @MinLength(3)
  @MaxLength(32)
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message: 'userName may only contain letters, numbers, ".", "_" and "-"'
  })
  readonly userName: string;

  @Transform(trim)
  @IsString()
  @Matches(PIN_PATTERN, { message: PIN_MESSAGE })
  readonly PIN: string;
}

export class SignInDto {
  @IsString()
  @MinLength(8)
  @MaxLength(32)
  @IsNotEmpty()
  readonly password: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  readonly userName: string;
}

export class SignInPinDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  readonly userName: string;

  @Transform(trim)
  @IsString()
  @Matches(PIN_PATTERN, { message: PIN_MESSAGE })
  readonly PIN: string;
}
