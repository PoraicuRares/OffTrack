import { useMemo, useState } from "react";
import { Copy, Globe, Share2, UserPlus, X } from "lucide-react";
import { buildingsText } from "../domain/viewModels";
import { HealthRing } from "../ui/HealthRing";
import { card, panelTitle, soft } from "../ui/theme";
import { MAX_FRIENDS_ON_MAP } from "../scene/plan/archipelago";
import { friendView } from "./friendCity";
import type { Friends } from "./useFriends";

const input = "min-w-0 flex-1 rounded-xl bg-white px-3 py-2.5 text-[15px] text-[#2C2C2C] ring-1 ring-black/10 outline-none focus:ring-2 focus:ring-[#1D9E75] dark:bg-[#272F2B] dark:text-[#F2EFE9] dark:ring-white/12";
const primary = "rounded-xl bg-[#1D9E75] px-4 py-2.5 text-[14px] font-bold text-white disabled:opacity-40";

/** "Prieteni": your name and code, add a friend by code, the list, and a way to see everyone's islands. */
export function FriendsTab({ friends, onShow }: { friends: Friends; onShow: (id: string | "world") => void }) {
  const [name, setName] = useState(friends.name);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const list = useMemo(() => friends.friends.map((f) => ({ f, view: friendView(f) })), [friends.friends]);
  const shareText = `Join OffTrack and add me as a friend: ${friends.code}`;

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className={panelTitle}>Friends</h1>
        <p className={`text-[14px] ${soft}`}>Their islands sit next to yours. Zoom out on the city to see them. They only see your city, never your Reels time.</p>
      </header>

      {!friends.enabled && (
        <p className={`${card} p-4 text-[14px] ${soft}`}>
          The friends server isn't configured in this build. You can turn on “Test friends” from the Dev tab.
        </p>
      )}

      {friends.enabled && !friends.name && (
        <section className={`${card} flex flex-col gap-3 p-4`}>
          <p className="text-[15px] font-bold">How should friends see you?</p>
          <div className="flex gap-2">
            <input className={input} value={name} maxLength={24} placeholder="Your name" onChange={(e) => setName(e.target.value)} />
            <button type="button" className={primary} disabled={!name.trim()} onClick={() => friends.setName(name)}>
              Done
            </button>
          </div>
        </section>
      )}

      {friends.enabled && friends.name && (
        <section className={`${card} flex flex-col gap-2 p-4`}>
          <p className={`text-[13px] ${soft}`}>Your code, {friends.name}</p>
          <p className="font-mono text-[30px] font-bold tracking-[0.2em] text-[#0F6E56] dark:text-[#5DCAA5]">{friends.code ?? "······"}</p>
          {friends.code && (
            <div className="flex gap-2">
              <button type="button" className="flex items-center gap-1.5 rounded-xl bg-[#1D9E75]/12 px-3 py-2 text-[14px] font-bold text-[#0F6E56] dark:bg-[#1D9E75]/20 dark:text-[#5DCAA5]" onClick={() => void navigator.clipboard?.writeText(friends.code!)}>
                <Copy size={16} aria-hidden /> Copy
              </button>
              {"share" in navigator && (
                <button type="button" className="flex items-center gap-1.5 rounded-xl bg-[#1D9E75]/12 px-3 py-2 text-[14px] font-bold text-[#0F6E56] dark:bg-[#1D9E75]/20 dark:text-[#5DCAA5]" onClick={() => void navigator.share({ text: shareText }).catch(() => undefined)}>
                  <Share2 size={16} aria-hidden /> Share
                </button>
              )}
            </div>
          )}
          {!friends.code && <p className={`text-[13px] ${soft}`}>{friends.status === "error" ? "Can't reach the server right now." : "Preparing code…"}</p>}
        </section>
      )}

      {friends.enabled && friends.name && (
        <section className={`${card} flex flex-col gap-2 p-4`}>
          <p className="flex items-center gap-2 text-[15px] font-bold">
            <UserPlus size={18} aria-hidden className="text-[#0F6E56] dark:text-[#5DCAA5]" /> Add a friend
          </p>
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setMessage(await friends.add(code));
              setBusy(false);
              setCode("");
            }}
          >
            <input className={`${input} font-mono uppercase tracking-widest`} value={code} maxLength={6} placeholder="CODE" aria-label="Friend code" onChange={(e) => setCode(e.target.value)} />
            <button type="submit" className={primary} disabled={busy || code.trim().length !== 6}>
              Add
            </button>
          </form>
          {message && <p className={`text-[13px] ${soft}`}>{message}</p>}
        </section>
      )}

      {list.length > 0 && (
        <>
          <button type="button" onClick={() => onShow("world")} className={`${primary} flex items-center justify-center gap-2 py-3`}>
            <Globe size={18} aria-hidden /> View all islands
          </button>
          {list.length > MAX_FRIENDS_ON_MAP && (
            <p className={`text-[13px] ${soft}`}>The map shows your first {MAX_FRIENDS_ON_MAP} friends. The rest are only in this list.</p>
          )}
          <ul className="flex flex-col gap-2">
            {list.map(({ f, view }) => (
              <li key={f.id} className={`${card} flex items-center gap-3 p-3`}>
                <button type="button" onClick={() => onShow(f.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <HealthRing health={view.health} size={48} />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-bold">{f.name}</span>
                    <span className={`block text-[13px] ${soft}`}>
                      {buildingsText(view)}
                      {f.streak > 0 && ` · ${f.streak} ${f.streak === 1 ? "good day" : "good days"}`}
                    </span>
                  </span>
                </button>
                {!f.id.startsWith("test-") && (
                  <button type="button" aria-label={`Remove ${f.name}`} onClick={() => void friends.remove(f.id)} className="grid size-9 place-items-center rounded-full text-[#5E5E5E] active:bg-black/5 dark:text-[#B3B8B4] dark:active:bg-white/10">
                    <X size={18} aria-hidden />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
