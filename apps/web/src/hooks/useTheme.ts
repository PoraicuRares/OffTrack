import { useEffect, useState } from "react";

export type Theme = "light" | "dark";
const KEY = "offtrack.theme";
const QUERY = "(prefers-color-scheme: dark)";

const systemDark = (): boolean => typeof window !== "undefined" && window.matchMedia?.(QUERY).matches === true;

function savedTheme(): Theme | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

/** Light/dark theme: follows system `prefers-color-scheme` unless the user toggles it explicitly. */
export function useTheme(): { dark: boolean; toggle: () => void } {
  const [override, setOverride] = useState<Theme | null>(savedTheme);
  const [sysDark, setSysDark] = useState<boolean>(systemDark);
  const dark = override ? override === "dark" : sysDark;

  useEffect(() => {
    const media = window.matchMedia?.(QUERY);
    if (!media) return;
    const onChange = () => setSysDark(media.matches);
    media.addEventListener?.("change", onChange);
    return () => media.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const toggle = () => {
    const next: Theme = dark ? "light" : "dark";
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage off */
    }
    setOverride(next);
  };

  return { dark, toggle };
}
