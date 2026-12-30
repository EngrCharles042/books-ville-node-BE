import { Type } from 'class-transformer';
import { IsArray, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator';

export class CartBookDto {
  @IsNumber()
  id!: number;

  @IsOptional()
  @IsNumber()
  price?: number;
}

export class PayStackDto {
  @IsOptional() @IsString() message?: string;
  @IsOptional() @IsString() redirecturl?: string;
  @IsOptional() @IsString() reference?: string;
  @IsOptional() @IsString() status?: string;
  @IsOptional() @IsString() trans?: string;
  @IsOptional() @IsString() transaction?: string;
  @IsOptional() @IsString() trxref?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CartBookDto)
  books?: CartBookDto[];
}

export class FlutterWaveDto {
  @IsOptional() @IsString() amount?: string;
  @IsOptional() @IsString() charge_response_code?: string;
  @IsOptional() @IsString() charge_response_message?: string;
  @IsOptional() @IsString() charged_amount?: string;
  @IsOptional() @IsString() created_at?: string;
  @IsOptional() @IsString() currency?: string;
  @IsOptional() customer?: unknown;
  @IsOptional() @IsString() flw_ref?: string;
  @IsOptional() @IsString() redirectstatus?: string;
  @IsOptional() @IsString() status?: string;
  @IsOptional() @IsString() transaction_id?: string;
  @IsOptional() @IsString() tx_ref?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CartBookDto)
  books?: CartBookDto[];
}
