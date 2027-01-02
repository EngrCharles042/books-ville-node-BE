import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Role, User } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { ApiResponse } from '../../common/dto/api-response.dto';
import { decryptFrontendPassword } from '../../common/utils/password-crypto.util';
import { SignUpDto } from './dto/sign-up.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtPayload } from './strategies/jwt.strategy';

const DEFAULT_AVATAR =
  'https://res.cloudinary.com/dpfqbb9pl/image/upload/v1708720135/gender_neutral_avatar_ruxcpg.jpg';

export interface SignUpResult {
  id: number;
  firstName: string | null;
  lastName: string | null;
  email: string;
}

export interface JwtAuthResult {
  id: number;
  firstName: string | null;
  lastName: string | null;
  profilePicture: string | null;
  email: string;
  phoneNumber: string | null;
  subscription: string;
  role: Role;
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly encryptionKey: string;
  private readonly appBaseUrl: string;
  private readonly feBaseUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {
    this.encryptionKey = this.config.get<string>('ENCRYPTION_KEY') as string;
    this.appBaseUrl = this.config.get<string>('APP_BASE_URL') as string;
    this.feBaseUrl = this.config.get<string>('FE_BASE_URL') as string;
  }

  async register(dto: SignUpDto, role: Role): Promise<ApiResponse<SignUpResult>> {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('password and confirmPassword do not match');
    }
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('User with this e-mail already exist');

    const hashed = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        password: hashed,
        phoneNumber: dto.phoneNumber,
        role,
        profilePicture: DEFAULT_AVATAR,
      },
    });

    await this.sendVerificationEmailSafe(user);

    return new ApiResponse('Account created successfully', {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    });
  }

  async login(dto: LoginDto): Promise<ApiResponse<JwtAuthResult | undefined>> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { subscription: true },
    });
    if (!user) return new ApiResponse('user not found');

    let plainPassword: string;
    try {
      plainPassword = decryptFrontendPassword(dto.password, this.encryptionKey);
    } catch {
      throw new UnauthorizedException('Invalid credentials');
    }

    const ok = user.password ? await bcrypt.compare(plainPassword, user.password) : false;
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    if (!user.isVerified) return new ApiResponse('notVerified');

    return new ApiResponse('Login Successful', this.buildAuthResult(user));
  }

  async adminLogin(dto: LoginDto): Promise<ApiResponse<JwtAuthResult | undefined>> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { subscription: true },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (user.role !== 'ADMIN') throw new UnauthorizedException('Unauthorized, Not an Admin');

    const ok = user.password ? await bcrypt.compare(dto.password, user.password) : false;
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    if (!user.isVerified) return new ApiResponse('notVerified');

    return new ApiResponse('Login Successful', this.buildAuthResult(user));
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<ApiResponse<string>> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new BadRequestException('Invalid email provided, please check and try again.');

    const token = this.signToken({ sub: user.id, email: user.email, role: user.role }, '15m');
    const url = `${this.feBaseUrl}/reset-password?token=${encodeURIComponent(token)}`;

    try {
      await this.mail.sendForgotPasswordEmail(user.email, user.firstName ?? '', url);
    } catch (err) {
      this.logger.warn(`Forgot-password email failed: ${(err as Error).message}`);
    }

    return new ApiResponse('A link has been sent to your email to reset your password');
  }

  async resetForgotPassword(dto: ResetPasswordDto): Promise<ApiResponse<string>> {
    if (dto.newPassword !== dto.confirmNewPassword) {
      throw new BadRequestException('Passwords do not match');
    }
    let payload: JwtPayload;
    try {
      payload = this.jwt.verify<JwtPayload>(dto.token);
    } catch {
      return new ApiResponse('Token expired, please request for a new one');
    }

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) return new ApiResponse('Invalid');

    const hashed = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({ where: { id: user.id }, data: { password: hashed } });

    return new ApiResponse('Password Changed Successfully');
  }

  async resendVerification(email: string): Promise<ApiResponse<string>> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new BadRequestException('No account found for that email');
    if (user.isVerified) return new ApiResponse('Account already verified. Please log in.');

    await this.sendVerificationEmailSafe(user);
    return new ApiResponse('Verification email resent. Please check your inbox.');
  }

  async verifyEmailToken(token: string): Promise<{ status: 'valid' | 'expired' | 'invalid' | 'alreadyVerified'; firstName: string }> {
    let payload: JwtPayload;
    try {
      payload = this.jwt.verify<JwtPayload>(token);
    } catch {
      return { status: 'expired', firstName: '' };
    }

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) return { status: 'invalid', firstName: '' };

    if (user.isVerified) return { status: 'alreadyVerified', firstName: user.firstName ?? '' };

    await this.prisma.user.update({ where: { id: user.id }, data: { isVerified: true } });
    return { status: 'valid', firstName: user.firstName ?? '' };
  }

  async googleLogin(profile: {
    email: string;
    firstName: string;
    lastName: string;
    picture?: string;
  }): Promise<JwtAuthResult> {
    let user = await this.prisma.user.findUnique({
      where: { email: profile.email },
      include: { subscription: true },
    });
    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email: profile.email,
          firstName: profile.firstName,
          lastName: profile.lastName,
          profilePicture: profile.picture ?? DEFAULT_AVATAR,
          role: 'USER',
          isVerified: true,
        },
        include: { subscription: true },
      });
    }
    return this.buildAuthResult(user);
  }

  private buildAuthResult(user: User & { subscription: { subscription: string | null } | null }): JwtAuthResult {
    const access = this.signToken({ sub: user.id, email: user.email, role: user.role }, '7d');
    const refresh = this.signToken({ sub: user.id, email: user.email, role: user.role }, '30d');
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      profilePicture: user.profilePicture,
      email: user.email,
      phoneNumber: user.phoneNumber,
      subscription: user.subscription?.subscription ?? '',
      role: user.role,
      accessToken: access,
      refreshToken: refresh,
      tokenType: 'Bearer',
    };
  }

  private signToken(payload: { sub: number; email: string; role: Role }, expiresIn: string): string {
    return this.jwt.sign(payload, { expiresIn });
  }

  private async sendVerificationEmailSafe(user: User): Promise<void> {
    const token = this.signToken({ sub: user.id, email: user.email, role: user.role }, '24h');
    const url = `${this.appBaseUrl}/auth/verify-email?token=${encodeURIComponent(token)}`;
    try {
      await this.mail.sendVerificationEmail(user.email, user.firstName ?? '', url);
    } catch (err) {
      this.logger.warn(`Verification email failed for ${user.email}: ${(err as Error).message}`);
    }
  }
}
