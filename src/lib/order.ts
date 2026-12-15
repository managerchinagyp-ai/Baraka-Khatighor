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

const required = (message: string, max: number) =>
  z.string().trim().min(1, message).max(max, "লেখাটি অনেক বড় হয়ে গেছে");

export const orderSchema = z.object({
  name: z.string().trim().min(2, "আপনার নাম লিখুন").max(100, "নামটি অনেক বড় হয়ে গেছে"),
  mobile: z
    .string()
    .trim()
    .refine((v) => normalizeBdMobile(v) !== null, "সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন 01XXXXXXXXX)"),
  district: required("জেলার নাম লিখুন", 60),
  thana: required("থানার নাম লিখুন", 60),
  area: required("গ্রাম/এলাকার নাম লিখুন", 200),
  items: z
    .array(
      z
        .object({
          product: z.string().min(1).max(100),
          // The chosen kind of a product that comes in several (e.g. the gur types); "" when it has none.
          type: z.string().trim().max(100).default(""),
          typeRequired: z.boolean().default(false),
          size: z.string().min(1).max(50),
          quantity: z.number().int().min(1).max(99),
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
  note: z.string().trim().max(500, "মন্তব্য ৫০০ অক্ষরের মধ্যে লিখুন"),
});

export type Order = z.infer<typeof orderSchema>;
export type OrderField = keyof Order;
export type OrderErrors = Partial<Record<OrderField, string>>;

export type OrderLine = { size: string; quantity: number };
/** product id -> chosen lines, keyed by type name ("" for products without types). */
export type OrderSelection = Record<string, Record<string, OrderLine>>;

type OrderableProduct = { id: string; name: string; types?: string[] };

/** Turns what is ticked in the form into order items; a typed product with no type ticked yields an item that fails validation. */
export function selectionToItems(products: OrderableProduct[], selection: OrderSelection) {
  return products.flatMap((product) => {
    const chosen = selection[product.id];
    if (!chosen) return [];
    if (!product.types) {
      const line = chosen[""];
      return line ? [{ product: product.name, type: "", typeRequired: false, ...line }] : [];
    }
    const lines = product.types.flatMap((type) => {
      const line = chosen[type];
      return line ? [{ product: product.name, type, typeRequired: true, ...line }] : [];
    });
    return lines.length > 0
      ? lines
      : [{ product: product.name, type: "", typeRequired: true, size: "—", quantity: 1 }];
  });
}

/** "খেজুরের খাঁটি গুড় (খাঁটি পাটালি গুড়) — ১ কেজি × 2" */
export function itemLabel(item: Order["items"][number]): string {
  const name = item.type ? `${item.product} (${item.type})` : item.product;
  return `${name} — ${item.size} × ${item.quantity}`;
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

export function buildOrderMessage(order: Order, brandName: string): string {
  const lines = [
    `🛒 নতুন অর্ডার — ${brandName}`,
    "",
    `নাম: ${order.name}`,
    `মোবাইল: ${order.mobile}`,
    `ঠিকানা: ${fullAddress(order)}`,
    "",
    "পণ্য:",
    ...order.items.map((item) => `• ${itemLabel(item)}`),
  ];
  if (order.note) lines.push("", `মন্তব্য: ${order.note}`);
  return lines.join("\n");
}

/** "গ্রাম/এলাকা, থানা: …, জেলা: …" — the one-line address used in the WhatsApp message and the sheet. */
export function fullAddress(order: Pick<Order, "area" | "thana" | "district">): string {
  return `${order.area}, থানা: ${order.thana}, জেলা: ${order.district}`;
}

/**
 * The fields saved as one Google Sheet row per order. Product, type and size
 * hold one line per ordered item, in the same order; the field names must match
 * the ones read in docs/google-sheet-apps-script.gs.
 */
export function orderSheetFields(order: Order): Record<string, string> {
  const perItem = (pick: (item: Order["items"][number]) => string) =>
    order.items.map(pick).join("\n");
  return {
    name: order.name,
    mobile: order.mobile,
    address: fullAddress(order),
    product: perItem((item) => item.product),
    type: perItem((item) => item.type || "—"),
    size: perItem((item) => `${item.size} × ${item.quantity}`),
    note: order.note,
  };
}

/**
 * Saves the order through the Google Sheet web app link set as FORM_ENDPOINT in
 * src/config/site.ts. Never throws: the thank-you message and WhatsApp do not depend on it.
 */
export async function sendOrderToEndpoint(endpoint: string, order: Order): Promise<void> {
  try {
    await fetch(endpoint, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      body: new URLSearchParams(orderSheetFields(order)),
    });
  } catch {
    // The WhatsApp message still carries the order, so a failed copy is not fatal.
  }
}
