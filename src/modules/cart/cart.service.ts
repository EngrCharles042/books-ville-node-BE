import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ApiResponse } from '../../common/dto/api-response.dto';
import type { BookResponse } from '../books/books.service';

function toBookResponse(book: {
  id: number;
  dateCreated: Date;
  author: string | null;
  bookTitle: string | null;
  genre: string | null;
  description: string | null;
  price: { toString(): string } | null;
  bookCover: string | null;
  hidden: boolean;
  rating: number;
}): BookResponse {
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

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async getCart(userId: number): Promise<ApiResponse<BookResponse[]>> {
    const items = await this.prisma.cartItem.findMany({
      where: { userId },
      include: { book: true },
      orderBy: { dateCreated: 'asc' },
    });
    return new ApiResponse('success', items.map((i) => toBookResponse(i.book)));
  }

  async addToCart(userId: number, bookId: number): Promise<ApiResponse<string | undefined>> {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) throw new NotFoundException('Book not found');

    const existing = await this.prisma.cartItem.findFirst({ where: { userId, bookId } });
    if (existing) return new ApiResponse('alreadyAdded');

    await this.prisma.cartItem.create({ data: { userId, bookId } });
    return new ApiResponse('success');
  }

  async removeFromCart(userId: number, bookId: number): Promise<ApiResponse<string>> {
    const existing = await this.prisma.cartItem.findFirst({ where: { userId, bookId } });
    if (!existing) throw new NotFoundException('No book in cart');
    await this.prisma.cartItem.delete({ where: { id: existing.id } });
    return new ApiResponse('success');
  }

  async checkAlreadyPurchasedInCart(userId: number): Promise<ApiResponse<BookResponse[]>> {
    const [cartItems, transactions] = await Promise.all([
      this.prisma.cartItem.findMany({ where: { userId }, include: { book: true } }),
      this.prisma.transaction.findMany({ where: { userId }, select: { bookId: true } }),
    ]);
    const purchasedIds = new Set(transactions.map((t) => t.bookId));
    const overlapping = cartItems.filter((c) => purchasedIds.has(c.bookId));
    return new ApiResponse('success', overlapping.map((c) => toBookResponse(c.book)));
  }

  async removeAllAlreadyPurchased(userId: number, bookIds: number[]): Promise<ApiResponse<string>> {
    if (bookIds.length > 0) {
      await this.prisma.cartItem.deleteMany({
        where: { userId, bookId: { in: bookIds } },
      });
    }
    return new ApiResponse('success');
  }

  async clearCart(userId: number): Promise<void> {
    await this.prisma.cartItem.deleteMany({ where: { userId } });
  }
}
