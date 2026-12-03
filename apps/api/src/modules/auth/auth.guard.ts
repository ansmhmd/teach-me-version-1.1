import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { supabase } from '../../config/supabase';
import { logger } from '../../common/logger';

@Injectable()
export class AuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Missing authentication token');
    }

    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      logger.security('auth.guard.invalid_token', {
        ip: request.ip || request.connection?.remoteAddress,
        userAgent: request.headers?.['user-agent'],
        error: error?.message,
      });
      throw new UnauthorizedException('Invalid or expired token');
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (profileError || !profile) {
      logger.security('auth.guard.no_profile', { userId: user.id });
      throw new UnauthorizedException('Account not found');
    }

    request.user = {
      id: user.id,
      email: user.email,
      role: profile.role || 'student',
      profile,
      ip: request.ip || request.connection?.remoteAddress,
      userAgent: request.headers?.['user-agent'],
    };

    return true;
  }

  private extractToken(request: any): string | null {
    const auth = request.headers?.authorization;
    if (!auth) return null;
    const [type, token] = auth.split(' ');
    return type === 'Bearer' && token ? token : null;
  }
}
