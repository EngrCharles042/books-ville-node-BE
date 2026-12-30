import { IsOptional, IsString } from 'class-validator';

export class GenreFilterDto {
  @IsOptional() @IsString() genre?: string;
  @IsOptional() @IsString() genre2?: string;
  @IsOptional() @IsString() genre3?: string;
  @IsOptional() @IsString() genre4?: string;
  @IsOptional() @IsString() genre5?: string;
  @IsOptional() @IsString() genre6?: string;
  @IsOptional() @IsString() genre7?: string;
}
