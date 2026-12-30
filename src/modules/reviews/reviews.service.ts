import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Review } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ApiResponse } from '../../common/dto/api-response.dto';
import { PageQueryDto, buildPage, PageResult } from '../../common/dto/page-query.dto';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { RateBookDto } from './dto/rate-book.dto';
import { ViewRatingResponse } from './dto/view-rating.response';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async addRatingAndReview(user: AuthUser, bookId: number, dto: RateBookDto): Promise<ApiResponse<string>> {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) throw new NotFoundException(`Book with ${bookId} not found`);

    const existing = await this.prisma.review.findFirst({
      where: { userId: user.id, bookId },
    });

    if (existing) {
      await this.prisma.review.update({
        where: { id: existing.id },
        data: { rating: dto.rating, review: dto.review ?? null },
      });
      return new ApiResponse('Your rating has been updated');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.review.create({
        data: {
          rating: dto.rating,
          review: dto.review ?? null,
          bookId,
          userId: user.id,
        },
      });

      const agg = await tx.review.aggregate({
        where: { bookId },
        _sum: { rating: true },
      });
      await tx.book.update({
        where: { id: bookId },
        data: { rating: agg._sum.rating ?? 0 },
      });
    });

    return new ApiResponse('Your feedback was highly appreciated');
  }

  async viewAllRatingsAndReviewForABook(bookId: number): Promise<ApiResponse<ViewRatingResponse[]>> {
    const reviews = await this.prisma.review.findMany({
      where: { bookId },
      include: { user: true },
      orderBy: { dateCreated: 'desc' },
    });
    return new ApiResponse('successfully retrieved data', reviews.map(this.toViewResponse));
  }

  async getAllRatingsForBook(bookId: number, q: PageQueryDto): Promise<ApiResponse<PageResult<ViewRatingResponse>>> {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) throw new NotFoundException(`Book not found with id: ${bookId}`);

    const pageNo = q.pageNo ?? 0;
    const pageSize = q.pageSize ?? 5;
    const sortBy = this.safeSortField(q.sortBy ?? 'dateCreated');
    const dir = (q.sortDir ?? 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';
    const orderBy = { [sortBy]: dir } as Prisma.ReviewOrderByWithRelationInput;

    const [rows, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { bookId },
        include: { user: true },
        skip: pageNo * pageSize,
        take: pageSize,
        orderBy,
      }),
      this.prisma.review.count({ where: { bookId } }),
    ]);

    return new ApiResponse('success', buildPage(rows.map(this.toViewResponse), pageNo, pageSize, total));
  }

  private toViewResponse = (r: Review & { user: { firstName: string | null; lastName: string | null } }): ViewRatingResponse => ({
    rating: r.rating,
    review: r.review,
    firstName: r.user.firstName,
    lastName: r.user.lastName,
    dateCreated: r.dateCreated,
  });

  private safeSortField(field: string): 'id' | 'dateCreated' | 'dateModified' | 'rating' {
    const allowed = ['id', 'dateCreated', 'dateModified', 'rating'];
    return (allowed.includes(field) ? field : 'dateCreated') as 'dateCreated';
  }
}
