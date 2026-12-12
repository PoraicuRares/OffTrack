import { describe, expect, it } from "vitest";
import { parseMessage, serverBase, wsUrl } from "./HttpWsCityClient";

const page = { protocol: "https:", host: "busola.local" };

describe("HttpWsCityClient helpers", () => {
  it("reads the server from ?server= without a trailing slash", () => {
    expect(serverBase("?server=http://10.0.0.5:3000/")).toBe("http://10.0.0.5:3000");
    expect(serverBase("?user=demo")).toBe("");
  });

  it("builds the WebSocket address", () => {
    expect(wsUrl("", "demo", page)).toBe("wss://busola.local/ws?user_id=demo");
    expect(wsUrl("http://10.0.0.5:3000", "a b", page)).toBe("ws://10.0.0.5:3000/ws?user_id=a%20b");
  });

  it("accepts known messages and ignores bad input", () => {
    const city = { type: "city", data: { slots: [], health: 90 } };
    expect(parseMessage(JSON.stringify(city))).toEqual(city);
    const event = { type: "event", data: { kind: "ruin", text: "O clădire s-a prăbușit" } };
    expect(parseMessage(JSON.stringify(event))).toEqual(event);
    for (const bad of ["nope", "null", "{}", '{"type":"city","data":{}}', '{"type":"event","data":{}}', '{"type":"x","data":{}}'])
      expect(parseMessage(bad)).toBeNull();
  });
});
