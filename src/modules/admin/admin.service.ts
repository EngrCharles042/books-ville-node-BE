import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ApiResponse } from '../../common/dto/api-response.dto';
import { PageQueryDto, buildPage, PageResult } from '../../common/dto/page-query.dto';
import { BooksService, BookResponse } from '../books/books.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService, private readonly booksService: BooksService) {}

  async getAllBooks(q: PageQueryDto): Promise<ApiResponse<PageResult<BookResponse>>> {
    const pageNo = q.pageNo ?? 0;
    const pageSize = q.pageSize ?? 5;
    const sortBy = this.safeSortField(q.sortBy ?? 'dateCreated');
    const dir = (q.sortDir ?? 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';
    const orderBy = { [sortBy]: dir } as Prisma.BookOrderByWithRelationInput;

    const [books, total] = await Promise.all([
      this.prisma.book.findMany({ skip: pageNo * pageSize, take: pageSize, orderBy }),
      this.prisma.book.count(),
    ]);
    return new ApiResponse('Success', buildPage(books.map(BooksService.toResponseStatic), pageNo, pageSize, total));
  }

  async searchBooks(query: string): Promise<ApiResponse<BookResponse[]>> {
    const q = (query ?? '').trim();
    const books = await this.prisma.book.findMany({
      where: {
        OR: [
          { bookTitle: { contains: q, mode: 'insensitive' } },
          { author: { contains: q, mode: 'insensitive' } },
          { genre: { contains: q, mode: 'insensitive' } },
        ],
      },
      orderBy: { dateCreated: 'desc' },
    });
    return new ApiResponse('search complete', books.map(BooksService.toResponseStatic));
  }

  async hideBook(bookId: number): Promise<ApiResponse<string>> {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) throw new NotFoundException(`Book with id ${bookId} does not exist`);
    await this.prisma.book.update({ where: { id: bookId }, data: { hidden: true } });
    return new ApiResponse(`Book with id ${bookId} is now hidden`);
  }

  private safeSortField(field: string): 'id' | 'dateCreated' | 'dateModified' | 'bookTitle' | 'author' | 'genre' | 'price' | 'rating' {
    const allowed = ['id', 'dateCreated', 'dateModified', 'bookTitle', 'author', 'genre', 'price', 'rating'];
    return (allowed.includes(field) ? field : 'dateCreated') as 'dateCreated';
  }
}
