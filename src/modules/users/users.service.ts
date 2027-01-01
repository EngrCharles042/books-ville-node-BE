import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { User } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ApiResponse } from '../../common/dto/api-response.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CloudinaryService } from '../uploads/cloudinary.service';

export interface UserProfileResponse {
  id: number;
  firstName: string | null;
  lastName: string | null;
  email: string;
  profilePicture: string | null;
  phoneNumber: string | null;
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinary: CloudinaryService,
  ) {}

  async getProfile(userId: number): Promise<ApiResponse<UserProfileResponse>> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    return new ApiResponse('success', this.toProfileResponse(user));
  }

  async updateAccount(userId: number, dto: UpdateAccountDto): Promise<ApiResponse<string>> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        phoneNumber: dto.phoneNumber,
      },
    });
    return new ApiResponse('update successful');
  }

  async updateProfilePicture(userId: number, file: Express.Multer.File): Promise<ApiResponse<string>> {
    if (!file?.buffer) throw new BadRequestException('No file uploaded');
    const url = await this.cloudinary.uploadBuffer(file.buffer, 'books-ville/profile-pics');
    await this.prisma.user.update({
      where: { id: userId },
      data: { profilePicture: url },
    });
    return new ApiResponse('Profile picture updated', url);
  }

  async changePassword(userId: number, dto: ChangePasswordDto): Promise<ApiResponse<string>> {
    if (dto.newPassword !== dto.confirmNewPassword) {
      throw new BadRequestException('New password and confirmation do not match');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.password) throw new UnauthorizedException('Invalid credentials');

    const ok = await bcrypt.compare(dto.oldPassword, user.password);
    if (!ok) throw new UnauthorizedException('Old password is incorrect');

    const hashed = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({ where: { id: userId }, data: { password: hashed } });

    return new ApiResponse('Password Changed Successfully');
  }

  private toProfileResponse(user: User): UserProfileResponse {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      profilePicture: user.profilePicture,
      phoneNumber: user.phoneNumber,
    };
  }
}
