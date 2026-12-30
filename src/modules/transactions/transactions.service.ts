import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ApiResponse } from '../../common/dto/api-response.dto';
import { CartService } from '../cart/cart.service';
import { PayStackDto, FlutterWaveDto } from './dto/payment.dto';
import type { BookResponse } from '../books/books.service';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cart: CartService,
  ) {}

  async paystackSingle(userId: number, bookId: number, dto: PayStackDto): Promise<ApiResponse<string | null>> {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) throw new NotFoundException('Book not found');
    const tx = await this.prisma.transaction.create({
      data: {
        amount: book.price ?? new Prisma.Decimal(0),
        status: dto.status ?? '',
        referenceId: dto.trxref ?? '',
        userId,
        bookId,
      },
    });
    return new ApiResponse('success', tx.status);
  }

  async flutterSingle(userId: number, bookId: number, dto: FlutterWaveDto): Promise<ApiResponse<string | null>> {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) throw new NotFoundException('Book not found');
    const tx = await this.prisma.transaction.create({
      data: {
        amount: book.price ?? new Prisma.Decimal(0),
        status: dto.status ?? '',
        referenceId: dto.tx_ref ?? '',
        userId,
        bookId,
      },
    });
    return new ApiResponse('success', tx.status);
  }

  async paystackCart(userId: number, dto: PayStackDto): Promise<ApiResponse<string>> {
    const books = dto.books ?? [];
    await this.prisma.$transaction(async (tx) => {
      for (const b of books) {
        const book = await tx.book.findUnique({ where: { id: b.id } });
        if (!book) continue;
        await tx.transaction.create({
          data: {
            amount: book.price ?? new Prisma.Decimal(0),
            status: `${dto.status ?? ''}_${b.id}`,
            referenceId: dto.trxref ?? '',
            userId,
            bookId: b.id,
          },
        });
      }
      await tx.cartItem.deleteMany({ where: { userId } });
    });
    return new ApiResponse('success', 'success');
  }

  async flutterCart(userId: number, dto: FlutterWaveDto): Promise<ApiResponse<string>> {
    const books = dto.books ?? [];
    await this.prisma.$transaction(async (tx) => {
      for (const b of books) {
        const book = await tx.book.findUnique({ where: { id: b.id } });
        if (!book) continue;
        await tx.transaction.create({
          data: {
            amount: book.price ?? new Prisma.Decimal(0),
            status: dto.status ?? '',
            referenceId: `${dto.tx_ref ?? ''}_${b.id}`,
            userId,
            bookId: b.id,
          },
        });
      }
      await tx.cartItem.deleteMany({ where: { userId } });
    });
    return new ApiResponse('success', 'completed');
  }

  async bestSeller(): Promise<ApiResponse<BookResponse[]>> {
    const grouped = await this.prisma.transaction.groupBy({
      by: ['bookId'],
      _count: { bookId: true },
      orderBy: { _count: { bookId: 'desc' } },
    });
    const bookIds = grouped.map((g) => g.bookId);
    if (bookIds.length === 0) return new ApiResponse('success', []);
    const books = await this.prisma.book.findMany({ where: { id: { in: bookIds } } });
    const bookMap = new Map(books.map((b) => [b.id, b]));
    const ordered = bookIds
      .map((id) => bookMap.get(id))
      .filter((b): b is NonNullable<typeof b> => !!b)
      .map((book) => ({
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
      }));
    return new ApiResponse('success', ordered);
  }
}
