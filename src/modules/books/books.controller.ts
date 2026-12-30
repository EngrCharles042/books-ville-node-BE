import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BooksService } from './books.service';
import { EditBookDto } from './dto/edit-book.dto';
import { GenreFilterDto } from './dto/genre-filter.dto';
import { AddBookDto } from './dto/add-book.dto';
import { PageQueryDto, SearchPageQueryDto } from '../../common/dto/page-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';

@ApiTags('book')
@Controller('book')
export class BooksController {
  constructor(private readonly books: BooksService) {}

  @Get()
  findAll() {
    return this.books.findAllList();
  }

  @Get('books')
  findPage(@Query() q: PageQueryDto) {
    return this.books.findAllPage(q);
  }

  @Get('admin-search')
  adminSearch(@Query() q: SearchPageQueryDto) {
    return this.books.adminSearch(q.search, q);
  }

  @Get('filter')
  filter(@Query() q: GenreFilterDto) {
    return this.books.genreFilter(q);
  }

  @Get('get-book/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.books.findOne(id, user.id);
  }

  @Get('saved-books')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  savedBooks(@CurrentUser() user: AuthUser, @Query() q: PageQueryDto) {
    return this.books.savedPage(user.id, q);
  }

  @Get('save/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  save(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.books.save(id, user.id);
  }

  @Delete('save/remove/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  removeSaved(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.books.removeSaved(id, user.id);
  }

  @Get('purchased')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  purchased(@CurrentUser() user: AuthUser, @Query() q: PageQueryDto) {
    return this.books.purchasedPage(user.id, q);
  }

  @Get('purchased/user')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  purchasedList(@CurrentUser() user: AuthUser) {
    return this.books.purchasedByUser(user.id);
  }

  @Put('edit/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  edit(@Param('id', ParseIntPipe) id: number, @Body() dto: EditBookDto) {
    return this.books.edit(id, dto);
  }

  @Delete('delete/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.books.delete(id);
  }

  @Patch('hide/:bookId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  toggleHide(@Param('bookId', ParseIntPipe) bookId: number) {
    return this.books.toggleHide(bookId);
  }

  @Post('add-book')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'bookCover', maxCount: 1 },
      { name: 'bookFile', maxCount: 1 },
    ]),
  )
  addBook(
    @Body() dto: AddBookDto,
    @UploadedFiles() files: { bookCover?: Express.Multer.File[]; bookFile?: Express.Multer.File[] },
  ) {
    return this.books.addBook(dto, files.bookCover?.[0] as Express.Multer.File, files.bookFile?.[0] as Express.Multer.File);
  }

  @Get('download')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Header('Content-Type', 'application/pdf')
  async download(
    @CurrentUser() user: AuthUser,
    @Query('book_id', ParseIntPipe) bookId: number,
    @Res() res: Response,
  ) {
    const data = await this.books.downloadBook(user, bookId);
    res.send(data);
  }
}
