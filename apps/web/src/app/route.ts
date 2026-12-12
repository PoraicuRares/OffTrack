export type Page = "city" | "sandbox";

/** `/sandbox` (or `#/sandbox`) is the scene dev panel; anything else is the app. */
export function pageFor(path: string, hash = ""): Page {
  const route = (hash.startsWith("#/") ? hash.slice(1) : path).replace(/\/+$/, "");
  return route.endsWith("/sandbox") ? "sandbox" : "city";
}

export const userFrom = (search: string): string => new URLSearchParams(search).get("user") || "demo";
