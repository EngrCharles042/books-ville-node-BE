import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Length } from 'class-validator';

export class EditBookDto {
  @IsOptional()
  @IsString()
  @Length(1, 100)
  author?: string;

  @IsOptional()
  @IsString()
  @Length(1, 100)
  bookTitle?: string;

  @IsOptional()
  @IsString()
  genre?: string;

  @IsOptional()
  @IsString()
  @Length(3, 2500)
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  price?: number;
}
