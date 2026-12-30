import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ApiResponse } from '../../common/dto/api-response.dto';
import { AuthUser } from '../../common/decorators/current-user.decorator';

@Injectable()
export class SubscriptionsService {
  constructor(private readonly prisma: PrismaService) {}

  async subscribe(user: AuthUser, subscription: string): Promise<ApiResponse<string>> {
    await this.prisma.subscription.upsert({
      where: { userId: user.id },
      create: { userId: user.id, subscription },
      update: { subscription },
    });
    return new ApiResponse('success');
  }

  async getSubscription(user: AuthUser): Promise<ApiResponse<string>> {
    const sub = await this.prisma.subscription.findUnique({ where: { userId: user.id } });
    if (!sub) throw new NotFoundException('No Subscription Found');
    return new ApiResponse(sub.subscription ?? '');
  }
}
