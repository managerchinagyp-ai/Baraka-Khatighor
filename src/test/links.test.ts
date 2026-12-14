import { describe, expect, it } from "vitest";
import { fullUrl } from "@/lib/links";

describe("Facebook page address", () => {
  it("always becomes a full https address", () => {
    const page = "https://www.facebook.com/BarakaKhatighor";
    expect(fullUrl(page)).toBe(page);
    expect(fullUrl("www.facebook.com/BarakaKhatighor")).toBe(page);
    expect(fullUrl(" http://www.facebook.com/BarakaKhatighor ")).toBe(page);
  });
});
