import { useCallback, useEffect, useRef, useState } from "react";
import type { CityView } from "@offtrack/engine";
import { useDev } from "../dev/devStore";
import { parseFriend, type FriendCity } from "./friendCity";
import { addFriend, friendRows, friendsEnabled, removeFriend, saveMyCity } from "./supabase";
import { TEST_FRIENDS } from "./testFriends";

const NAME_KEY = "offtrack.name";
/** Our city goes up (only when it changed) and friends come down this often: near-live on stage. */
const SYNC_MS = 5_000;
const MAX_BACKOFF_MS = 60_000;

const readName = () => {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
};

export type Friends = {
  enabled: boolean;
  status: "off" | "loading" | "ok" | "error";
  name: string;
  code: string | null;
  friends: FriendCity[];
  setName: (name: string) => void;
  add: (code: string) => Promise<string>;
  remove: (id: string) => Promise<void>;
};

/**
 * Multiplayer: our city's numbers go to the server (at most once a minute, only after we picked a name),
 * our friends' cities come back every minute. The city itself is always computed here; offline it just waits.
 */
export function useFriends(view: CityView, seed: string, streak: number): Friends {
  const dev = useDev();
  const [name, setNameState] = useState(readName);
  const [code, setCode] = useState<string | null>(null);
  const [rows, setRows] = useState<FriendCity[]>([]);
  const [status, setStatus] = useState<Friends["status"]>(friendsEnabled ? "loading" : "off");

  const sendRef = useRef<() => void>(() => {});
  const nextRetryAt = useRef(0);
  const failures = useRef(0);

  const refresh = useCallback(async () => {
    if (!friendsEnabled) return;
    if (Date.now() < nextRetryAt.current) return;
    try {
      setRows((await friendRows()).flatMap((r) => parseFriend(r) ?? []));
      failures.current = 0;
      nextRetryAt.current = 0;
      setStatus("ok");
      sendRef.current();
    } catch {
      failures.current = Math.min(4, failures.current + 1);
      nextRetryAt.current = Date.now() + Math.min(MAX_BACKOFF_MS, SYNC_MS * 2 ** (failures.current - 1));
      setStatus("error");
    }
  }, []);

  // Our numbers, sent when they change but not more than once a minute.
  const mine = JSON.stringify({ name, seed, points: Math.floor(view.points), buildings_total: view.buildings_total, decisions_progress: view.decisions_progress, streak });
  const lastSent = useRef({ at: 0, body: "" });
  useEffect(() => {
    if (!friendsEnabled || !name) {
      sendRef.current = () => {};
      return;
    }
    const send = async () => {
      if (lastSent.current.body === mine) return;
      lastSent.current = { at: Date.now(), body: mine };
      try {
        setCode((await saveMyCity(JSON.parse(mine))).friend_code);
        setStatus("ok");
      } catch {
        lastSent.current.body = ""; // try again next time
        setStatus("error");
      }
    };
    sendRef.current = () => {
      if (!lastSent.current.body && Date.now() - lastSent.current.at >= SYNC_MS) void send();
    };
    const wait = Math.max(0, lastSent.current.at + SYNC_MS - Date.now());
    const id = setTimeout(send, wait);
    return () => clearTimeout(id);
  }, [mine, name]);

  useEffect(() => {
    void refresh();
    const id = setInterval(() => !document.hidden && void refresh(), SYNC_MS); // no polling in the background
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refresh]);

  const setName = useCallback((value: string) => {
    const clean = value.trim().slice(0, 24);
    try {
      localStorage.setItem(NAME_KEY, clean);
    } catch {
      // kept for this visit only
    }
    setNameState(clean);
  }, []);

  const add = useCallback(
    async (friendCode: string) => {
      if (!/^[A-Z0-9]{6}$/i.test(friendCode.trim())) return "Codul are 6 litere sau cifre.";
      if (code && friendCode.trim().toUpperCase() === code) return "Ăsta e codul tău 🙂";
      try {
        const added = await addFriend(friendCode);
        await refresh();
        return added ? `L-ai adăugat pe ${added}!` : "Nu există niciun oraș cu codul ăsta.";
      } catch {
        return "Nu merge internetul acum. Încearcă din nou.";
      }
    },
    [code, refresh],
  );

  const remove = useCallback(
    async (id: string) => {
      await removeFriend(id).catch(() => undefined);
      await refresh();
    },
    [refresh],
  );

  return { enabled: friendsEnabled, status, name, code, friends: [...rows, ...(dev.testFriends ? TEST_FRIENDS : [])], setName, add, remove };
}
