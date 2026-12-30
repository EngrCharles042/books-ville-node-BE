import { IsEmail, IsNotEmpty, Length } from 'class-validator';

export class LoginDto {
  @IsNotEmpty({ message: 'E-mail required' })
  @IsEmail({}, { message: 'E-mail must be valid' })
  @Length(8, 50)
  email!: string;

  // The user-facing endpoint receives a frontend-encrypted password (AES-CBC with ENCRYPTION_KEY);
  // the admin endpoint accepts a plain one. Validation only checks it isn't blank.
  @IsNotEmpty({ message: 'password must not be blank' })
  password!: string;
}
