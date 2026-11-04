import Image from "next/image";
import { cn } from "@/lib/utils";

/** Az ikon és a szöveg külön van, mert a logó felirata sötét fejlécen nem olvasható. */
export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-lg font-bold tracking-tight", className)}>
      <Image src="/brand/worklio-icon.png" alt="" width={28} height={28} unoptimized />
      Worklio
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md bg-secondary px-1.5 py-0.5 text-[0.65rem] font-bold tracking-wider text-secondary-foreground",
        className,
      )}
    >
      DEMÓ
    </span>
  );
}
