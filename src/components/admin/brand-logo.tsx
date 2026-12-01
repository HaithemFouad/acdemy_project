import Image from "next/image";
import { cn } from "@/lib/utils/cn";

/**
 * Official Human Raising Academy logo (`public/brand/logo.png`).
 * Preserves original asset colors and aspect ratio inside a clean white container
 * tailored for both Dark Mode and Light Mode.
 */
export function BrandLogo({
  subtitle,
  compact = false,
  iconOnly = false,
}: {
  subtitle?: string;
  compact?: boolean;
  iconOnly?: boolean;
}) {
  return (
    <div className={cn("flex items-center", iconOnly ? "justify-center" : "gap-3")}>
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-xl bg-white p-1 ring-1 ring-white/80 shadow-[0_4px_14px_-4px_rgba(85,47,130,0.45)]",
          compact ? "size-9" : "size-10",
        )}
      >
        <Image
          src="/brand/logo.png"
          alt="شعار أكاديمية هيومان ريزينج"
          width={40}
          height={40}
          priority
          className="h-full w-full object-contain"
        />
      </div>

      {!iconOnly ? (
        <div className="min-w-0 leading-tight">
          <div
            className={cn(
              "truncate font-extrabold text-text-primary",
              compact ? "text-sm" : "text-base",
            )}
          >
            هيومان ريزينج
          </div>
          {!compact ? (
            <div className="truncate text-[11px] font-medium text-text-secondary">
              {subtitle ?? "بوابة الإدارة V2"}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
