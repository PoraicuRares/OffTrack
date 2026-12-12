export type Page = "city" | "demo" | "sandbox";

/** `/demo` (or `#/demo`) is the stage panel, `/sandbox` the scene dev panel; anything else is the city. */
export function pageFor(path: string, hash = ""): Page {
  const route = (hash.startsWith("#/") ? hash.slice(1) : path).replace(/\/+$/, "");
  if (route.endsWith("/demo")) return "demo";
  if (route.endsWith("/sandbox")) return "sandbox";
  return "city";
}

export const userFrom = (search: string): string => new URLSearchParams(search).get("user") || "demo";
