import { Pause, Play, RotateCcw, Settings, Volume2, VolumeX, Wind, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGameStore } from "@/game/store";
import { COURSE_ORDER } from "@/game/courses";
import { formatTime } from "@/game/noise";
import { patchSave } from "@/game/save";
import type { CourseId, Medal } from "@/game/types";
import { cn } from "@/lib/utils";

const COURSE_COPY: Record<
  CourseId,
  { name: string; blurb: string; par: number }
> = {
  rim: { name: "Rim Circuit", blurb: "A clean lap along the inner rim. Learn the bank.", par: 42 },
  bowl: { name: "Ash Descent", blurb: "Dive the bowl, skim the heat, climb the far wall.", par: 48 },
  spire: { name: "Needle Field", blurb: "Thread basalt needles on the outer shoulder.", par: 44 },
  helix: { name: "Helios Coil", blurb: "A descending spiral, then a thermal punch to the sun gate.", par: 52 },
  free: { name: "Free Soar", blurb: "No gates. Ride thermals, chase the rim, stay aloft.", par: 0 },
};

const MEDAL_LABEL: Record<Medal, string> = {
  none: "",
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
  sun: "Sun",
};

function api() {
  return window.__caldera;
}

export function GameOverlay() {
  const phase = useGameStore((s) => s.phase);
  const showSettings = useGameStore((s) => s.showSettings);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {phase === "title" && <TitleScreen />}
      {phase === "playing" && <Hud />}
      {phase === "paused" && <PauseScreen />}
      {phase === "crash" && <CrashScreen />}
      {phase === "finish" && <FinishScreen />}
      {showSettings && <SettingsSheet />}
    </div>
  );
}

