import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";

export type TokenAudience = "web_admin" | "mobile_attendance";

export const AUDIENCE_KEY = "allowedAudiences";
export const AllowedAudiences = (...audiences: TokenAudience[]) =>
  SetMetadata(AUDIENCE_KEY, audiences);

@Injectable()
export class AudienceGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowed = this.reflector.getAllAndOverride<TokenAudience[]>(
      AUDIENCE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!allowed || allowed.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      user?: { aud?: TokenAudience };
    }>();
    const aud = request.user?.aud;

    if (!aud || !allowed.includes(aud)) {
      throw new ForbiddenException(
        "نطاق الجلسة (Token Audience) غير مصرح به لهذا المسار.",
      );
    }
    return true;
  }
}
