import { IsNotEmpty, Length } from 'class-validator';

export class ResetPasswordDto {
  @IsNotEmpty()
  token!: string;

  @IsNotEmpty({ message: 'password must not be blank' })
  @Length(6, 15, { message: 'password must be at least 6 characters' })
  newPassword!: string;

  @IsNotEmpty({ message: 'password must not be blank' })
  @Length(6, 15, { message: 'password must be at least 6 characters' })
  confirmNewPassword!: string;
}
