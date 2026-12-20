import { z } from "zod";

const BENGALI_DIGITS = "০১২৩৪৫৬৭৮৯";

export function toAsciiDigits(value: string): string {
  return value.replace(/[০-৯]/g, (d) => String(BENGALI_DIGITS.indexOf(d)));
}

/** Returns the 11-digit local number (01XXXXXXXXX) or null when it is not a Bangladeshi mobile. */
export function normalizeBdMobile(input: string): string | null {
  let digits = toAsciiDigits(input).replace(/[\s\-()]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("880")) digits = `0${digits.slice(3)}`;
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

/** 01878253647 -> 8801878253647 (the form wa.me expects). */
export function toWhatsAppNumber(localNumber: string): string {
  const normalized = normalizeBdMobile(localNumber);
  return normalized ? `88${normalized}` : toAsciiDigits(localNumber).replace(/\D/g, "");
}

export function whatsAppLink(localNumber: string, message: string): string {
  return `https://wa.me/${toWhatsAppNumber(localNumber)}?text=${encodeURIComponent(message)}`;
}

export function toBengaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

/** 1600 -> "৳ ১,৬০০" */
export function formatTaka(amount: number): string {
  return `৳ ${toBengaliDigits(String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, ","))}`;
}

const required = (message: string, max: number) =>
  z.string().trim().min(1, message).max(max, "লেখাটি অনেক বড় হয়ে গেছে");

/* ---------- Quantity in kg (steps of half a kg, at least half a kg, no upper limit) ---------- */

export const MIN_KG = 0.5;
export const STEP_KG = 0.5;

const isHalfStep = (kg: number) => Number.isFinite(kg) && kg >= MIN_KG && Number.isInteger(kg * 2);

/**
 * Reads a typed amount ("2.5", "২.৫", "৩"). An amount that is not a multiple of
 * half a kg goes UP to the next half kg, and `rounded` says so. null when it is not a positive number.
 */
export function parseKg(input: string): { kg: number; rounded: boolean } | null {
  const text = toAsciiDigits(input).trim().replace(",", ".");
  if (!/^(\d+\.?\d*|\.\d+)$/.test(text)) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value <= 0) return null;
  const kg = Math.max(MIN_KG, Math.ceil(value * 2 - 1e-9) / 2);
  return { kg, rounded: Math.abs(kg - value) > 1e-9 };
}

/** 0.5 -> "আধা কেজি", 1 -> "১ কেজি", 1.5 -> "১.৫ কেজি" */
export function formatKg(kg: number): string {
  return kg === 0.5 ? "আধা কেজি" : `${toBengaliDigits(kg)} কেজি`;
}

/* ---------- Prices ---------- */

/** Taka per kg and the special price of exactly half a kg. */
export type Price = { perKg: number; halfKg: number };
/** Keyed by product id — or by type name for a product that has types. */
export type PriceList = Record<string, Price>;

export function priceFor(prices: PriceList, productId: string, type: string): Price | undefined {
  return prices[type || productId];
}

/**
 * Price of one order line. Exactly half a kg costs the special half-kg price;
 * from 1 kg up, each full kg costs the per-kg price and a remaining half kg
 * costs exactly half of the per-kg price. 0 when the owner has set no price.
 */
export function linePrice(price: Price | undefined, kg: number): number {
  if (!price || !price.perKg || !isHalfStep(kg)) return 0;
  if (kg === 0.5) return price.halfKg || price.perKg / 2;
  const fullKg = Math.floor(kg);
  return fullKg * price.perKg + (kg > fullKg ? price.perKg / 2 : 0);
}

export const orderSchema = z.object({
  name: z.string().trim().min(2, "আপনার নাম লিখুন").max(100, "নামটি অনেক বড় হয়ে গেছে"),
  mobile: z
    .string()
    .trim()
    .refine((v) => normalizeBdMobile(v) !== null, "সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন 01XXXXXXXXX)"),
  district: required("জেলা বেছে নিন", 60),
  thana: required("থানা / উপজেলা বেছে নিন", 80),
  area: required("এলাকা / ইউনিয়ন / ওয়ার্ড বেছে নিন", 200),
  items: z
    .array(
      z
        .object({
          product: z.string().min(1).max(100),
          // The chosen kind of a product that comes in several (e.g. the gur types); "" when it has none.
          type: z.string().trim().max(100).default(""),
          typeRequired: z.boolean().default(false),
          kg: z.number().refine(isHalfStep, "পরিমাণ আধা কেজির ধাপে দিন (কমপক্ষে আধা কেজি)"),
          // Price in taka of this whole line; 0 when not set.
          price: z.number().min(0).default(0),
        })
        .superRefine((item, ctx) => {
          if (item.typeRequired && !item.type) {
            ctx.addIssue({
              code: "custom",
              path: ["type"],
              message: `${item.product}-এর অন্তত একটি ধরন বেছে নিন`,
            });
          }
        }),
    )
    .min(1, "অন্তত একটি পণ্য বেছে নিন")
    .max(30),
  // Optional: house/road, village, landmark and any extra note, in one box.
  note: z.string().trim().max(500, "লেখাটি ৫০০ অক্ষরের মধ্যে রাখুন"),
});

export type Order = z.infer<typeof orderSchema>;
export type OrderField = keyof Order;
export type OrderErrors = Partial<Record<OrderField, string>>;

export type OrderLine = { kg: number };
/** product id -> chosen lines, keyed by type name ("" for products without types). */
export type OrderSelection = Record<string, Record<string, OrderLine>>;

type OrderableProduct = { id: string; name: string; types?: string[] };

