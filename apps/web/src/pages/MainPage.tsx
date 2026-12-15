import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Building2, CalendarDays, Globe, Shield, Users, Wrench } from "lucide-react";
import type { SlotView } from "@offtrack/engine";
import { useSceneOverrides } from "../app/androidBridge";
import { userFrom } from "../app/route";
import { DemoBar } from "../dev/DemoBar";
import { useDemo } from "../dev/demo";
import { DevTab } from "../dev/DevTab";
import { currentSpeed, useDev } from "../dev/devStore";
import { CityScene, nightAt, sceneStateFrom } from "../scene";
import { pickLine } from "../domain/townMessages";
import { useGuard } from "../hooks/useGuard";
import { usePermissions, type Permissions } from "../hooks/usePermissions";
import { useTheme } from "../hooks/useTheme";
import { useOffTrack } from "../state/useOffTrack";
import { friendView } from "../friends/friendCity";
import { FriendsTab } from "../friends/FriendsTab";
import { useFriends } from "../friends/useFriends";
import { HealthRing } from "../ui/HealthRing";
import { card, soft } from "../ui/theme";
import { buildingsText } from "../domain/viewModels";
import { StartScreen } from "../ui/StartScreen";
import { BuildingStory } from "../ui/BuildingStory";
import { CityHud } from "../ui/CityHud";
import { EventToast } from "../ui/EventToast";
import { GuardTab } from "../ui/GuardTab";
import { RulesSheet } from "../ui/RulesSheet";
import { ServiceOffCard } from "../ui/ServiceOffCard";
import { TabBar, type TabItem } from "../ui/TabBar";
import { TodayTab } from "../ui/TodayTab";

type Tab = "city" | "today" | "friends" | "guard" | "dev";

/** Testing only: set to false (and delete `dev/`) before the launch. */
const SHOW_DEV = true;

const WAS_ON_KEY = "offtrack-was-on";

class SceneErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid h-full place-items-center bg-[#FAF8F3] p-6 text-center dark:bg-[#161A18]">
        <p className="text-[15px] font-semibold text-[#5E5E5E] dark:text-[#B3B8B4]">Orașul 3D nu s-a putut încărca. Reîncarcă pagina.</p>
      </div>
    );
  }
}

const TABS: TabItem<Tab>[] = [
  { key: "city", label: "Oraș", icon: Building2 },
  { key: "today", label: "Azi", icon: CalendarDays },
  { key: "friends", label: "Prieteni", icon: Users },
  { key: "guard", label: "Mod calm", icon: Shield },
  ...(SHOW_DEV ? [{ key: "dev" as const, label: "Dev", icon: Wrench }] : []),
];

