import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";

export const ROLES_KEY = "roles";
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) {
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

    if (roleId && requiredRoles.includes(roleId)) {
      return true;
    }

    // Allow employees with explicit section permissions (e.g. people.*) to access their assigned module APIs
    if (
      requiredRoles.includes("hr") &&
      permissions.some((p) => p.startsWith("people."))
    ) {
      return true;
    }

    throw new ForbiddenException("ليس لديك صلاحية تنفيذ هذا الإجراء.");
  }
}
