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
      z.object({
        product: z.string().min(1).max(100),
        size: z.string().min(1).max(50),
        quantity: z.number().int().min(1).max(99),
      }),
    )
    .min(1, "অন্তত একটি পণ্য বেছে নিন")
    .max(30),
  note: z.string().trim().max(500, "মন্তব্য ৫০০ অক্ষরের মধ্যে লিখুন"),
});

export type Order = z.infer<typeof orderSchema>;
export type OrderField = keyof Order;
export type OrderErrors = Partial<Record<OrderField, string>>;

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
    `ঠিকানা: ${order.area}, থানা: ${order.thana}, জেলা: ${order.district}`,
    "",
    "পণ্য:",
    ...order.items.map((item) => `• ${item.product} — ${item.size} × ${item.quantity}`),
  ];
  if (order.note) lines.push("", `মন্তব্য: ${order.note}`);
  return lines.join("\n");
}

/**
 * Sends a copy of the order to the optional Google Sheets (Apps Script) or
 * Formspree link set as FORM_ENDPOINT in src/config/site.ts.
 */
export async function sendOrderToEndpoint(endpoint: string, order: Order): Promise<void> {
  const body = new FormData();
  body.append("name", order.name);
  body.append("mobile", order.mobile);
  body.append("district", order.district);
  body.append("thana", order.thana);
  body.append("area", order.area);
  body.append(
    "products",
    order.items.map((item) => `${item.product} — ${item.size} × ${item.quantity}`).join("; "),
  );
  body.append("note", order.note);
  try {
    await fetch(endpoint, { method: "POST", mode: "no-cors", body });
  } catch {
    // The WhatsApp message still carries the order, so a failed copy is not fatal.
  }
}
