import { useState } from 'react';
import {
  GraduationCap,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

const REGISTER_STYLES = {
  polite_bonus: {
    label: 'Polite Bonus',
    cls: 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300',
  },
  appropriate: {
    label: 'Good Register',
    cls: 'border-sky-500/40 bg-sky-950/60 text-sky-300',
  },
  too_informal: {
    label: 'Too Informal',
    cls: 'border-rose-500/40 bg-rose-950/60 text-rose-300',
  },
  too_formal: {
    label: 'Too Formal',
    cls: 'border-amber-500/40 bg-amber-950/60 text-amber-300',
  },
  unclear: {
    label: 'Unclear Phrasing',
    cls: 'border-orange-500/40 bg-orange-950/60 text-orange-300',
  },
  tip: {
    label: 'Briefing',
    cls: 'border-amber-500/40 bg-amber-950/50 text-amber-200',
  },
};

export default function CoachNoteDrawer({ note, activeMission, missionCompleted }) {
  const [isOpen, setIsOpen] = useState(true);

  const registerMeta =
    REGISTER_STYLES[note?.registerFeedback] || REGISTER_STYLES.appropriate;

  return (
    <section className="hud-panel overflow-hidden rounded-xl border border-amber-500/20">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-zinc-900/50"
      >
        <div className="flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-amber-400" />
          <span className="font-mono text-xs font-semibold tracking-[0.18em] text-zinc-200 uppercase">
            Coach Note
          </span>
          <span
            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${registerMeta.cls}`}
          >
            {registerMeta.label}
          </span>
        </div>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 text-zinc-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-zinc-400" />
        )}
      </button>

      {isOpen && (
        <div className="space-y-3 border-t border-zinc-800/80 px-4 py-3.5 text-xs">
          {/* Latest 1-sentence tip */}
          <div className="flex items-start gap-2.5">
            {note?.registerFeedback === 'too_informal' ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            ) : note?.registerFeedback === 'polite_bonus' ? (
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            )}
            <p className="leading-relaxed text-zinc-200">{note?.tip}</p>
          </div>

          {/* Turn Deltas */}
          {(note?.moodDelta !== 0 ||
            note?.moneyDelta !== 0 ||
            note?.energyDelta !== 0) && (
            <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
              {note.moodDelta !== 0 && (
                <span
                  className={`rounded px-2 py-0.5 ${
                    note.moodDelta > 0
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  Mood {note.moodDelta > 0 ? `+${note.moodDelta}` : note.moodDelta}
                </span>
              )}
              {note.moneyDelta !== 0 && (
                <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-200">
                  {note.moneyDelta > 0
                    ? `+${note.moneyDelta.toFixed(2)} €`
                    : `${note.moneyDelta.toFixed(2)} €`}
                </span>
              )}
              {note.energyDelta !== 0 && (
                <span
                  className={`rounded px-2 py-0.5 ${
                    note.energyDelta > 0
                      ? 'bg-sky-500/15 text-sky-300'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  Energy{' '}
                  {note.energyDelta > 0
                    ? `+${note.energyDelta}`
                    : note.energyDelta}
                </span>
              )}
            </div>
          )}

          {/* Active Mission Hints */}
          {activeMission && (
            <div className="rounded-lg border border-zinc-800/90 bg-zinc-950/70 p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold tracking-wider text-amber-300/90 uppercase">
                  {missionCompleted ? 'Mission Accomplished' : 'Current Objective'}
                </span>
                <span className="font-mono text-[10px] text-zinc-500">
                  {activeMission.rewardText}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-zinc-300">
                {activeMission.summary}
              </p>
              {!missionCompleted && activeMission.hints?.length > 0 && (
                <ul className="mt-2 space-y-1 border-t border-zinc-800/80 pt-2 text-[11px] text-zinc-400">
                  {activeMission.hints.map((hint) => (
                    <li key={hint} className="flex items-center gap-1.5">
                      <span className="h-1 w-1 rounded-full bg-amber-400/80" />
                      <span>{hint}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
