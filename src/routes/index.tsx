import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  FlaskConicalOff,
  Menu,
  PackageCheck,
  Phone,
  Quote,
  ShieldCheck,
  Sprout,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo, LogoMark } from "@/components/site/Logo";
import { Reveal } from "@/components/site/Reveal";
import { OrderForm, type Selection } from "@/components/site/OrderForm";
import { FacebookIcon, WhatsAppIcon } from "@/components/site/icons";
import {
  ABOUT,
  BRAND,
  CONTACT,
  CONTACT_SECTION,
  HERO,
  NAV,
  ORDER,
  PRICES,
  PRODUCTS,
  PRODUCTS_SECTION,
  REVIEWS,
  STEPS,
  WHY,
} from "@/config/site";
import {
  formatKg,
  formatTaka,
  linePrice,
  priceFor,
  toWhatsAppNumber,
  whatsAppLink,
} from "@/lib/order";
import { fullUrl } from "@/lib/links";

// All text, numbers, products and images come from src/config/site.ts.
export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: BRAND.seoTitle },
      { name: "description", content: BRAND.seoDescription },
      { property: "og:title", content: BRAND.seoTitle },
      { property: "og:description", content: BRAND.seoDescription },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { property: "og:locale", content: "bn_BD" },
      { property: "og:site_name", content: BRAND.name },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
});

const WHY_ICONS: Record<string, LucideIcon> = {
  sprout: Sprout,
  flask: FlaskConicalOff,
  shield: ShieldCheck,
  package: PackageCheck,
  truck: Truck,
};

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const toBengaliNumber = (value: number) =>
  String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);

const whatsappHref = whatsAppLink(CONTACT.phone, CONTACT.whatsappGreeting);
const facebookHref = fullUrl(CONTACT.facebookUrl);
const callHref = `tel:+${toWhatsAppNumber(CONTACT.phone)}`;

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <Reveal className="mx-auto mb-10 max-w-2xl text-center">
      <h2 className="text-3xl font-bold leading-snug sm:text-4xl">{title}</h2>
      <span className="mx-auto mt-3 block h-1 w-16 rounded-full bg-primary" aria-hidden="true" />
      {subtitle && <p className="mt-4 text-lg text-muted-foreground">{subtitle}</p>}
    </Reveal>
  );
}

