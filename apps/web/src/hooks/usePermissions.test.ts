import { describe, expect, it } from "vitest";
import { parsePermissions } from "./usePermissions";

describe("parsePermissions", () => {
  it("reads the phone's answer and treats junk as not given", () => {
    expect(parsePermissions(undefined)).toBeNull();
    expect(parsePermissions('{"accessibility":true,"notifications":false}')).toEqual({ accessibility: true, notifications: false });
    expect(parsePermissions("nope")).toEqual({ accessibility: false, notifications: false });
  });
});
