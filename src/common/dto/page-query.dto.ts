import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class PageQueryDto {
  @IsOptional()
  @Transform(({ value }) => Number(value ?? 0))
  @IsInt()
  @Min(0)
  pageNo?: number = 0;

  @IsOptional()
  @Transform(({ value }) => Number(value ?? 5))
  @IsInt()
  @Min(1)
  pageSize?: number = 5;

  @IsOptional()
  @IsString()
  sortBy?: string = 'dateCreated';

  @IsOptional()
  @IsIn(['asc', 'desc', 'ASC', 'DESC'])
  sortDir?: string = 'asc';
}

export class SearchPageQueryDto extends PageQueryDto {
  @IsNotEmpty({ message: 'search is required' })
  @IsString()
  search!: string;
}

export class RatingPageQueryDto extends PageQueryDto {
  @Transform(({ value }) => Number(value ?? 0))
  @IsInt()
  rating!: number;
}

export interface PageResult<T> {
  content: T[];
  pageNo: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export function buildPage<T>(content: T[], pageNo: number, pageSize: number, totalElements: number): PageResult<T> {
  const totalPages = Math.max(1, Math.ceil(totalElements / pageSize));
  return {
    content,
    pageNo,
    pageSize,
    totalElements,
    totalPages,
    last: pageNo >= totalPages - 1,
  };
}
