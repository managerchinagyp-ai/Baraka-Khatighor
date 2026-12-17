import { afterEach, describe, expect, it, vi } from "vitest";
import {
  itemLabel,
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
    types: ["খাঁটি পাটালি গুড়", "খাঁটি দানাদার গুড়", "খাঁটি ঝুলা গুড়"],
  };

  it("rejects gur ticked without any type", () => {
    const result = validateOrder({ ...valid, items: selectionToItems([gur], { gur: {} }) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.items).toContain("ধরন");
  });

  it("lists each chosen type with its own quantity", () => {
    const items = selectionToItems([gur], {
      gur: {
        "খাঁটি ঝুলা গুড়": { size: "৫০০ গ্রাম", quantity: 3 },
        "খাঁটি পাটালি গুড়": { size: "১ কেজি", quantity: 1 },
      },
    });
    const result = validateOrder({ ...valid, items });
    if (!result.ok) throw new Error("expected a valid order");
    expect(result.order.items.map(itemLabel)).toEqual([
      "খেজুরের খাঁটি গুড় (খাঁটি পাটালি গুড়) — ১ কেজি × 1",
      "খেজুরের খাঁটি গুড় (খাঁটি ঝুলা গুড়) — ৫০০ গ্রাম × 3",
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
        { product: "খাঁটি গাওয়া ঘি", size: "১ কেজি", quantity: 2 },
        { product: "খেজুরের খাঁটি গুড়", type: "খাঁটি ঝুলা গুড়", typeRequired: true, size: "৫০০ গ্রাম", quantity: 3 },
      ],
    });
    if (!result.ok) throw new Error("expected a valid order");
    return result.order;
  };

  afterEach(() => vi.unstubAllGlobals());

  it("sends name, mobile, full address, product, type, size and note", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(""));
    vi.stubGlobal("fetch", fetchMock);
    await expect(sendOrderToEndpoint(endpoint, order())).resolves.toBe(true);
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
      type: "—\nখাঁটি ঝুলা গুড়",
      size: "১ কেজি × 2\n৫০০ গ্রাম × 3",
      note: "বিকেলে ফোন দিন",
    });
  });

  it("reports a failed send so the form can show the error and keep what was typed", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    await expect(sendOrderToEndpoint(endpoint, order())).resolves.toBe(false);
  });

  it("does not report success when no sheet link is set", async () => {
    const fetchMock = vi.fn(async () => new Response(""));
    vi.stubGlobal("fetch", fetchMock);
    await expect(sendOrderToEndpoint("", order())).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
