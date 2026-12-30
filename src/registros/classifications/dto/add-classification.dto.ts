import { IsObject, IsOptional, IsString } from 'class-validator';

export class AddClassificationDto {
  @IsString()
  name: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsObject()
  properties: Record<string, string>;
}
