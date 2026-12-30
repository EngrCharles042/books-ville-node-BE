import { IsEmail, IsNotEmpty, Length } from 'class-validator';

export class SignUpDto {
  @IsNotEmpty({ message: 'name must not be blank' })
  @Length(2, 125, { message: 'name must be at least 2 characters' })
  firstName!: string;

  @IsNotEmpty({ message: 'name must not be blank' })
  @Length(2, 125, { message: 'name must be at least 2 characters' })
  lastName!: string;

  @IsNotEmpty({ message: 'password must not be blank' })
  @Length(6, 65, { message: 'password must be at least 6 characters' })
  password!: string;

  @IsNotEmpty({ message: 'confirm password must not be blank' })
  @Length(6, 65, { message: 'confirm password must be at least 6 characters' })
  confirmPassword!: string;

  @IsNotEmpty({ message: 'Please input a valid number' })
  @Length(6, 15, { message: 'phone number must be at least 6 characters' })
  phoneNumber!: string;

  @IsNotEmpty({ message: 'E-mail required' })
  @IsEmail({}, { message: 'E-mail must be valid' })
  @Length(5, 50)
  email!: string;
}
