import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Book, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ApiResponse } from '../../common/dto/api-response.dto';
import { buildPage, PageQueryDto, PageResult } from '../../common/dto/page-query.dto';
import { EditBookDto } from './dto/edit-book.dto';
import { GenreFilterDto } from './dto/genre-filter.dto';
import { AddBookDto } from './dto/add-book.dto';
import { CloudinaryService } from '../uploads/cloudinary.service';
import { compressBookData, decompressBookData } from '../../common/utils/book-data.util';
import { AuthUser } from '../../common/decorators/current-user.decorator';

export interface BookResponse {
  id: number;
  dateCreated: Date;
  author: string | null;
  bookTitle: string | null;
  genre: string | null;
  description: string | null;
  price: string | null;
  bookCover: string | null;
  hidden: boolean;
  rating: number;
  isPurchased?: boolean;
}

@Injectable()
export class BooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinary: CloudinaryService,
  ) {}

  async addBook(dto: AddBookDto, cover: Express.Multer.File, bookFile: Express.Multer.File): Promise<ApiResponse<BookResponse>> {
    if (!cover) throw new NotFoundException('bookCover is required');
    if (!bookFile) throw new NotFoundException('bookFile is required');

    const duplicate = await this.prisma.book.findFirst({
      where: { bookTitle: dto.bookTitle, author: dto.author },
    });
    if (duplicate) throw new ForbiddenException('Book Already Exist');

    const bookCoverUrl = await this.cloudinary.uploadBuffer(cover.buffer, 'books-ville/covers');
    const compressed = compressBookData(bookFile.buffer);

    const created = await this.prisma.book.create({
      data: {
        author: dto.author,
        bookTitle: dto.bookTitle,
        genre: dto.genre,
        description: dto.description,
        price: dto.price as unknown as Prisma.Decimal,
        bookCover: bookCoverUrl,
        bookData: compressed,
        hidden: false,
      },
    });

    await this.prisma.notification.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        genre: created.genre,
        message: `New Book: ${created.bookTitle}, with genre - ${created.genre} have been added to the store`,
      },
      update: {
        genre: created.genre,
        message: `New Book: ${created.bookTitle}, with genre - ${created.genre} have been added to the store`,
      },
    });

    return new ApiResponse('success', BooksService.toResponseStatic(created));
  }

  async downloadBook(user: AuthUser, bookId: number): Promise<Buffer> {
    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.id },
      include: { subscription: true },
    });
    if (!dbUser) throw new NotFoundException('User Not Found');
    if (!dbUser.isVerified) throw new ForbiddenException('Email Not Verified');

    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) throw new NotFoundException('Book Not Found');
    if (!book.bookData) throw new NotFoundException('Book file has not been uploaded');

    const hasVoracious = dbUser.subscription?.subscription === 'VORACIOUS';
    const isFree = Number(book.price ?? 0) === 0;
    const tx = hasVoracious || isFree
      ? null
      : await this.prisma.transaction.findFirst({ where: { userId: user.id, bookId } });

    if (!hasVoracious && !isFree && !tx) {
      throw new ForbiddenException('No completed transaction found. Please make a payment to download the book.');
    }

    return decompressBookData(Buffer.from(book.bookData));
  }

  async findAllList(): Promise<ApiResponse<BookResponse[]>> {
    const books = await this.prisma.book.findMany({ orderBy: { dateCreated: 'asc' } });
    return new ApiResponse('success', books.map(this.toResponse));
  }

  async findAllPage(q: PageQueryDto): Promise<ApiResponse<PageResult<BookResponse>>> {
    return this.pagedFind({}, q, 'Success');
  }

  async findOne(id: number, userId?: number): Promise<ApiResponse<BookResponse>> {
    const book = await this.prisma.book.findUnique({ where: { id } });
    if (!book) throw new NotFoundException('Book not found');
    let isPurchased = false;
    if (userId) {
      const tx = await this.prisma.transaction.findFirst({ where: { userId, bookId: id } });
      isPurchased = !!tx;
    }
    return new ApiResponse('successful', { ...this.toResponse(book), isPurchased });
  }

  async edit(id: number, dto: EditBookDto): Promise<ApiResponse<BookResponse>> {
    const existing = await this.prisma.book.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Book with id ${id} does not exist`);
    const data: Prisma.BookUpdateInput = {};
    if (dto.author !== undefined) data.author = dto.author;
    if (dto.bookTitle !== undefined) data.bookTitle = dto.bookTitle;
    if (dto.genre !== undefined) data.genre = dto.genre;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.price !== undefined) data.price = dto.price;
    const saved = await this.prisma.book.update({ where: { id }, data });
    return new ApiResponse('edited successfully', this.toResponse(saved));
  }

  async delete(id: number): Promise<ApiResponse<string>> {
    const existing = await this.prisma.book.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Book with id ${id} does not exist`);
    await this.prisma.book.delete({ where: { id } });
    return new ApiResponse(`Book with id ${id} deleted`);
  }

  async toggleHide(bookId: number): Promise<ApiResponse<boolean>> {
    const existing = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!existing) throw new NotFoundException(`Book with id ${bookId} does not exist`);
    const saved = await this.prisma.book.update({ where: { id: bookId }, data: { hidden: !existing.hidden } });
    return new ApiResponse('success', saved.hidden);
  }

  async save(bookId: number, userId: number): Promise<ApiResponse<string | undefined>> {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) throw new NotFoundException(`Book not found with id: ${bookId}`);
    const existing = await this.prisma.savedBook.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });
    if (existing) return new ApiResponse('alreadySaved');
    await this.prisma.savedBook.create({ data: { userId, bookId } });
    return new ApiResponse('Book saved successfully', 'success');
  }

  async removeSaved(bookId: number, userId: number): Promise<ApiResponse<string>> {
    const existing = await this.prisma.savedBook.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });
    if (!existing) throw new NotFoundException('saved book not found');
    await this.prisma.savedBook.delete({ where: { id: existing.id } });
    return new ApiResponse('removed', 'Saved book successfully removed');
  }

  async savedPage(userId: number, q: PageQueryDto): Promise<ApiResponse<PageResult<BookResponse>>> {
    const { skip, take, orderBy } = this.pageArgs(q);
    const [rows, total] = await Promise.all([
      this.prisma.savedBook.findMany({
        where: { userId },
        skip,
        take,
        orderBy: this.remapOrderByToSavedBook(orderBy),
        include: { book: true },
      }),
      this.prisma.savedBook.count({ where: { userId } }),
    ]);
    const content = rows.map((r) => this.toResponse(r.book));
    return new ApiResponse('Success', buildPage(content, q.pageNo ?? 0, q.pageSize ?? 5, total));
  }

  async adminSearch(search: string, q: PageQueryDto): Promise<ApiResponse<PageResult<BookResponse>>> {
    const where: Prisma.BookWhereInput = {
      OR: [
        { author: { contains: search, mode: 'insensitive' } },
        { bookTitle: { contains: search, mode: 'insensitive' } },
        { genre: { contains: search, mode: 'insensitive' } },
      ],
    };
    return this.pagedFind(where, q, 'success');
  }

  async genreFilter(filter: GenreFilterDto): Promise<ApiResponse<BookResponse[]>> {
    const genres = [
      filter.genre, filter.genre2, filter.genre3, filter.genre4,
      filter.genre5, filter.genre6, filter.genre7,
    ].filter((g): g is string => typeof g === 'string' && g.length > 0);
    const where: Prisma.BookWhereInput = genres.length
      ? { OR: genres.map((g) => ({ genre: g })) }
      : {};
    const books = await this.prisma.book.findMany({ where });
    return new ApiResponse('success', books.map(this.toResponse));
  }

  async filterByRating(rating: number, q: PageQueryDto): Promise<ApiResponse<PageResult<BookResponse>>> {
    return this.pagedFind({ rating }, q, 'success');
  }

  async purchasedPage(userId: number, q: PageQueryDto): Promise<ApiResponse<PageResult<BookResponse>>> {
    const { skip, take, orderBy } = this.pageArgs(q);
    const [rows, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where: { userId },
        skip,
        take,
        orderBy: this.remapOrderByToTransaction(orderBy),
        include: { book: true },
      }),
      this.prisma.transaction.count({ where: { userId } }),
    ]);
    const content = rows.map((r) => this.toResponse(r.book));
    return new ApiResponse('success', buildPage(content, q.pageNo ?? 0, q.pageSize ?? 5, total));
  }

  async purchasedByUser(userId: number): Promise<ApiResponse<BookResponse[]>> {
    const rows = await this.prisma.transaction.findMany({
      where: { userId },
      include: { book: true },
    });
    return new ApiResponse('success', rows.map((r) => this.toResponse(r.book)));
  }

  private async pagedFind(where: Prisma.BookWhereInput, q: PageQueryDto, msg: string): Promise<ApiResponse<PageResult<BookResponse>>> {
    const { skip, take, orderBy } = this.pageArgs(q);
    const [books, total] = await Promise.all([
      this.prisma.book.findMany({ where, skip, take, orderBy }),
      this.prisma.book.count({ where }),
    ]);
    return new ApiResponse(msg, buildPage(books.map(this.toResponse), q.pageNo ?? 0, q.pageSize ?? 5, total));
  }

  private pageArgs(q: PageQueryDto) {
    const pageNo = q.pageNo ?? 0;
    const pageSize = q.pageSize ?? 5;
    const sortBy = this.safeSortField(q.sortBy ?? 'dateCreated');
    const dir = (q.sortDir ?? 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';
    return {
      skip: pageNo * pageSize,
      take: pageSize,
      orderBy: { [sortBy]: dir } as Prisma.BookOrderByWithRelationInput,
    };
  }

  private safeSortField(field: string): 'id' | 'dateCreated' | 'dateModified' | 'bookTitle' | 'author' | 'genre' | 'price' | 'rating' {
    const allowed = ['id', 'dateCreated', 'dateModified', 'bookTitle', 'author', 'genre', 'price', 'rating'];
    return (allowed.includes(field) ? field : 'dateCreated') as 'dateCreated';
  }

  private remapOrderByToSavedBook(orderBy: Prisma.BookOrderByWithRelationInput): Prisma.SavedBookOrderByWithRelationInput {
    const key = Object.keys(orderBy)[0] as keyof typeof orderBy;
    const dir = orderBy[key] as 'asc' | 'desc';
    if (key === 'dateCreated' || key === 'dateModified' || key === 'id') {
      return { [key]: dir } as Prisma.SavedBookOrderByWithRelationInput;
    }
    return { book: { [key]: dir } } as Prisma.SavedBookOrderByWithRelationInput;
  }

  private remapOrderByToTransaction(orderBy: Prisma.BookOrderByWithRelationInput): Prisma.TransactionOrderByWithRelationInput {
    const key = Object.keys(orderBy)[0] as keyof typeof orderBy;
    const dir = orderBy[key] as 'asc' | 'desc';
    if (key === 'dateCreated' || key === 'dateModified' || key === 'id') {
      return { [key]: dir } as Prisma.TransactionOrderByWithRelationInput;
    }
    return { book: { [key]: dir } } as Prisma.TransactionOrderByWithRelationInput;
  }

  private toResponse = (book: Book): BookResponse => BooksService.toResponseStatic(book);

  static toResponseStatic(book: Book): BookResponse {
    return {
      id: book.id,
      dateCreated: book.dateCreated,
      author: book.author,
      bookTitle: book.bookTitle,
      genre: book.genre,
      description: book.description,
      price: book.price?.toString() ?? null,
      bookCover: book.bookCover,
      hidden: book.hidden,
      rating: book.rating,
    };
  }
}
