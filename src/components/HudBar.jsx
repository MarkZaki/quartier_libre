import { useState } from 'react';
import {
  Clock,
  Coins,
  Zap,
  Headphones,
  MapPin,
  Bookmark,
  BookOpen,
  RotateCcw,
  Download,
} from 'lucide-react';
import { formatGameTime } from '../hooks/useGameState';

export default function HudBar({
  state,
  activeLocation,
  engineMode,
  pwa,
  showPrep,
  hasLesson,
  onTogglePrep,
  onOpenMap,
  onOpenPhrasebook,
  onReset,
}) {
  const [showIosHint, setShowIosHint] = useState(false);
  const isLive = engineMode !== 'demo';

  return (
    <header className="safe-top sticky top-0 z-30 border-b border-white/[0.07] bg-[#0c0e13]/95 px-4 py-2.5 backdrop-blur-md">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2.5">
        {/* Left: Brand + Day + Map Trigger */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold tracking-tight text-zinc-100">
            Quartier Libre
          </span>
          <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
            J{state.day}
          </span>

          <button
            type="button"
            onClick={onOpenMap}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-400/40 hover:bg-white/[0.07]"
          >
            <MapPin className="h-3.5 w-3.5 text-amber-400" />
            <span>{activeLocation?.name || 'Map'}</span>
          </button>

          <span
            className={`hidden rounded px-1.5 py-0.5 text-[10px] font-medium sm:inline ${
              isLive
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-amber-500/10 text-amber-300/90'
            }`}
            title={
              isLive
                ? `Connected to live LLM (${engineMode})`
                : 'Running in local Demo Mode. Add GEMINI_API_KEY in Vercel or VITE_GEMINI_API_KEY in .env.'
            }
          >
            {isLive ? 'Gemini' : 'Demo'}
          </span>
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

        {/* Right: Prep + Carnet + Install + Reset */}
        <div className="flex items-center gap-1.5">
          {hasLesson && (
            <button
              type="button"
              onClick={onTogglePrep}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                showPrep
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'border-white/10 bg-white/[0.03] text-zinc-200 hover:border-amber-400/40 hover:bg-white/[0.07]'
              }`}
              title="Open Pre-Scene French Tutor (key words, examples, etiquette)"
            >
              <BookOpen className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Prep</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPhrasebook}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-400/40 hover:bg-white/[0.07]"
            title="Open saved French phrases (Carnet)"
          >
            <Bookmark className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">Carnet</span>
            {state.savedPhrases?.length > 0 && (
              <span className="font-mono text-[10px] text-amber-300">
                {state.savedPhrases.length}
              </span>
            )}
          </button>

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
