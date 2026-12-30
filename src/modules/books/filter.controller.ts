import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BooksService } from './books.service';
import { RatingPageQueryDto } from '../../common/dto/page-query.dto';

@ApiTags('filter')
@Controller('filter')
export class FilterController {
  constructor(private readonly books: BooksService) {}

  @Get('books/rating')
  byRating(@Query() q: RatingPageQueryDto) {
    return this.books.filterByRating(q.rating, q);
  }
}
