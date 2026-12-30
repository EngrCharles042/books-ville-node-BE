import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TransactionsService } from './transactions.service';
import { PayStackDto, FlutterWaveDto } from './dto/payment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';

@ApiTags('transaction')
@Controller('transaction')
export class TransactionsController {
  constructor(private readonly txs: TransactionsService) {}

  @Post('paystack/:bookId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  paystackSingle(
    @CurrentUser() user: AuthUser,
    @Param('bookId', ParseIntPipe) bookId: number,
    @Body() dto: PayStackDto,
  ) {
    return this.txs.paystackSingle(user.id, bookId, dto);
  }

  @Post('flutter/:bookId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  flutterSingle(
    @CurrentUser() user: AuthUser,
    @Param('bookId', ParseIntPipe) bookId: number,
    @Body() dto: FlutterWaveDto,
  ) {
    return this.txs.flutterSingle(user.id, bookId, dto);
  }

  @Post('paystack')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  paystackCart(@CurrentUser() user: AuthUser, @Body() dto: PayStackDto) {
    return this.txs.paystackCart(user.id, dto);
  }

  @Post('flutter')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  flutterCart(@CurrentUser() user: AuthUser, @Body() dto: FlutterWaveDto) {
    return this.txs.flutterCart(user.id, dto);
  }

  @Get('best-seller')
  bestSeller() {
    return this.txs.bestSeller();
  }
}
