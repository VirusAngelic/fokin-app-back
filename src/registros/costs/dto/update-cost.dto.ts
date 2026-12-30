import { IsBoolean } from 'class-validator';

// A Cost is a historical record: `active` is the only field that can change.
export class UpdateCostDto {
  @IsBoolean()
  active: boolean;
}