function Index() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [selection, setSelection] = useState<Selection>({});

  // The type chip picked on a product card (e.g. which gur), by product id.
  const [cardType, setCardType] = useState<Record<string, string>>({});

  const preselect = (productId: string) => {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;
    const key = product.types ? (cardType[productId] ?? product.types[0] ?? "") : "";
    setSelection((prev) => {
      const current = prev[productId] ?? {};
      if (current[key]) return prev;
      return {
        ...prev,
        [productId]: { ...current, [key]: { kg: 1 } },
      };
    });
  };
    // প্রি অর্ডার বাটন: অর্ডার ফর্মে ঠিক এই গুড়টা বেছে দেয়।
  const preselectType = (productId: string, type: string) => {
    setSelection((prev) => {
      const current = prev[productId] ?? {};
      if (current[type]) return prev;
      return {
        ...prev,
        [productId]: { ...current, [type]: { kg: 1 } },
      };
    });
  };

  // গুড়ের পণ্যটা (যার তিন রকম ধরন আছে)।
  const gurProduct = PRODUCTS.find((p) => p.types && p.types.length > 0);


  return (
    <div id="top" className="min-h-screen bg-background text-foreground">
      {/* 1. Sticky top bar */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <a href="#top" aria-label={BRAND.name} className="min-w-0">
            <Logo />
          </a>
          <nav aria-label="প্রধান মেনু" className="hidden items-center gap-8 md:flex">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-base font-medium text-foreground/80 transition-colors hover:text-primary"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={facebookHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={CONTACT_SECTION.facebookLabel}
              className="hidden size-10 place-items-center rounded-full bg-facebook text-facebook-foreground transition-transform hover:scale-105 md:grid"
            >
              <FacebookIcon className="size-5" />
            </a>
            <Button asChild size="pill">
              <a href="#order">{PRODUCTS_SECTION.orderButton}</a>
            </Button>
            <button
              type="button"
              aria-label="মেনু"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="grid size-10 place-items-center rounded-full text-foreground hover:bg-secondary md:hidden"
            >
              {menuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav aria-label="মোবাইল মেনু" className="border-t border-border bg-background md:hidden">
            <ul className="mx-auto max-w-6xl px-4 py-2">
              {NAV.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-3 text-lg font-medium hover:bg-secondary"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={facebookHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-3 text-lg font-medium hover:bg-secondary"
                >
                  <FacebookIcon className="size-5 text-facebook" /> {CONTACT_SECTION.facebookLabel}
                </a>
              </li>
            </ul>
          </nav>
        )}
      </header>

      <main>
        {/* 2. Hero */}
        <section className="relative isolate overflow-hidden">
          <img
            src={HERO.backgroundImage}
            alt=""
            fetchPriority="high"
            width={1600}
            height={900}
            className="absolute inset-0 -z-20 size-full scale-110 object-cover blur-[3px]"
          />
          <div className="absolute inset-0 -z-10 bg-hero-veil" aria-hidden="true" />
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:py-20 md:grid-cols-2 lg:py-28">
            <div className="animate-in fade-in slide-in-from-bottom-4 text-center duration-700 md:text-left">
              <LogoMark
                alt={BRAND.name}
                className="mx-auto mb-5 size-28 drop-shadow-md sm:size-32 md:mx-0"
              />
              <p className="inline-block rounded-full bg-secondary px-4 py-1.5 text-sm font-semibold text-secondary-foreground">
                {HERO.eyebrow}
              </p>
              <h1 className="mt-5 text-5xl font-bold leading-[1.25] sm:text-6xl lg:text-7xl lg:leading-[1.2]">
                {HERO.headline}
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-foreground/85 sm:text-xl md:mx-0">
                {HERO.subheadline}
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
                <Button asChild size="xl">
                  <a href="#order">{HERO.orderButton}</a>
                </Button>
                <Button asChild size="xl" variant="whatsapp">
                  <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                    <WhatsAppIcon /> {HERO.whatsappButton}
                  </a>
                </Button>
              </div>
                            <a
                href="#preorder"
                className="mt-5 inline-flex items-center gap-2 rounded-full border-2 border-primary bg-card/90 px-5 py-2.5 text-base font-bold text-primary shadow-soft transition-transform hover:scale-105"
              >
                ★ খেজুরের গুড়ের প্রি অর্ডার চলছে →
              </a>
            </div>
            <div className="animate-in fade-in zoom-in-95 mx-auto w-full max-w-sm duration-1000 md:max-w-md">
              <img
                src={HERO.sideImage}
                alt={HERO.sideImageAlt}
                width={900}
                height={900}
                className="aspect-square w-full rounded-[2.5rem] border-4 border-card object-cover shadow-lift"
              />
            </div>
          </div>
        </section>

        {/* 3. About */}
        <section className="px-4 py-16 sm:py-20">
          <Reveal className="mx-auto max-w-3xl rounded-3xl bg-card p-7 text-center shadow-soft sm:p-12">
            <Sprout className="mx-auto size-10 text-leaf" aria-hidden="true" />
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">{ABOUT.title}</h2>
            <p className="mt-5 text-lg leading-loose text-foreground/85 sm:text-xl sm:leading-loose">
              {ABOUT.text}
            </p>
          </Reveal>
        </section>

                {/* খেজুরের গুড়ের প্রি অর্ডার */}
        {gurProduct && (
          <section id="preorder" className="px-4 py-16 sm:py-20">
            <div className="mx-auto max-w-6xl">
              <Reveal className="rounded-[2rem] border-2 border-primary/40 bg-card p-6 shadow-lift sm:p-10">
                <div className="text-center">
                  <span className="inline-block rounded-full bg-primary px-4 py-1 text-sm font-bold text-primary-foreground">
                    প্রি অর্ডার
                  </span>
                  <h2 className="mt-4 text-3xl font-bold leading-snug sm:text-4xl">
                    খেজুরের খাঁটি গুড়ের প্রি অর্ডার চলছে
                  </h2>
                  <span
                    className="mx-auto mt-3 block h-1 w-16 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                  <p className="mt-4 text-lg text-muted-foreground">
                    গ্রামের খেজুর রসের খাঁটি গুড়, আগাম অর্ডার করে রাখুন।
                  </p>
                </div>
                <ul className="mt-8 grid gap-5 sm:grid-cols-3">
                  {(gurProduct.types ?? []).map((type) => {
                    const price = priceFor(PRICES, gurProduct.id, type);
                    return (
                      <li key={type}>
                        <article className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-soft">
                          <span className="absolute left-4 top-4 z-10 rounded-full bg-primary px-3.5 py-1 text-sm font-bold text-primary-foreground shadow">
                  প্রি অর্ডার
              </span>
                          <img
                            src={gurProduct.image}
                            alt={type}
                            loading="lazy"
                            width={900}
                            height={675}
                            className="aspect-[4/3] w-full object-cover"
                          />
                          <div className="flex flex-1 flex-col p-5">
                            <h3 className="text-xl font-bold">{type}</h3>
                            {price?.perKg ? (
                              <div className="mt-3 flex flex-wrap gap-2">
                                {[0.5, 1].map((kg) => (
                                  <span
                                    key={kg}
                                    className="rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground"
                                  >
                                    {formatKg(kg)} — {formatTaka(linePrice(price, kg))}
                                  </span>
                                ))}
                              </div>
                            ) : null}
                            <Button asChild size="pill" className="mt-5 w-full sm:mt-auto">
                              <a
                                href="#order"
                                onClick={() => preselectType(gurProduct.id, type)}
                                aria-label={`${type} প্রি অর্ডার করতে চাপুন`}
                              >
                                প্রি অর্ডার করতে চাপুন
                              </a>
                            </Button>
                          </div>
                        </article>
                      </li>
                    );
                  })}
                </ul>
              </Reveal>
            </div>
          </section>
        )}

        {/* 4. Products */}
        <section id="products" className="bg-secondary/50 px-4 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <SectionTitle title={PRODUCTS_SECTION.title} subtitle={PRODUCTS_SECTION.subtitle} />
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {PRODUCTS.map((product, index) => (
                <li key={product.id}>
                  <Reveal delay={(index % 3) * 80} className="h-full">
                    <article
                      className={`relative flex h-full flex-col overflow-hidden rounded-3xl bg-card shadow-soft ${product.badge ? "ring-2 ring-primary" : "border border-border"}`}
                    >
                      {product.inStock === false && (
                        <span className="absolute left-4 top-4 z-10 rounded-full bg-foreground px-3.5 py-1 text-sm font-bold text-background shadow">
                          {PRODUCTS_SECTION.outOfStock}
                        </span>
                      )}
                      {product.badge && (
                        <span className="absolute left-4 top-4 z-10 rounded-full bg-primary px-3.5 py-1 text-sm font-bold text-primary-foreground shadow">
                          ★ {product.badge}
                        </span>
                      )}
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        width={900}
                        height={675}
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <div className="flex flex-1 flex-col p-6">
                        <h3 className="text-2xl font-bold">{product.name}</h3>
                        <p className="mt-2 text-muted-foreground">{product.description}</p>
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          {(() => {
                            // A typed product (gur) shows the price of the type picked below.
                            const picked = product.types
                              ? (cardType[product.id] ?? product.types[0] ?? "")
                              : "";
                            const price = priceFor(PRICES, product.id, picked);
                            const chips = price?.perKg
                              ? [0.5, 1].map(
                                  (kg) => `${formatKg(kg)} — ${formatTaka(linePrice(price, kg))}`,
                                )
                              : (product.sizes ?? []);
                            return (
                              <>
                                <span className="text-sm font-medium text-muted-foreground">
                                  {price?.perKg
                                    ? PRODUCTS_SECTION.priceLabel
                                    : PRODUCTS_SECTION.sizesLabel}
                                </span>
                                {chips.map((chip) => (
                                  <span
                                    key={chip}
                                    className="rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground"
                                  >
                                    {chip}
                                  </span>
                                ))}
                              </>
                            );
                          })()}
                        </div>
                        {product.types && (
                          <fieldset className="mb-6 mt-4">
                            <legend className="text-sm font-medium text-muted-foreground">
                              {PRODUCTS_SECTION.typesLabel}
                            </legend>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {product.types.map((type, typeIndex) => (
                                <label
                                  key={type}
                                  className="cursor-pointer rounded-2xl border border-input bg-background px-3.5 py-1.5 text-sm font-semibold transition-colors has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring"
                                >
                                  <input
                                    type="radio"
                                    name={`card-type-${product.id}`}
                                    className="sr-only"
                                    checked={
                                      (cardType[product.id] ?? product.types?.[0]) === type ||
                                      (typeIndex === 0 && cardType[product.id] === undefined)
                                    }
                                    onChange={() =>
                                      setCardType((prev) => ({ ...prev, [product.id]: type }))
                                    }
                                  />
                                  {type}
                                  {(() => {
                                    const typePrice = priceFor(PRICES, product.id, type);
                                    return typePrice?.perKg ? (
                                      <span className="block text-xs font-medium opacity-90">
                                        {[0.5, 1]
                                          .map(
                                            (kg) =>
                                              `${formatKg(kg)} ${formatTaka(linePrice(typePrice, kg))}`,
                                          )
                                          .join(" · ")}
                                      </span>
                                    ) : null;
                                  })()}
                                </label>
                              ))}
                            </div>
                          </fieldset>
                        )}
                        {product.inStock === false ? (
                          <Button
                            type="button"
                            size="pill"
                            disabled
                            className="mt-6 w-full sm:mt-auto"
                            aria-label={`${product.name} ${PRODUCTS_SECTION.outOfStock}`}
                          >
                            {PRODUCTS_SECTION.outOfStock}
                          </Button>
                        ) : (
                          <Button asChild size="pill" className="mt-6 w-full sm:mt-auto">
                            <a
                              href="#order"
                              onClick={() => preselect(product.id)}
                              aria-label={`${product.name} ${PRODUCTS_SECTION.orderButton}`}
                            >
                              {PRODUCTS_SECTION.orderButton}
                            </a>
                          </Button>
                        )}
                      </div>
                    </article>
                  </Reveal>
                </li>
              ))}
              <li>
                <Reveal className="h-full">
                  <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-leaf/50 bg-card/60 p-8 text-center">
                    <Sprout className="size-12 text-leaf" aria-hidden="true" />
                    <h3 className="mt-4 text-2xl font-bold">{PRODUCTS_SECTION.comingSoonTitle}</h3>
                    <p className="mt-2 text-muted-foreground">{PRODUCTS_SECTION.comingSoonText}</p>
                  </div>
                </Reveal>
              </li>
            </ul>
          </div>
        </section>

        {/* 5. Why choose us */}
        <section id="why" className="px-4 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <SectionTitle title={WHY.title} />
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {WHY.items.map((item, index) => {
                const Icon = WHY_ICONS[item.icon] ?? Sprout;
                return (
                  <li key={item.title}>
                    <Reveal
                      delay={index * 70}
                      className="h-full rounded-3xl border border-border bg-card p-6 text-center shadow-soft"
                    >
                      <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-secondary text-leaf">
                        <Icon className="size-8" aria-hidden="true" />
                      </span>
                      <h3 className="mt-4 text-lg font-bold leading-snug">{item.title}</h3>
                      <p className="mt-2 text-base text-muted-foreground">{item.text}</p>
                    </Reveal>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* 6. How to order */}
        <section className="bg-foreground px-4 py-16 text-background sm:py-20">
          <div className="mx-auto max-w-6xl">
            <Reveal className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="text-3xl font-bold leading-snug sm:text-4xl">{STEPS.title}</h2>
              <span className="mx-auto mt-3 block h-1 w-16 rounded-full bg-primary" aria-hidden="true" />
            </Reveal>
            <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.items.map((step, index) => (
                <li key={step}>
                  <Reveal
                    delay={index * 80}
                    className="flex h-full items-center gap-4 rounded-3xl bg-background/10 p-5 lg:flex-col lg:p-7 lg:text-center"
                  >
                    <span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-2xl font-bold text-primary-foreground">
                      {toBengaliNumber(index + 1)}
                    </span>
                    <p className="text-lg font-semibold leading-snug">{step}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 7. Order form */}
        <section id="order" className="px-4 py-16 sm:py-20">
          <div className="mx-auto max-w-3xl">
            <SectionTitle title={ORDER.title} subtitle={ORDER.subtitle} />
            <OrderForm selection={selection} setSelection={setSelection} />
          </div>
        </section>

        {/* 8. Reviews */}
        <section className="bg-secondary/50 px-4 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <SectionTitle title={REVIEWS.title} />
            <ul className="grid gap-6 md:grid-cols-3">
              {REVIEWS.items.map((review, index) => (
                <li key={index}>
                  <Reveal delay={index * 80} className="h-full">
                    <figure className="flex h-full flex-col rounded-3xl bg-card p-7 shadow-soft">
                      <Quote className="size-8 text-primary/60" aria-hidden="true" />
                      <blockquote className="mt-3 flex-1 text-lg leading-relaxed">
                        {review.text}
                      </blockquote>
                      <figcaption className="mt-5 border-t border-border pt-4">
                        <span className="block font-bold">{review.name}</span>
                        <span className="text-sm text-muted-foreground">{review.place}</span>
                      </figcaption>
                    </figure>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 9. Contact */}
        <section id="contact" className="px-4 py-16 sm:py-20">
          <div className="mx-auto max-w-4xl">
            <SectionTitle title={CONTACT_SECTION.title} subtitle={CONTACT_SECTION.subtitle} />
            <Reveal>
              <ul className="grid gap-4 sm:grid-cols-3">
                <li>
                  <a
                    href={callHref}
                    className="flex h-full flex-col items-center gap-2 rounded-3xl border border-border bg-card p-6 text-center shadow-soft transition-transform hover:-translate-y-1"
                  >
                    <span className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground">
                      <Phone className="size-6" aria-hidden="true" />
                    </span>
                    <span className="font-bold">{CONTACT_SECTION.callLabel}</span>
                    <span className="text-lg text-muted-foreground">{CONTACT.phoneDisplay}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-full flex-col items-center gap-2 rounded-3xl border border-border bg-card p-6 text-center shadow-soft transition-transform hover:-translate-y-1"
                  >
                    <span className="grid size-14 place-items-center rounded-full bg-whatsapp text-whatsapp-foreground">
                      <WhatsAppIcon className="size-7" />
                    </span>
                    <span className="font-bold">{CONTACT_SECTION.whatsappLabel}</span>
                    <span className="text-lg text-muted-foreground">{CONTACT.phoneDisplay}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={facebookHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-full flex-col items-center gap-2 rounded-3xl border border-border bg-card p-6 text-center shadow-soft transition-transform hover:-translate-y-1"
                  >
                    <span className="grid size-14 place-items-center rounded-full bg-facebook text-facebook-foreground">
                      <FacebookIcon className="size-7" />
                    </span>
                    <span className="font-bold">{CONTACT_SECTION.facebookLabel}</span>
                    <span className="text-lg text-muted-foreground">{CONTACT.facebookName}</span>
                  </a>
                </li>
              </ul>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="bg-foreground px-4 pb-28 pt-10 text-center text-background md:pb-10">
        <LogoMark alt={BRAND.name} className="mx-auto mb-4 size-24" />
        <p className="text-lg font-semibold">{CONTACT_SECTION.footer}</p>
        <a
          href={facebookHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-base font-medium text-background/90 underline-offset-4 hover:underline"
        >
          <FacebookIcon className="size-5" /> {CONTACT_SECTION.facebookLabel}: {CONTACT.facebookName}
        </a>
        <p className="mt-2 text-sm text-background/70">
          © {toBengaliNumber(2026)} {BRAND.name}
        </p>
      </footer>

      {/* 10. Floating buttons */}
      <a
        href={callHref}
        aria-label={CONTACT_SECTION.callLabel}
        className="fixed bottom-5 left-4 z-50 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lift md:hidden"
      >
        <Phone className="size-6" aria-hidden="true" />
      </a>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={HERO.whatsappButton}
        className="fixed bottom-5 right-4 z-50 grid size-14 place-items-center rounded-full bg-whatsapp text-whatsapp-foreground shadow-lift transition-transform hover:scale-105 sm:size-16"
      >
        <WhatsAppIcon className="size-8" />
      </a>
    </div>
  );
}
