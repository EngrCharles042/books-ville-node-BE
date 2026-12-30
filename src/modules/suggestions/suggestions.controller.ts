import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { SuggestionsService } from './suggestions.service';
import { SaveSuggestionDto } from './dto/save-suggestion.dto';

@Controller('user/suggestions')
export class SuggestionsController {
  constructor(private readonly suggestions: SuggestionsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  saveSuggestion(@CurrentUser() user: AuthUser, @Body() dto: SaveSuggestionDto) {
    return this.suggestions.saveSuggestion(user, dto);
  }

  @Get('display/:userEmail')
  displaySuggestions(@Param('userEmail') userEmail: string, @Query('query') _query?: string) {
    return this.suggestions.displaySuggestions(userEmail);
  }
}
