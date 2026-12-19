import { afterEach, describe, expect, it, vi } from "vitest";
import {
  deliveryCharge,
  formatTaka,
  itemLabel,
  orderTotals,
  unitPrice,
  selectionToItems,
  normalizeBdMobile,
  sendOrderToEndpoint,
  validateOrder,
  whatsAppLink,
} from "@/lib/order";

const valid = {
  name: "রহিম উদ্দিন",
  mobile: "01712345678",
  district: "ঢাকা",
  thana: "সাভার",
  area: "আশুলিয়া",
  deliveryArea: "ঢাকার ভিতরে",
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

describe("WhatsApp chat link", () => {
  it("goes to the number with the 880 country code", () => {
    const link = whatsAppLink("01878253647", "আসসালামু আলাইকুম");
    expect(link.startsWith("https://wa.me/8801878253647?text=")).toBe(true);
  });
});

describe("gur types", () => {
  const gur = {
    id: "gur",
    name: "খেজুরের খাঁটি গুড়",
    types: ["খাঁটি পাটালি গুড়", "খাঁটি দানাদার গুড়", "খাঁটি ঝোলা গুড়"],
  };

  it("rejects gur ticked without any type", () => {
    const result = validateOrder({ ...valid, items: selectionToItems([gur], { gur: {} }) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.items).toContain("ধরন");
  });

  it("lists each chosen type with its own quantity", () => {
    const items = selectionToItems([gur], {
      gur: {
        "খাঁটি ঝোলা গুড়": { size: "৫০০ গ্রাম", quantity: 3 },
        "খাঁটি পাটালি গুড়": { size: "১ কেজি", quantity: 1 },
      },
    });
    const result = validateOrder({ ...valid, items });
    if (!result.ok) throw new Error("expected a valid order");
    expect(result.order.items.map(itemLabel)).toEqual([
      "খেজুরের খাঁটি গুড় (খাঁটি পাটালি গুড়) — ১ কেজি × 1",
      "খেজুরের খাঁটি গুড় (খাঁটি ঝোলা গুড়) — ৫০০ গ্রাম × 3",
    ]);
  });
});

describe("saving the order to the Google Sheet", () => {
  const endpoint = "https://script.google.com/macros/s/XXXX/exec";
  const order = () => {
    const result = validateOrder({
      ...valid,
      note: "বিকেলে ফোন দিন",
      items: [
        { product: "খাঁটি গাওয়া ঘি", size: "১ কেজি", quantity: 2, price: 1600, kg: 1 },
        { product: "খেজুরের খাঁটি গুড়", type: "খাঁটি ঝোলা গুড়", typeRequired: true, size: "১ কেজি", quantity: 3, price: 330, kg: 1 },
      ],
    });
    if (!result.ok) throw new Error("expected a valid order");
    return result.order;
  };

  const totals = { subtotal: 4190, weightKg: 5, chargedKg: 5, delivery: 160, total: 4350 };

  afterEach(() => vi.unstubAllGlobals());

  it("sends name, mobile, full address, product, type, size, note and the amounts", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(""));
    vi.stubGlobal("fetch", fetchMock);
    await expect(sendOrderToEndpoint(endpoint, order(), totals)).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(endpoint);
    expect(init?.method).toBe("POST");
    expect(init?.mode).toBe("no-cors");
    expect(Object.fromEntries(init?.body as URLSearchParams)).toEqual({
      name: "রহিম উদ্দিন",
      mobile: "01712345678",
      address: "আশুলিয়া, থানা: সাভার, জেলা: ঢাকা",
      product: "খাঁটি গাওয়া ঘি\nখেজুরের খাঁটি গুড়",
      type: "—\nখাঁটি ঝোলা গুড়",
      size: "১ কেজি × 2\n১ কেজি × 3",
      note: "বিকেলে ফোন দিন",
      deliveryArea: "ঢাকার ভিতরে",
      subtotal: "4190",
      deliveryCharge: "160",
      total: "4350",
    });
  });

  it("reports a failed send so the form can show the error and keep what was typed", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    await expect(sendOrderToEndpoint(endpoint, order(), totals)).resolves.toBe(false);
  });

  it("does not report success when no sheet link is set", async () => {
    const fetchMock = vi.fn(async () => new Response(""));
    vi.stubGlobal("fetch", fetchMock);
    await expect(sendOrderToEndpoint("", order(), totals)).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("prices and delivery charge", () => {
  const prices = {
    ghee: { "৫০০ গ্রাম": 830, "১ কেজি": 1600 },
    honey: { "৫০০ গ্রাম": 700, "১ কেজি": 1300 },
    "খাঁটি পাটালি গুড়": { "১ কেজি": 440 },
    "খাঁটি দানাদার গুড়": { "১ কেজি": 460 },
    "খাঁটি ঝোলা গুড়": { "১ কেজি": 330 },
  };
  const inside = { name: "ঢাকার ভিতরে", firstKg: 120, extraPerKg: 10 };
  const outside = { name: "ঢাকার বাহিরে", firstKg: 150, extraPerKg: 10 };

  it("uses the exact 500g price, not half of the kg price", () => {
    expect(unitPrice(prices, "ghee", "", "৫০০ গ্রাম")).toBe(830);
    expect(unitPrice(prices, "honey", "", "৫০০ গ্রাম")).toBe(700);
    expect(unitPrice(prices, "honey", "", "১ কেজি")).toBe(1300);
  });

  it("prices each gur type per kg", () => {
    expect(unitPrice(prices, "gur", "খাঁটি পাটালি গুড়", "১ কেজি")).toBe(440);
    expect(unitPrice(prices, "gur", "খাঁটি দানাদার গুড়", "১ কেজি")).toBe(460);
    expect(unitPrice(prices, "gur", "খাঁটি ঝোলা গুড়", "১ কেজি")).toBe(330);
  });

  it("charges inside Dhaka 120 for the first kg and 10 for each further kg", () => {
    expect([1, 2, 3].map((kg) => deliveryCharge(kg, inside))).toEqual([120, 130, 140]);
  });

  it("charges outside Dhaka 150 for the first kg and 10 for each further kg", () => {
    expect([1, 2, 3].map((kg) => deliveryCharge(kg, outside))).toEqual([150, 160, 170]);
  });

  it("counts 500g as 0.5 kg and rounds the total weight up", () => {
    expect(deliveryCharge(0.5, inside)).toBe(120);
    expect(deliveryCharge(1.5, inside)).toBe(130);
    expect(deliveryCharge(1.5, outside)).toBe(160);
  });

  it("adds products subtotal and delivery into the amount to pay", () => {
    const items = selectionToItems(
      [{ id: "ghee", name: "খাঁটি গাওয়া ঘি" }, { id: "honey", name: "মধু" }],
      {
        ghee: { "": { size: "৫০০ গ্রাম", quantity: 1 } },
        honey: { "": { size: "১ কেজি", quantity: 1 } },
      },
      { prices, sizeKg: { "৫০০ গ্রাম": 0.5, "১ কেজি": 1 } },
    );
    expect(orderTotals(items, outside)).toEqual({
      subtotal: 2130,
      weightKg: 1.5,
      chargedKg: 2,
      delivery: 160,
      total: 2290,
    });
  });

  it("requires a delivery area", () => {
    const result = validateOrder({ ...valid, deliveryArea: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.deliveryArea).toBeTruthy();
  });

  it("writes amounts in taka with Bengali digits", () => {
    expect(formatTaka(1600)).toBe("৳ ১,৬০০");
  });
});