/** Turns what is ticked in the form into priced order items; a typed product with no type ticked yields an item that fails validation. */
export function selectionToItems(
  products: OrderableProduct[],
  selection: OrderSelection,
  prices: PriceList = {},
) {
  const item = (product: OrderableProduct, type: string, line: OrderLine) => ({
    product: product.name,
    type,
    typeRequired: Boolean(product.types),
    kg: line.kg,
    price: linePrice(priceFor(prices, product.id, type), line.kg),
  });
  return products.flatMap((product) => {
    const chosen = selection[product.id];
    if (!chosen) return [];
    if (!product.types) {
      const line = chosen[""];
      return line ? [item(product, "", line)] : [];
    }
    const lines = product.types.flatMap((type) => {
      const line = chosen[type];
      return line ? [item(product, type, line)] : [];
    });
    return lines.length > 0
      ? lines
      : [{ product: product.name, type: "", typeRequired: true, kg: MIN_KG, price: 0 }];
  });
}

/* ---------- Delivery ---------- */

export type DeliveryArea = { name: string; firstKg: number; extraPerKg: number };
export type DeliveryRules = {
  inside: DeliveryArea;
  outside: DeliveryArea;
  dhakaDistrict: string;
  dhakaCityThanas: string[];
};
export type OrderTotals = {
  subtotal: number;
  weightKg: number;
  chargedKg: number;
  delivery: number;
  total: number;
};

/**
 * Inside Dhaka only when the district is Dhaka AND the thana is one of the
 * Dhaka city thanas; everything else is outside. undefined until enough of the
 * address is chosen to tell.
 */
export function deliveryAreaFor(
  district: string,
  thana: string,
  rules: DeliveryRules,
): DeliveryArea | undefined {
  if (!district) return undefined;
  if (district !== rules.dhakaDistrict) return rules.outside;
  if (!thana) return undefined;
  return rules.dhakaCityThanas.includes(thana) ? rules.inside : rules.outside;
}

/** Whole kg the delivery is charged for: the order's weight rounded up, at least 1. */
export function chargedKg(weightKg: number): number {
  return Math.max(1, Math.ceil(weightKg - 1e-9));
}

/** First kg at the area's base charge, then a fixed amount for each further kg. */
export function deliveryCharge(weightKg: number, area: DeliveryArea): number {
  return area.firstKg + (chargedKg(weightKg) - 1) * area.extraPerKg;
}

/** Products subtotal, delivery charge and amount to pay; delivery is 0 until the area is known. */
export function orderTotals(
  items: { price: number; kg: number }[],
  area: DeliveryArea | undefined,
): OrderTotals {
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  const weightKg = items.reduce((sum, item) => sum + item.kg, 0);
  const delivery = area ? deliveryCharge(weightKg, area) : 0;
  return { subtotal, weightKg, chargedKg: chargedKg(weightKg), delivery, total: subtotal + delivery };
}

/** "খেজুরের খাঁটি গুড় (খাঁটি পাটালি গুড়) — ১.৫ কেজি" */
export function itemLabel(item: Pick<Order["items"][number], "product" | "type" | "kg">): string {
  const name = item.type ? `${item.product} (${item.type})` : item.product;
  return `${name} — ${formatKg(item.kg)}`;
}

export function validateOrder(
  raw: unknown,
): { ok: true; order: Order } | { ok: false; errors: OrderErrors } {
  const result = orderSchema.safeParse(raw);
  if (result.success) {
    const mobile = normalizeBdMobile(result.data.mobile) ?? result.data.mobile;
    return { ok: true, order: { ...result.data, mobile } };
  }
  const errors: OrderErrors = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0]) as OrderField;
    if (!errors[field]) errors[field] = issue.message;
  }
  return { ok: false, errors };
}

/** "এলাকা, থানা: …, জেলা: …" — the one-line address. */
export function fullAddress(order: Pick<Order, "area" | "thana" | "district">): string {
  return `${order.area}, থানা: ${order.thana}, জেলা: ${order.district}`;
}

/**
 * The fields saved as one Google Sheet row per order. Product, type, quantity
 * and price hold one line per ordered item, in the same order; the amounts are
 * plain taka numbers. The field names must match the ones read in
 * docs/google-sheet-apps-script.gs. `address` and `size` repeat the address
 * and quantities under the names the previous script read, so an order still
 * saves in full before the owner pastes the new script.
 */
export function orderSheetFields(
  order: Order,
  totals: OrderTotals,
  deliveryArea: string,
): Record<string, string> {
  const perItem = (pick: (item: Order["items"][number]) => string) =>
    order.items.map(pick).join("\n");
  const quantity = perItem((item) => formatKg(item.kg));
  return {
    name: order.name,
    mobile: order.mobile,
    district: order.district,
    thana: order.thana,
    area: order.area,
    note: order.note,
    product: perItem((item) => item.product),
    type: perItem((item) => item.type || "—"),
    quantity,
    price: perItem((item) => String(item.price)),
    deliveryArea,
    subtotal: String(totals.subtotal),
    deliveryCharge: String(totals.delivery),
    total: String(totals.total),
    address: fullAddress(order),
    size: quantity,
  };
}

/**
 * Sends the order to the Google Sheet web app link set as FORM_ENDPOINT in
 * src/config/site.ts. The reply of a no-cors request cannot be read, so the
 * order counts as sent when the request completes; false means it could not be
 * sent (no link set, offline, or no answer within the time limit).
 */
export async function sendOrderToEndpoint(
  endpoint: string,
  order: Order,
  totals: OrderTotals,
  deliveryArea: string,
): Promise<boolean> {
  if (!endpoint.trim()) return false;
  try {
    await fetch(endpoint, {
      method: "POST",
      mode: "no-cors",
      body: new URLSearchParams(orderSheetFields(order, totals, deliveryArea)),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    return true;
  } catch {
    return false;
  }
}

const SEND_TIMEOUT_MS = 30_000;
