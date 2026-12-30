import { Module } from '@nestjs/common';
import { BooksController } from './books.controller';
import { FilterController } from './filter.controller';
import { BooksService } from './books.service';

@Module({
  controllers: [BooksController, FilterController],
  providers: [BooksService],
  exports: [BooksService],
})
export class BooksModule {}
