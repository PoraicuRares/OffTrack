import { describe, expect, it } from "vitest";
import { pageFor, userFrom } from "./route";

describe("routes", () => {
  it("picks the page", () => {
    expect(pageFor("/")).toBe("city");
    expect(pageFor("/demo")).toBe("demo");
    expect(pageFor("/demo/")).toBe("demo");
    expect(pageFor("/sandbox")).toBe("sandbox");
    expect(pageFor("/android_asset/web/index.html")).toBe("city");
    expect(pageFor("/android_asset/web/index.html", "#/demo")).toBe("demo");
  });

  it("reads ?user= and defaults to demo", () => {
    expect(userFrom("?user=ana")).toBe("ana");
    expect(userFrom("")).toBe("demo");
    expect(userFrom("?user=")).toBe("demo");
  });
});
