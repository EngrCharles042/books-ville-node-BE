import { IsEmail, IsNotEmpty, Length } from 'class-validator';

export class ForgotPasswordDto {
  @IsNotEmpty({ message: 'E-mail required' })
  @IsEmail({}, { message: 'E-mail must be valid' })
  @Length(8, 50)
  email!: string;
}
