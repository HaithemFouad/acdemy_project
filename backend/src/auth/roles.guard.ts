import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";

export const ROLES_KEY = "roles";
export const PERMISSIONS_KEY = "required_permissions";
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (
      (!requiredRoles || requiredRoles.length === 0) &&
      (!requiredPermissions || requiredPermissions.length === 0)
    ) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      user?: { roleId?: string; permissions?: string[] };
    }>();
    const roleId = request.user?.roleId;
    const permissions = request.user?.permissions ?? [];

    if (roleId === "ceo" || permissions.includes("*")) {
      return true;
    }

    if (roleId && requiredRoles && requiredRoles.includes(roleId)) {
      return true;
    }

    if (
      requiredPermissions &&
      requiredPermissions.length > 0 &&
      requiredPermissions.some((p) => permissions.includes(p))
    ) {
      return true;
    }

    throw new ForbiddenException("ليس لديك صلاحية تنفيذ هذا الإجراء.");
  }
}
