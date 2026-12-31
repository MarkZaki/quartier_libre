import { useState } from 'react';
import {
  Clock,
  Coins,
  Zap,
  Headphones,
  MapPin,
  RotateCcw,
  CheckCircle2,
  Download,
} from 'lucide-react';
import { formatGameTime } from '../hooks/useGameState';

export default function HudBar({
  state,
  activeLocation,
  activeMission,
  demoMode,
  pwa,
  onOpenMap,
  onReset,
}) {
  const [showIosHint, setShowIosHint] = useState(false);
  const missionDone =
    activeMission && state.completedMissions.includes(activeMission.id);

  return (
    <header className="safe-top sticky top-0 z-30 border-b border-white/[0.07] bg-[#0c0e13]/95 px-4 py-2.5 backdrop-blur-md">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2.5">
        {/* Left: Brand + Map Drawer Trigger */}
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-semibold tracking-tight text-zinc-100">
            Quartier Libre
          </span>

          <button
            type="button"
            onClick={onOpenMap}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-400/40 hover:bg-white/[0.07]"
          >
            <MapPin className="h-3.5 w-3.5 text-amber-400" />
            <span>{activeLocation?.name || 'Map'}</span>
          </button>

          {demoMode && (
            <span
              className="hidden rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300/90 sm:inline"
              title="Running in local Demo Mode. Add VITE_LLM_API_KEY in .env for live LLM."
            >
              Demo
            </span>
          )}
        </div>

        {/* Center: Clean Numeric Telemetry */}
        <div className="flex items-center gap-3 font-mono text-xs text-zinc-300">
          <span className="inline-flex items-center gap-1 tabular-nums" title="In-game time">
            <Clock className="h-3.5 w-3.5 text-zinc-500" />
            {formatGameTime(state.timeMinutes)}
          </span>
          <span
            className="inline-flex items-center gap-1 text-emerald-300 tabular-nums"
            title="Euros"
          >
            <Coins className="h-3.5 w-3.5 text-emerald-400/80" />
            {state.euros.toFixed(2)}€
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums" title="Energy">
            <Zap className="h-3.5 w-3.5 text-sky-400/80" />
            {state.energy}
          </span>
          <span
            className="inline-flex items-center gap-1 text-amber-200 tabular-nums"
            title="Blindfold Listening Streak"
          >
            <Headphones className="h-3.5 w-3.5 text-amber-400/80" />
            {state.listeningStreak}
          </span>
        </div>

        {/* Right: Mission Done + Install + Reset */}
        <div className="flex items-center gap-1.5">
          {missionDone && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Done
            </span>
          )}

          {pwa?.canPromptInstall && (
            <button
              type="button"
              onClick={() => pwa.promptInstall()}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/25"
            >
              <Download className="h-3.5 w-3.5" />
              Install
            </button>
          )}

          {!pwa?.canPromptInstall && pwa?.isIosInstallable && (
            <button
              type="button"
              onClick={() => setShowIosHint((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/20"
            >
              <Download className="h-3.5 w-3.5" />
              Install
            </button>
          )}

          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-400 transition-colors hover:border-white/20 hover:text-zinc-100"
            title="Reset saved progress"
            aria-label="Reset saved progress"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {showIosHint && (
        <div className="mx-auto mt-2 max-w-3xl rounded-lg border border-amber-500/30 bg-zinc-950 px-3 py-2 text-xs text-amber-200">
          On iPhone/iPad Safari: tap <strong>Share</strong>, then{' '}
          <strong>Add to Home Screen</strong>.
        </div>
      )}
    </header>
  );
}
