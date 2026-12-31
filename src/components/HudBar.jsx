import { useState } from 'react';
import {
  Clock,
  Coins,
  Zap,
  Headphones,
  Target,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Download,
} from 'lucide-react';
import { formatGameTime } from '../hooks/useGameState';

export default function HudBar({
  state,
  activeMission,
  demoMode,
  pwa,
  onReset,
}) {
  const [showIosHint, setShowIosHint] = useState(false);
  const missionDone =
    activeMission && state.completedMissions.includes(activeMission.id);

  return (
    <header className="hud-panel safe-top sticky top-0 z-30 border-b border-amber-500/20 px-4 py-2.5 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        {/* Brand & Day */}
        <div className="flex items-center gap-3">
          <div className="hud-slash bg-amber-500 px-3 py-1 text-xs font-bold tracking-[0.2em] text-zinc-950 uppercase">
            Quartier Libre
          </div>
          <div className="flex items-center gap-2 font-mono text-xs text-zinc-400">
            <span className="rounded border border-zinc-700/80 bg-zinc-900/90 px-2 py-0.5 text-zinc-200">
              JOUR {state.day}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] ${
                demoMode
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              }`}
              title={
                demoMode
                  ? 'Running in built-in Mock/Demo Mode (add VITE_LLM_API_KEY in .env for live LLM)'
                  : 'Connected to live LLM endpoint'
              }
            >
              <Sparkles className="h-3 w-3" />
              {demoMode ? 'DEMO ENGINE' : 'LIVE LLM'}
            </span>
          </div>
        </div>

        {/* Core Telemetry Stats */}
        <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
          {/* Time */}
          <div className="flex items-center gap-1.5 rounded border border-zinc-800 bg-zinc-950/80 px-2.5 py-1.5 text-zinc-200">
            <Clock className="h-3.5 w-3.5 text-amber-400" />
            <span className="tabular-nums font-semibold">
              {formatGameTime(state.timeMinutes)}
            </span>
          </div>

          {/* Euros */}
          <div className="flex items-center gap-1.5 rounded border border-zinc-800 bg-zinc-950/80 px-2.5 py-1.5 text-emerald-300">
            <Coins className="h-3.5 w-3.5 text-emerald-400" />
            <span className="tabular-nums font-semibold">
              {state.euros.toFixed(2)} €
            </span>
          </div>

          {/* Energy */}
          <div className="flex items-center gap-2 rounded border border-zinc-800 bg-zinc-950/80 px-2.5 py-1.5">
            <Zap className="h-3.5 w-3.5 text-sky-400" />
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-300"
                style={{ width: `${state.energy}%` }}
              />
            </div>
            <span className="tabular-nums text-zinc-300">{state.energy}</span>
          </div>

          {/* Listening Streak */}
          <div
            className="flex items-center gap-1.5 rounded border border-zinc-800 bg-zinc-950/80 px-2.5 py-1.5 text-amber-200"
            title="Blindfold Listening Streak — reply without revealing French to build your streak"
          >
            <Headphones className="h-3.5 w-3.5 text-amber-400" />
            <span className="tabular-nums font-semibold">
              {state.listeningStreak}
            </span>
          </div>
        </div>

        {/* Mission Badge & Reset */}
        <div className="flex items-center gap-2">
          {activeMission && (
            <div
              className={`flex items-center gap-2 rounded border px-3 py-1.5 text-xs ${
                missionDone
                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                  : 'border-amber-500/30 bg-amber-950/25 text-amber-100'
              }`}
            >
              {missionDone ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <Target className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              )}
              <span className="font-medium tracking-wide">
                {missionDone ? 'Mission Complete: ' : 'Mission: '}
                <strong className="font-semibold">{activeMission.title}</strong>
              </span>
            </div>
          )}

          {pwa?.canPromptInstall && (
            <button
              type="button"
              onClick={() => pwa.promptInstall()}
              className="inline-flex items-center gap-1.5 rounded border border-amber-500/50 bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
              title="Install Quartier Libre as an app on your device"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Install</span>
            </button>
          )}

          {!pwa?.canPromptInstall && pwa?.isIosInstallable && (
            <button
              type="button"
              onClick={() => setShowIosHint((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
              title="How to install on iPhone/iPad"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Install</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900/90 px-2.5 py-1.5 text-xs text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-100"
            title="Reset saved progress"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {showIosHint && (
        <div className="mx-auto mt-2 max-w-7xl rounded-lg border border-amber-500/30 bg-zinc-950/90 px-3 py-2 font-mono text-[11px] text-amber-200">
          On iPhone/iPad Safari: tap the <strong>Share</strong> icon, then choose{' '}
          <strong>Add to Home Screen</strong> to install Quartier Libre.
        </div>
      )}
    </header>
  );
}