/** The app: the city always underneath, the other tabs as sheets over it. */
export function MainPage() {
  const [tab, setTab] = useState<Tab>("city");
  const theme = useTheme();
  const guard = useGuard(() => setTab("guard"));
  const [rules, setRules] = useState(false);
  // Starting the demo takes you to the city, where it plays.
  const demoOn = useDemo() !== null;
  useEffect(() => {
    if (demoOn) (setTab("city"), setRules(false));
  }, [demoOn]);
  const userId = userFrom(location.search);
  const offTrack = useOffTrack(userId);
  const dev = useDev();
  const overrides = useSceneOverrides();
  const [selected, setSelected] = useState<number | null>(null);
  const { view, now, nextSlot } = offTrack;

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
    reelsMin: Math.round(offTrack.today.reelsSec / 60),
    night: scene.night > 0.5,
    hour: Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Bucharest" }).format(now)),
    streak: offTrack.today.streak,
    good: offTrack.today.leave + offTrack.today.calm,
    health: view.health,
    ruins: view.ruins,
  };
  const recent = useRef<string[]>([]);
  const focusRef = useRef<string | null>(null); // nobody talks while we look at friends
  const say = useCallback(() => ((tab === "city" && !focusRef.current) || tab === "dev" ? pickLine(mood.current, recent.current) : null), [tab]);
  const [talkNow, setTalkNow] = useState(0);
  useEffect(() => {
    const onTalk = () => setTalkNow((n) => n + 1);
    window.addEventListener("offtrack-talk", onTalk);
    return () => window.removeEventListener("offtrack-talk", onTalk);
  }, []);
  // The start screen: on the phone until Accessibility is on (or "Mai târziu"); the Dev tab can show a preview.
  const permissions = usePermissions();
  const [startDone, setStartDone] = useState(false);
  const [preview, setPreview] = useState<Permissions | null>(null);
  useEffect(() => {
    const onStart = () => setPreview({ accessibility: false, notifications: false });
    window.addEventListener("offtrack-start", onStart);
    return () => window.removeEventListener("offtrack-start", onStart);
  }, []);
  // Once it has been on, "off" is not a first run any more: the red card instead of the welcome screen.
  const [wasOn, setWasOn] = useState(() => localStorage.getItem(WAS_ON_KEY) === "1");
  useEffect(() => {
    if (!permissions?.accessibility) return;
    localStorage.setItem(WAS_ON_KEY, "1");
    setWasOn(true);
  }, [permissions]);
  const off = permissions !== null && !permissions.accessibility;
  const start = preview ?? (off && !startDone && !wasOn ? permissions : null);
  // Multiplayer: friends' islands around ours; `focus` is what the camera frames.
  const friends = useFriends(offTrack.view, userId, offTrack.today.streak);
  const islands = useMemo(() => friends.friends.map((f) => ({ id: f.id, name: f.name, streak: f.streak, view: friendView(f) })), [friends.friends]);
  const [focus, setFocus] = useState<string | null>(null);
  const focused = islands.find((f) => f.id === focus);
  focusRef.current = focus;
  const slot: SlotView | undefined = selected === null ? undefined : view.slots[selected];

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#FAF8F3] font-sans text-[#2C2C2C] select-none dark:bg-[#161A18] dark:text-[#F2EFE9]">
      <div className="absolute inset-0" aria-hidden={tab !== "city"} inert={tab !== "city"}>
        <SceneErrorBoundary>
          <CityScene
            view={view}
            scene={scene}
            construction={construction}
            say={say}
            talkNow={talkNow}
            onSelect={(s) => (setSelected(s.index), setFocus(null))}
            friends={islands}
            focus={focus}
            onFriend={setFocus}
            onInvite={() => setTab("friends")}
          />
        </SceneErrorBoundary>
      </div>

      {tab === "city" && (
        <>
          <CityHud offTrack={offTrack} speed={currentSpeed(dev)} night={nightAt(now) >= 1} showNext={!focused && (!slot || slot.state === "empty")} />
          <EventToast event={offTrack.event} />
          <DemoBar now={now} />
          {islands.length > 0 && !focused && (
            <button
              type="button"
              onClick={() => setFocus(focus === "world" ? null : "world")}
              aria-label={focus === "world" ? "Înapoi la orașul meu" : "Vezi insulele prietenilor"}
              className={`${card} absolute bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+4.75rem)] left-4 z-10 flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold active:scale-95`}
            >
              {focus === "world" ? <ArrowLeft size={16} aria-hidden /> : <Globe size={16} aria-hidden className="text-[#0F6E56] dark:text-[#5DCAA5]" />}
              {focus === "world" ? "Acasă" : "Prieteni"}
            </button>
          )}
          {focused && (
            <section aria-label={`Orașul lui ${focused.name}`} className={`${card} absolute inset-x-3 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+4.75rem)] z-20 mx-auto flex max-w-md items-center gap-3 p-3`}>
              <HealthRing health={focused.view.health} size={52} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold">Orașul lui {focused.name}</p>
                <p className={`text-[13px] ${soft}`}>
                  {buildingsText(focused.view)}
                  {focused.streak > 0 && ` · ${focused.streak} ${focused.streak === 1 ? "zi bună" : "zile bune"} la rând`}
                </p>
              </div>
              <button type="button" onClick={() => setFocus(null)} className="flex min-h-11 items-center gap-1 rounded-xl bg-[#1D9E75]/12 px-3 py-2 text-[14px] font-bold text-[#0F6E56] dark:bg-[#1D9E75]/20 dark:text-[#5DCAA5]">
                <ArrowLeft size={16} aria-hidden /> Acasă
              </button>
            </section>
          )}
          {slot && slot.state !== "empty" && (
            <BuildingStory slot={slot} story={offTrack.stories.get(slot.index)} now={now} onClose={() => setSelected(null)} />
          )}
        </>
      )}

      {tab !== "city" && (
        <main key={tab} className="absolute inset-0 z-30 overflow-y-auto bg-[#F3F0E8] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-28 dark:bg-[#161A18]">
          <div className="mx-auto max-w-md">
            {tab === "today" && <TodayTab offTrack={offTrack} onRules={() => setRules(true)} theme={theme} />}
            {tab === "friends" && <FriendsTab friends={friends} onShow={(id) => (setFocus(id), setTab("city"))} />}
            {tab === "guard" && <GuardTab guard={guard} onPhone={offTrack.onPhone} />}
            {tab === "dev" && <DevTab offTrack={offTrack} guard={guard} />}
          </div>
        </main>
      )}

      {rules && <RulesSheet offTrack={offTrack} speed={currentSpeed(dev)} onClose={() => setRules(false)} />}

      {off && !start && <ServiceOffCard onOpen={() => window.AndroidBridge?.openSettings?.("accessibility")} />}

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
