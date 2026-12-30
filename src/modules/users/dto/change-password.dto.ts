import { IsNotEmpty } from 'class-validator';

export class ChangePasswordDto {
  @IsNotEmpty({ message: 'Old Password field is required' })
  oldPassword!: string;

  @IsNotEmpty({ message: 'New Password field is required' })
  newPassword!: string;

  @IsNotEmpty({ message: 'Confirm New Password field is required' })
  confirmNewPassword!: string;
}
