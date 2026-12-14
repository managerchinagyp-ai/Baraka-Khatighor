import { describe, expect, it } from "vitest";
import {
  buildOrderMessage,
  normalizeBdMobile,
  validateOrder,
  whatsAppLink,
} from "@/lib/order";

const valid = {
  name: "রহিম উদ্দিন",
  mobile: "01712345678",
  district: "ঢাকা",
  thana: "সাভার",
  area: "আশুলিয়া",
  items: [{ product: "খাঁটি গাওয়া ঘি", size: "১ কেজি", quantity: 2 }],
  note: "",
};

describe("Bangladeshi mobile number check", () => {
  it("accepts 11-digit numbers, +880 form and Bengali digits", () => {
    expect(normalizeBdMobile("01878253647")).toBe("01878253647");
    expect(normalizeBdMobile("+880 1878-253647")).toBe("01878253647");
    expect(normalizeBdMobile("০১৮৭৮২৫৩৬৪৭")).toBe("01878253647");
  });

  it("rejects short, landline-style and wrong-operator numbers", () => {
    expect(normalizeBdMobile("0187825364")).toBeNull();
    expect(normalizeBdMobile("01278253647")).toBeNull();
    expect(normalizeBdMobile("02878253647")).toBeNull();
    expect(normalizeBdMobile("abc")).toBeNull();
  });
});

describe("order validation", () => {
  it("accepts a complete order", () => {
    expect(validateOrder(valid).ok).toBe(true);
  });

  it("requires at least one product and a valid mobile", () => {
    const result = validateOrder({ ...valid, mobile: "12345", items: [] });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.mobile).toBeTruthy();
      expect(result.errors.items).toBeTruthy();
    }
  });
});

describe("WhatsApp order message", () => {
  it("goes to the number with the 880 country code and lists the order", () => {
    const result = validateOrder(valid);
    if (!result.ok) throw new Error("expected a valid order");
    const message = buildOrderMessage(result.order, "বারাকা খাঁটিঘর");
    expect(message).toContain("খাঁটি গাওয়া ঘি — ১ কেজি × 2");
    expect(message).toContain("01712345678");
    const link = whatsAppLink("01878253647", message);
    expect(link.startsWith("https://wa.me/8801878253647?text=")).toBe(true);
  });
});
