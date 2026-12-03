import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from './permissions.decorator';

@Injectable()
export class AdminPermissionGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermissions || requiredPermissions.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || user.role !== 'admin') {
      throw new ForbiddenException('Admin access required');
    }

    const perms = user.profile?.admin_permissions;

    // A route that declares permissions must not be accessible to an admin
    // with no permission record. Missing data must deny, never allow.
    if (!perms || !Array.isArray(perms.permissions) || perms.permissions.length === 0) {
      throw new ForbiddenException('No permissions granted');
    }

    const userPermissions: string[] = perms.permissions || [];

    for (const required of requiredPermissions) {
      if (userPermissions.includes('*') || userPermissions.includes(required)) {
        return true;
      }
    }

    throw new ForbiddenException(
      `Missing required permission: ${requiredPermissions.join(' or ')}`,
    );
  }
}