function TitleScreen() {
  const unlocked = useGameStore((s) => s.unlocked);
  const best = useGameStore((s) => s.best);
  const medals = useGameStore((s) => s.medals);
  const setShowSettings = useGameStore((s) => s.setShowSettings);
  const isCoarse = useGameStore((s) => s.isCoarse);
  const totalDistance = useGameStore((s) => s.totalDistance);

  return (
    <div className="pointer-events-auto flex h-full flex-col overflow-y-auto px-5 py-6 sm:px-10">
      <div className="stagger-in mt-auto max-w-xl pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:my-auto">
        <p className="text-xs font-medium uppercase tracking-[0.28em] text-muted">Thermal soaring</p>
        <h1 className="font-display mt-2 text-5xl font-medium leading-tight tracking-[-0.03em] text-fg sm:text-7xl">
          Caldera
        </h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
          Thread the rim of a volcanic bowl. Dive for speed, bank to turn, ride the heat back to the sky.
        </p>
        <p className="mt-4 text-xs text-faint">
          {isCoarse
            ? "Left stick pitch and bank · Flare on the right"
            : "W pull up · S dive · A/D bank · Space flare"}
        </p>
        <div className="mt-6 grid gap-2">
          {COURSE_ORDER.map((id) => {
            const meta = COURSE_COPY[id];
            const open = unlocked.includes(id);
            return (
              <button
                key={id}
                disabled={!open}
                onClick={() => open && api()?.startCourse(id)}
                className={cn(
                  "flex items-center justify-between gap-4 rounded-lg border px-4 py-2.5 text-left transition-colors duration-150",
                  open
                    ? "border-border bg-surface/80 hover:bg-surface-2"
                    : "cursor-not-allowed border-border/50 bg-bg/50 opacity-45",
                )}
              >
                <span>
                  <span className="block text-sm font-medium text-fg">{meta.name}</span>
                  <span className="mt-0.5 block text-xs text-muted">{open ? meta.blurb : "Earn a medal to unlock"}</span>
                </span>
                <span className="shrink-0 text-right font-medium tabular-nums text-xs text-muted">
                  {medals[id] && medals[id] !== "none" ? MEDAL_LABEL[medals[id]!] : ""}
                  <span className="mt-0.5 block text-faint">{formatTime(best[id] ?? 0)}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setShowSettings(true)}>
            <Settings className="size-4" />
            Settings
          </Button>
          <span className="text-xs text-faint tabular-nums">
            {Math.round(totalDistance / 1000)} km flown
          </span>
        </div>
      </div>
    </div>
  );
}

function Hud() {
  const time = useGameStore((s) => s.time);
  const speed = useGameStore((s) => s.speed);
  const agl = useGameStore((s) => s.agl);
  const lift = useGameStore((s) => s.lift);
  const inThermal = useGameStore((s) => s.inThermal);
  const ringsDone = useGameStore((s) => s.ringsDone);
  const ringsTotal = useGameStore((s) => s.ringsTotal);
  const combo = useGameStore((s) => s.combo);
  const hint = useGameStore((s) => s.hint);
  const nearTerrain = useGameStore((s) => s.nearTerrain);
  const isCoarse = useGameStore((s) => s.isCoarse);

  return (
    <>
      <div className="pointer-events-none absolute top-4 left-0 right-0 flex flex-col items-center gap-1 px-4">
        <div className="hud-shadow font-display text-3xl tabular-nums tracking-tight text-fg sm:text-4xl">
          {formatTime(time)}
        </div>
        {ringsTotal > 0 && (
          <div className="hud-shadow text-xs font-medium uppercase tracking-[0.18em] text-muted">
            Gate {Math.min(ringsDone + 1, ringsTotal)} / {ringsTotal}
          </div>
        )}
        {combo > 1 && (
          <div className="hud-shadow text-xs font-medium tracking-wide text-accent">Chain {combo}</div>
        )}
      </div>

      <div className="pointer-events-none absolute top-4 left-4 flex flex-col gap-1">
        <Stat label="Speed" value={`${Math.round(speed * 3.6)} km/h`} />
        <Stat label="AGL" value={`${Math.max(0, agl).toFixed(0)} m`} warn={nearTerrain} />
        <Stat
          label="Lift"
          value={inThermal ? `+${lift.toFixed(0)}` : "—"}
          heat={inThermal}
        />
      </div>

      {hint && (
        <div className="pointer-events-none absolute bottom-8 left-1/2 hidden -translate-x-1/2 text-xs text-muted hud-shadow sm:block">
          {hint}
        </div>
      )}

      {nearTerrain && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 text-xs font-medium uppercase tracking-[0.2em] text-heat hud-shadow">
          Terrain
        </div>
      )}

      <button
        className="pointer-events-auto absolute top-3 right-3 flex size-11 items-center justify-center rounded-md border border-border bg-bg/70 text-fg"
        onClick={() => api()?.pauseToggle()}
        aria-label="Pause"
        style={{ top: isCoarse ? 12 : 12 }}
      >
        <Pause className="size-4" />
      </button>
    </>
  );
}

function Stat({
  label,
  value,
  warn,
  heat,
}: {
  label: string;
  value: string;
  warn?: boolean;
  heat?: boolean;
}) {
  return (
    <div className="hud-shadow">
      <div className="text-[10px] uppercase tracking-[0.18em] text-faint">{label}</div>
      <div
        className={cn(
          "text-sm font-medium tabular-nums",
          warn ? "text-heat" : heat ? "text-lift" : "text-fg",
        )}
      >
        {value}
      </div>
    </div>
  );
}

function PauseScreen() {
  return (
    <div className="flex h-full items-center justify-center px-6">
      <div className="pointer-events-auto panel w-full max-w-sm rounded-xl p-6">
        <h2 className="font-display text-3xl font-medium tracking-tight">Paused</h2>
        <p className="mt-2 text-sm text-muted">The caldera holds. Resume when the wind feels right.</p>
        <div className="mt-6 flex flex-col gap-2">
          <Button onClick={() => api()?.pauseToggle()}>
            <Play className="size-4" />
            Resume
          </Button>
          <Button variant="secondary" onClick={() => api()?.retry()}>
            <RotateCcw className="size-4" />
            Restart
          </Button>
          <Button variant="ghost" onClick={() => api()?.toTitle()}>
            Courses
          </Button>
          <Button variant="ghost" onClick={() => useGameStore.getState().setShowSettings(true)}>
            <Settings className="size-4" />
            Settings
          </Button>
        </div>
      </div>
    </div>
  );
}

function CrashScreen() {
  return (
    <div className="flex h-full items-center justify-center px-6">
      <div className="pointer-events-auto panel w-full max-w-sm rounded-xl p-6">
        <h2 className="font-display text-3xl font-medium tracking-tight">Down</h2>
        <p className="mt-2 text-sm text-muted">The rim is unforgiving. Launch again from the last line.</p>
        <div className="mt-6 flex flex-col gap-2">
          <Button onClick={() => api()?.retry()}>
            <RotateCcw className="size-4" />
            Launch again
          </Button>
          <Button variant="secondary" onClick={() => api()?.toTitle()}>
            Courses
          </Button>
        </div>
      </div>
    </div>
  );
}

function FinishScreen() {
  const lastTime = useGameStore((s) => s.lastTime);
  const bestTime = useGameStore((s) => s.bestTime);
  const medal = useGameStore((s) => s.medal);
  const courseId = useGameStore((s) => s.courseId);
  const maxSpeed = useGameStore((s) => s.maxSpeed);
  const distance = useGameStore((s) => s.distance);
  const unlocked = useGameStore((s) => s.unlocked);

  const next = nextCourse(courseId, unlocked);

  return (
    <div className="flex h-full items-center justify-center px-6">
      <div className="pointer-events-auto panel w-full max-w-sm rounded-xl p-6">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted">
          {medal !== "none" ? MEDAL_LABEL[medal] : "Finished"}
        </p>
        <h2 className="font-display mt-1 text-3xl font-medium tracking-tight">On the wind</h2>
        <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <Fact label="Time" value={formatTime(lastTime)} />
          <Fact label="Best" value={formatTime(bestTime)} />
          <Fact label="Peak" value={`${Math.round(maxSpeed * 3.6)} km/h`} />
          <Fact label="Path" value={`${(distance / 1000).toFixed(1)} km`} />
        </div>
        <div className="mt-6 flex flex-col gap-2">
          {next && (
            <Button onClick={() => api()?.startCourse(next)}>
              Next · {COURSE_COPY[next].name}
            </Button>
          )}
          <Button variant={next ? "secondary" : "primary"} onClick={() => api()?.retry()}>
            <RotateCcw className="size-4" />
            Fly again
          </Button>
          <Button variant="ghost" onClick={() => api()?.toTitle()}>
            Courses
          </Button>
        </div>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.16em] text-faint">{label}</div>
      <div className="mt-0.5 font-medium tabular-nums text-fg">{value}</div>
    </div>
  );
}

function nextCourse(id: CourseId, unlocked: CourseId[]): CourseId | null {
  const order: CourseId[] = ["rim", "bowl", "spire", "helix"];
  const i = order.indexOf(id);
  if (i < 0) return null;
  const n = order[i + 1];
  if (n && unlocked.includes(n)) return n;
  return null;
}

function SettingsSheet() {
  const settings = useGameStore((s) => s.settings);
  const setSettings = useGameStore((s) => s.setSettings);
  const setShow = useGameStore((s) => s.setShowSettings);

  function commit(partial: Partial<typeof settings>) {
    const next = { ...settings, ...partial };
    setSettings(partial);
    patchSave({ settings: next });
    api()?.applySettings();
  }

  return (
    <div className="pointer-events-auto absolute inset-0 flex items-end justify-center bg-bg/50 sm:items-center">
      <div className="pointer-events-auto panel w-full max-w-md rounded-t-xl p-6 sm:rounded-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-medium">Settings</h2>
          <button
            className="flex size-11 items-center justify-center rounded-md text-fg"
            onClick={() => setShow(false)}
            aria-label="Close settings"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="mt-5 space-y-5">
          <label className="flex items-center justify-between gap-4 text-sm">
            <span className="flex items-center gap-2">
              {settings.muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              Mute
            </span>
            <input
              type="checkbox"
              checked={settings.muted}
              onChange={(e) => commit({ muted: e.target.checked })}
              className="size-5 accent-accent"
            />
          </label>
          <label className="block text-sm">
            <span className="text-muted">Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={settings.master}
              onChange={(e) => commit({ master: Number(e.target.value) })}
              className="mt-2 w-full accent-accent"
            />
          </label>
          <label className="flex items-center justify-between gap-4 text-sm">
            <span>Camera shake</span>
            <input
              type="checkbox"
              checked={settings.shake}
              onChange={(e) => commit({ shake: e.target.checked })}
              className="size-5 accent-accent"
            />
          </label>
          <label className="flex items-center justify-between gap-4 text-sm">
            <span className="flex items-center gap-2">
              <Wind className="size-4" />
              Bloom
            </span>
            <input
              type="checkbox"
              checked={settings.bloom}
              onChange={(e) => commit({ bloom: e.target.checked })}
              className="size-5 accent-accent"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
