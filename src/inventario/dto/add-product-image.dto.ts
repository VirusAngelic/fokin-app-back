import {
  IsBase64,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength
} from 'class-validator';
import {
  IMAGE_MIME_TYPES,
  MAX_IMAGE_BASE64_LENGTH,
  MAX_THUMBNAIL_BASE64_LENGTH
} from '../product-images.const';

export class AddProductImageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsIn(IMAGE_MIME_TYPES)
  mimeType: string;

  // The image bytes, base64 encoded (no `data:` prefix).
  @IsBase64()
  @MaxLength(MAX_IMAGE_BASE64_LENGTH)
  data: string;

  // Small JPEG (base64, no `data:` prefix) the product list shows. Made by the
  // client: the back has no image processing.
  @IsOptional()
  @IsBase64()
  @MaxLength(MAX_THUMBNAIL_BASE64_LENGTH)
  thumbnail?: string;
}
