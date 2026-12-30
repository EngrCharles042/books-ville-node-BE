import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { PageQueryDto } from '../../common/dto/page-query.dto';
import { ReviewsService } from './reviews.service';
import { RateBookDto } from './dto/rate-book.dto';

@Controller('ratings')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get(':bookId')
  getRatingsForBook(@Param('bookId', ParseIntPipe) bookId: number, @Query() q: PageQueryDto) {
    return this.reviewsService.getAllRatingsForBook(bookId, q);
  }

  @Post('rate/:id')
  @UseGuards(JwtAuthGuard)
  ratingABook(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RateBookDto,
  ) {
    return this.reviewsService.addRatingAndReview(user, id, dto);
  }

  @Get('view/:id')
  viewAllRatingsAndReviewForABook(@Param('id', ParseIntPipe) id: number) {
    return this.reviewsService.viewAllRatingsAndReviewForABook(id);
  }
}
