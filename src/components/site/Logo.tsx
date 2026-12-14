import { BRAND } from "@/config/site";

/** Logo spot: shows BRAND.logoImage when set, otherwise the drawn house-and-leaves mark. */
export function Logo() {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {BRAND.logoImage ? (
        <img src={BRAND.logoImage} alt="" width={44} height={44} className="size-11 shrink-0 rounded-xl object-contain" />
      ) : (
        <svg viewBox="0 0 32 32" aria-hidden="true" className="size-11 shrink-0">
          <path
            d="M4 15 16 4.5 28 15v12.5H4z"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M16 25.5c0-5-3.2-8-7-8 0 4.4 2.4 7.4 7 8z" fill="var(--leaf)" />
          <path d="M16 25.5c0-5 3.2-8 7-8 0 4.4-2.4 7.4-7 8z" fill="var(--leaf-light)" />
        </svg>
      )}
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-lg font-bold text-foreground">{BRAND.name}</span>
        <span className="block truncate text-[0.62rem] font-semibold tracking-[0.18em] text-primary">
          {BRAND.nameEnglish}
        </span>
      </span>
    </span>
  );
}
