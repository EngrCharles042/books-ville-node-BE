import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ApiResponse } from '../../common/dto/api-response.dto';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { SaveSuggestionDto, SuggestionResponse } from './dto/save-suggestion.dto';

@Injectable()
export class SuggestionsService {
  constructor(private readonly prisma: PrismaService) {}

  async saveSuggestion(user: AuthUser, dto: SaveSuggestionDto): Promise<ApiResponse<SuggestionResponse>> {
    const created = await this.prisma.suggestion.create({
      data: {
        userId: user.id,
        love: !!dto.love,
        sex: !!dto.sex,
        romance: !!dto.romance,
        faith: !!dto.faith,
        business: !!dto.business,
        politics: !!dto.politics,
        travels: !!dto.travels,
      },
    });
    return new ApiResponse('success', this.toResponse(created));
  }

  async displaySuggestions(email: string): Promise<ApiResponse<SuggestionResponse[]>> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new NotFoundException('User not found');

    const rows = await this.prisma.suggestion.findMany({
      where: { userId: user.id },
      orderBy: { dateCreated: 'desc' },
    });
    return new ApiResponse('success', rows.map(this.toResponse));
  }

  private toResponse = (s: {
    love: boolean; sex: boolean; romance: boolean; faith: boolean;
    business: boolean; politics: boolean; travels: boolean;
  }): SuggestionResponse => ({
    love: s.love, sex: s.sex, romance: s.romance, faith: s.faith,
    business: s.business, politics: s.politics, travels: s.travels,
  });
}
