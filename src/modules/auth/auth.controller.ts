import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { SignUpDto } from './dto/sign-up.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { GoogleAuthGuard } from './guards/google-auth.guard';
import { ApiResponse } from '../../common/dto/api-response.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('register-user')
  @HttpCode(HttpStatus.CREATED)
  registerUser(@Body() dto: SignUpDto) {
    return this.auth.register(dto, 'USER');
  }

  @Post('register-admin')
  @HttpCode(HttpStatus.CREATED)
  registerAdmin(@Body() dto: SignUpDto) {
    return this.auth.register(dto, 'ADMIN');
  }

  @Post('user-forgot-password')
  @HttpCode(HttpStatus.OK)
  userForgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto);
  }

  @Post('admin-forgot-password')
  @HttpCode(HttpStatus.OK)
  adminForgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto);
  }

  @Post('user-reset-forgot-password')
  @HttpCode(HttpStatus.OK)
  userResetForgotPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetForgotPassword(dto);
  }

  @Post('admin-reset-forgot-password')
  @HttpCode(HttpStatus.OK)
  adminResetForgotPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetForgotPassword(dto);
  }

  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  resendVerification(@Body() dto: ForgotPasswordDto) {
    return this.auth.resendVerification(dto.email);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post('admin/login')
  @HttpCode(HttpStatus.OK)
  adminLogin(@Body() dto: LoginDto) {
    return this.auth.adminLogin(dto);
  }

  @Get('logout')
  logout() {
    return new ApiResponse('Logout Successfully');
  }

  @Get('verify-email')
  @Header('Content-Type', 'text/html; charset=utf-8')
  async verifyEmail(@Query('token') token: string): Promise<string> {
    const result = await this.auth.verifyEmailToken(token);
    const feLogin = `${this.config.get<string>('FE_BASE_URL')}/login`;
    const title = 'Books Ville | Email Verification';

    if (result.status === 'valid' || result.status === 'alreadyVerified') {
      const description =
        result.status === 'valid'
          ? 'Your email has been verified. You can now log in.'
          : 'This account has already been verified. Please log in.';
      return this.renderVerifyPage(title, result.firstName, description, feLogin, 'Go to Login');
    }
    return this.renderVerifyPage(
      title,
      '',
      'This verification link is invalid or has expired. Please request a new one.',
      feLogin,
      'Go to Login',
    );
  }

  @Get('google')
  @UseGuards(GoogleAuthGuard)
  googleAuth() {
    // Guard triggers redirect to Google.
  }

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  async googleCallback(@Req() req: Request, @Res() res: Response) {
    const profile = req.user as {
      email: string;
      firstName: string;
      lastName: string;
      picture?: string;
    };
    const auth = await this.auth.googleLogin(profile);
    const feBase = this.config.get<string>('FE_BASE_URL') ?? '';
    const qs = new URLSearchParams({
      accessToken: auth.accessToken,
      refreshToken: auth.refreshToken,
      id: String(auth.id),
      email: auth.email,
      role: auth.role,
    }).toString();
    res.redirect(`${feBase}/oauth-success?${qs}`);
  }

  private renderVerifyPage(title: string, firstName: string, description: string, href: string, buttonName: string): string {
    const greeting = firstName ? `Hi, ${firstName}` : 'Hello';
    return `
<head><title>${title}</title></head>
<body style='margin:0; background:#A6F4C5; min-height:100vh; display:flex; justify-content:center; padding:2rem; font-family: Cochin, serif;'>
  <div style='width:min(35vw, 480px); background:white; color:black; padding:2rem; border-radius:1rem;'>
    <p style='text-align:center; font-family:"Academy Engraved LET", serif; font-size:20px;'>BOOKSVILLE</p>
    <hr />
    <p style='font-size:30px;'>${greeting}</p>
    <p style='margin-bottom:1.5rem;'>${description}</p>
    <a href='${href}' style='display:inline-block; padding:1rem 2rem; border-radius:1rem; background:#27AE60; color:white; text-decoration:none;'>${buttonName}</a>
    <p style='margin-top:1.5rem;'>&copy; Books Ville Customer Portal Service</p>
  </div>
</body>`;
  }
}
