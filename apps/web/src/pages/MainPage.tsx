import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Building2, CalendarDays, Compass, Wrench } from "lucide-react";
import type { SlotView } from "@busola/engine";
import { useSceneOverrides } from "../app/androidBridge";
import { userFrom } from "../app/route";
import { DevTab } from "../dev/DevTab";
import { currentSpeed, useDev } from "../dev/devStore";
import { CityScene, nightAt, sceneStateFrom } from "../scene";
import { pickLine } from "../domain/townMessages";
import { useGuard } from "../hooks/useGuard";
import { usePermissions, type Permissions } from "../hooks/usePermissions";
import { useBusola } from "../state/useBusola";
import { StartScreen } from "../ui/StartScreen";
import { BuildingStory } from "../ui/BuildingStory";
import { CityHud } from "../ui/CityHud";
import { EventToast } from "../ui/EventToast";
import { GuideTab } from "../ui/GuideTab";
import { TabBar, type TabItem } from "../ui/TabBar";
import { TodayTab } from "../ui/TodayTab";

type Tab = "city" | "today" | "guide" | "dev";

/** Testing only: set to false (and delete `dev/`) before the launch. */
const SHOW_DEV = true;

const TABS: TabItem<Tab>[] = [
  { key: "city", label: "Oraș", icon: Building2 },
  { key: "today", label: "Azi", icon: CalendarDays },
  { key: "guide", label: "Busola", icon: Compass },
  ...(SHOW_DEV ? [{ key: "dev" as const, label: "Dev", icon: Wrench }] : []),
];

/** The app: the city always underneath, the other tabs as sheets over it. */
export function MainPage() {
  const [tab, setTab] = useState<Tab>("city");
  const guard = useGuard(() => setTab("guide"));
  const busola = useBusola(userFrom(location.search));
  const dev = useDev();
  const overrides = useSceneOverrides();
  const [selected, setSelected] = useState<number | null>(null);
  const { view, now, nextSlot } = busola;

  const scene = useMemo(() => {
    const derived = { ...sceneStateFrom(view, now), ...overrides };
    return dev.sky === "auto" ? derived : { ...derived, night: dev.sky === "night" ? 1 : 0 };
  }, [view, now, overrides, dev.sky]);
  const construction = useMemo(
    () => (nextSlot === null ? null : { index: nextSlot, progress: view.decisions_progress }),
    [nextSlot, view.decisions_progress],
  );
  // What the townsfolk say follows today's numbers; read through a ref so the scene keeps one stable callback.
  const mood = useRef({ reelsMin: 0, night: false, hour: 12, streak: 0, good: 0, health: 100, ruins: 0 });
  mood.current = {
    reelsMin: Math.round(busola.today.reelsSec / 60),
    night: scene.night > 0.5,
    hour: Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Bucharest" }).format(now)),
    streak: busola.today.streak,
    good: busola.today.leave + busola.today.calm,
    health: view.health,
    ruins: view.ruins,
  };
  const recent = useRef<string[]>([]);
  const say = useCallback(() => (tab === "city" || tab === "dev" ? pickLine(mood.current, recent.current) : null), [tab]);
  const [talkNow, setTalkNow] = useState(0);
  useEffect(() => {
    const onTalk = () => setTalkNow((n) => n + 1);
    window.addEventListener("busola-talk", onTalk);
    return () => window.removeEventListener("busola-talk", onTalk);
  }, []);
  // The start screen: on the phone until Accessibility is on (or "Mai târziu"); the Dev tab can show a preview.
  const permissions = usePermissions();
  const [startDone, setStartDone] = useState(false);
  const [preview, setPreview] = useState<Permissions | null>(null);
  useEffect(() => {
    const onStart = () => setPreview({ accessibility: false, notifications: false });
    window.addEventListener("busola-start", onStart);
    return () => window.removeEventListener("busola-start", onStart);
  }, []);
  const start = preview ?? (permissions && !startDone && !permissions.accessibility ? permissions : null);
  const slot: SlotView | undefined = selected === null ? undefined : view.slots[selected];

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#FAF8F3] font-sans text-[#2C2C2C] select-none">
      <div className="absolute inset-0" aria-hidden={tab !== "city"}>
        <CityScene view={view} scene={scene} construction={construction} say={say} talkNow={talkNow} onSelect={(s) => setSelected(s.index)} />
      </div>

      {tab === "city" && (
        <>
          <CityHud busola={busola} speed={currentSpeed(dev)} night={nightAt(now) >= 1} showNext={!slot || slot.state === "empty"} />
          <EventToast event={busola.event} />
          {slot && slot.state !== "empty" && (
            <BuildingStory slot={slot} story={busola.stories.get(slot.index)} now={now} onClose={() => setSelected(null)} />
          )}
        </>
      )}

      {tab !== "city" && (
        <main key={tab} className="absolute inset-0 z-30 overflow-y-auto bg-[#F3F0E8] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-28">
          <div className="mx-auto max-w-md">
            {tab === "today" && <TodayTab busola={busola} />}
            {tab === "guide" && <GuideTab busola={busola} speed={currentSpeed(dev)} guard={guard} />}
            {tab === "dev" && <DevTab busola={busola} />}
          </div>
        </main>
      )}

      <TabBar tabs={TABS} active={tab} onChange={(t) => (setTab(t), setSelected(null))} />

      {start && (
        <StartScreen
          permissions={start}
          onOpen={(which) =>
            preview ? setPreview({ ...preview, [which]: true }) : window.AndroidBridge?.openSettings?.(which)
          }
          onDone={() => (setPreview(null), setStartDone(true))}
        />
      )}
    </div>
  );
}
