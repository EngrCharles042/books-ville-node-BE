import { IsOptional, IsString, Length } from 'class-validator';

export class UpdateAccountDto {
  @IsString()
  @Length(2, 50, { message: 'firstName must be 2-50 characters' })
  firstName!: string;

  @IsOptional()
  @IsString()
  @Length(0, 50, { message: 'lastName too long' })
  lastName?: string;

  @IsString()
  @Length(6, 15, { message: 'phoneNumber must be 6-15 characters' })
  phoneNumber!: string;
}
