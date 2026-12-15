import { BRAND } from "@/config/site";

/** The brand logo image (BRAND.logoImage); it is square, so `className` only needs a size. */
export function LogoMark({ className, alt = "" }: { className: string; alt?: string }) {
  if (!BRAND.logoImage) return null;
  return (
    <img
      src={BRAND.logoImage}
      alt={alt}
      width={512}
      height={512}
      decoding="async"
      className={`aspect-square shrink-0 object-contain ${className}`}
    />
  );
}

/** Top-bar logo: the logo image beside the brand name. */
export function Logo() {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <LogoMark className="size-12" />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-lg font-bold text-foreground">{BRAND.name}</span>
        <span className="block truncate text-[0.62rem] font-semibold tracking-[0.18em] text-primary">
          {BRAND.nameEnglish}
        </span>
      </span>
    </span>
  );
}
