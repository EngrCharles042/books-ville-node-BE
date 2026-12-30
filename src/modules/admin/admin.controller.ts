import { Controller, Get, Param, ParseIntPipe, Patch, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PageQueryDto } from '../../common/dto/page-query.dto';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('books')
  getAllBooks(@Query() q: PageQueryDto) {
    return this.admin.getAllBooks(q);
  }

  @Get('search/title-or-author-or-price-or-genre')
  bookSearchWithKeyword(@Query('query') query: string) {
    return this.admin.searchBooks(query);
  }

  @Patch('hide/:bookId')
  hideBook(@Param('bookId', ParseIntPipe) bookId: number) {
    return this.admin.hideBook(bookId);
  }
}
