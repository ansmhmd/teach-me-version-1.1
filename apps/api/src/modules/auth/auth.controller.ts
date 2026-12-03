import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import { IsEmail, IsString, MinLength, IsOptional } from 'class-validator';

class RegisterDto {
  @IsEmail() email: string;

  @IsString()
  @MinLength(12, { message: 'Password must be at least 12 characters' })
  password: string;

  @IsString() @MinLength(1) fullName: string;

  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsString()
  referralCode?: string;
}

class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;

  @IsOptional()
  @IsString()
  website?: string;
}

class GoogleAuthDto {
  @IsString() token: string;
}

class ForgotPasswordDto {
  @IsEmail() email: string;
}

class ResetPasswordDto {
  @IsString() token: string;
  @IsString()
  @MinLength(12, { message: 'Password must be at least 12 characters' })
  newPassword: string;
}

class ChangePasswordDto {
  @IsString() currentPassword: string;
  @IsString()
  @MinLength(12, { message: 'Password must be at least 12 characters' })
  newPassword: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 3, ttl: 300000 } })
  register(@Body() dto: RegisterDto, @Req() req: any) {
    if (dto.website) {
      return { user: null, session: null };
    }
    return this.authService.register(dto.email, dto.password, dto.fullName, dto.referralCode);
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 300000 } })
  login(@Body() dto: LoginDto, @Req() req: any) {
    if (dto.website) {
      return { user: null, session: null };
    }
    const ip = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers?.['user-agent'] || 'unknown';
    return this.authService.login(dto.email, dto.password, ip, userAgent);
  }

  @Post('google')
  @Throttle({ default: { limit: 5, ttl: 300000 } })
  googleAuth(@Body() dto: GoogleAuthDto, @Req() req: any) {
    const ip = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers?.['user-agent'] || 'unknown';
    return this.authService.googleAuth(dto.token, ip, userAgent);
  }

  @Post('forgot-password')
  @Throttle({ default: { limit: 3, ttl: 300000 } })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Post('reset-password')
  @Throttle({ default: { limit: 5, ttl: 300000 } })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  @Post('change-password')
  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 5, ttl: 300000 } })
  changePassword(@Body() dto: ChangePasswordDto, @Req() req: any) {
    return this.authService.changePassword(req.user.id, dto.currentPassword, dto.newPassword);
  }
}
