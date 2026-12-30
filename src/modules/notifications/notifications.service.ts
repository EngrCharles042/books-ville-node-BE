import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export class NotificationResponse {
  id!: number;
  dateCreated!: Date;
  genre!: string | null;
  message!: string | null;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getLatest(): Promise<NotificationResponse> {
    const n = await this.prisma.notification.findFirst({ orderBy: { id: 'asc' } });
    if (!n) throw new NotFoundException('Not found');
    return { id: n.id, dateCreated: n.dateCreated, genre: n.genre, message: n.message };
  }
}
