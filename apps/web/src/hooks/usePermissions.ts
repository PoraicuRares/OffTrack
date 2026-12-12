import { useEffect, useState } from "react";

export type Permissions = { accessibility: boolean; notifications: boolean };

/** Parses the phone's answer; anything unexpected counts as "not given". */
export function parsePermissions(json: string | undefined): Permissions | null {
  if (json === undefined) return null;
  try {
    const p = JSON.parse(json) as Partial<Permissions>;
    return { accessibility: p.accessibility === true, notifications: p.notifications === true };
  } catch {
    return { accessibility: false, notifications: false };
  }
}

/** What the phone still needs, re-read every 2 s and when the user comes back from settings; null in a browser. */
export function usePermissions(): Permissions | null {
  const read = () => parsePermissions(window.AndroidBridge?.permissions?.());
  const [permissions, setPermissions] = useState(read);
  useEffect(() => {
    const update = () =>
      setPermissions((old) => {
        const now = read();
        return JSON.stringify(now) === JSON.stringify(old) ? old : now;
      });
    const id = setInterval(update, 2000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return permissions;
}
