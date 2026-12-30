import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Transform } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsInt } from 'class-validator';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';

class IdsQueryDto {
  @Transform(({ value }) => {
    if (Array.isArray(value)) return value.map(Number);
    if (typeof value === 'string') return value.split(',').map(Number);
    return [];
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  ids!: number[];
}

@ApiTags('cart')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  getCart(@CurrentUser() user: AuthUser) {
    return this.cart.getCart(user.id);
  }

  @Post('addToCart')
  @HttpCode(HttpStatus.OK)
  addToCart(@CurrentUser() user: AuthUser, @Query('id', ParseIntPipe) id: number) {
    return this.cart.addToCart(user.id, id);
  }

  @Delete('removeFromCart/:id')
  @HttpCode(HttpStatus.OK)
  removeFromCart(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.cart.removeFromCart(user.id, id);
  }

  @Get('already-purchased')
  alreadyPurchased(@CurrentUser() user: AuthUser) {
    return this.cart.checkAlreadyPurchasedInCart(user.id);
  }

  @Delete('already-purchased')
  @HttpCode(HttpStatus.OK)
  removeAlreadyPurchased(@CurrentUser() user: AuthUser, @Query() q: IdsQueryDto) {
    return this.cart.removeAllAlreadyPurchased(user.id, q.ids);
  }
}
