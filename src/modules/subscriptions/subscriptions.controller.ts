import { Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { SubscriptionsService } from './subscriptions.service';

@Controller('subscription')
@UseGuards(JwtAuthGuard)
export class SubscriptionsController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Post(':subscription')
  @HttpCode(201)
  paystack(@CurrentUser() user: AuthUser, @Param('subscription') subscription: string) {
    return this.subscriptions.subscribe(user, subscription);
  }

  @Get()
  getSubscription(@CurrentUser() user: AuthUser) {
    return this.subscriptions.getSubscription(user);
  }
}
