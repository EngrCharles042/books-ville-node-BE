import { IsBoolean, IsOptional } from 'class-validator';

export class SaveSuggestionDto {
  @IsOptional() @IsBoolean() love?: boolean;
  @IsOptional() @IsBoolean() sex?: boolean;
  @IsOptional() @IsBoolean() romance?: boolean;
  @IsOptional() @IsBoolean() faith?: boolean;
  @IsOptional() @IsBoolean() business?: boolean;
  @IsOptional() @IsBoolean() politics?: boolean;
  @IsOptional() @IsBoolean() travels?: boolean;
}

export class SuggestionResponse {
  love!: boolean;
  sex!: boolean;
  romance!: boolean;
  faith!: boolean;
  business!: boolean;
  politics!: boolean;
  travels!: boolean;
}
