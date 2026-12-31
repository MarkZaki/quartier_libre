import { useState } from 'react';
import {
  GraduationCap,
  ChevronDown,
  ChevronUp,
  Target,
  Volume2,
  Sunrise,
} from 'lucide-react';

const REGISTER_STYLES = {
  polite_bonus: {
    label: 'Polite',
    cls: 'bg-emerald-500/15 text-emerald-300',
  },
  appropriate: {
    label: 'Good',
    cls: 'bg-sky-500/15 text-sky-300',
  },
  too_informal: {
    label: 'Too Informal',
    cls: 'bg-rose-500/15 text-rose-300',
  },
  too_formal: {
    label: 'Too Formal',
    cls: 'bg-amber-500/15 text-amber-300',
  },
  unclear: {
    label: 'Unclear',
    cls: 'bg-orange-500/15 text-orange-300',
  },
  tip: {
    label: 'Tip',
    cls: 'bg-amber-500/15 text-amber-200',
  },
};

export default function CoachNoteDrawer({
  note,
  lastAudioUrl,
  day,
  activeMission,
  missionCompleted,
  tts,
  onNextDay,
}) {
  const [showMission, setShowMission] = useState(false);

  const registerMeta =
    REGISTER_STYLES[note?.registerFeedback] || REGISTER_STYLES.appropriate;

  const playUserRecording = () => {
    if (!lastAudioUrl) return;
    const audio = new Audio(lastAudioUrl);
    audio.play().catch(() => {});
  };

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#13161f] px-4 py-3">
      {/* Always-visible compact Coach Note row */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${registerMeta.cls}`}
              >
                {registerMeta.label}
              </span>

              {note?.moodDelta !== 0 && (
                <span
                  className={`font-mono text-[11px] ${
                    note.moodDelta > 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {note.moodDelta > 0 ? `+${note.moodDelta}` : note.moodDelta} mood
                </span>
              )}
              {note?.moneyDelta !== 0 && (
                <span className="font-mono text-[11px] text-amber-200">
                  {note.moneyDelta > 0
                    ? `+${note.moneyDelta.toFixed(2)}€`
                    : `${note.moneyDelta.toFixed(2)}€`}
                </span>
              )}
            </div>

            <p className="text-xs leading-relaxed text-zinc-300">
              {note?.tip}
            </p>

            {/* What the AI heard you say */}
            {note?.lastPlayerMessage && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white/[0.025] px-2.5 py-1.5 text-xs">
                <span className="text-[11px] font-medium text-zinc-400">
                  You said:
                </span>
                <span className="text-zinc-200">
                  “{note.lastPlayerMessage}”
                </span>
                {lastAudioUrl && (
                  <button
                    type="button"
                    onClick={playUserRecording}
                    className="inline-flex items-center gap-1 rounded bg-white/[0.06] px-1.5 py-0.5 text-[11px] text-zinc-300 transition-colors hover:bg-white/15 hover:text-zinc-100"
                    title="Play back your voice recording"
                  >
                    <Volume2 className="h-3 w-3" />
                    My audio
                  </button>
                )}
              </div>
            )}

            {/* Say it like a local — Natural French Rewrite */}
            {note?.naturalRewrite && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-xs">
                <span className="text-[11px] font-medium text-zinc-400">
                  Natural French:
                </span>
                <span className="font-medium text-amber-200">
                  “{note.naturalRewrite}”
                </span>
                {tts?.isSupported && (
                  <button
                    type="button"
                    onClick={() => tts.speak(note.naturalRewrite, { rate: 0.9 })}
                    className="inline-flex items-center gap-1 rounded bg-white/[0.06] px-1.5 py-0.5 text-[11px] text-zinc-200 transition-colors hover:bg-amber-500/20 hover:text-amber-200"
                    title="Hear natural phrasing"
                  >
                    <Volume2 className="h-3 w-3" />
                    Hear
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {missionCompleted && (
            <button
              type="button"
              onClick={onNextDay}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/30"
              title="Advance to the next morning with NPC memory carried over"
            >
              <Sunrise className="h-3.5 w-3.5" />
              <span>Jour {day + 1}</span>
            </button>
          )}

          {activeMission && (
            <button
              type="button"
              onClick={() => setShowMission((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.07]"
            >
              <Target className="h-3.5 w-3.5 text-amber-400" />
              <span>{missionCompleted ? 'Done' : 'Mission'}</span>
              {showMission ? (
                <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* On-demand Mission Objective & Hints */}
      {showMission && activeMission && (
        <div className="mt-3 border-t border-white/[0.07] pt-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-zinc-100">
              {activeMission.title}
            </span>
            <span className="text-[11px] text-amber-300/90">
              {activeMission.rewardText}
            </span>
          </div>
          <p className="mt-1 leading-relaxed text-zinc-400">
            {activeMission.summary}
          </p>
          {!missionCompleted && activeMission.hints?.length > 0 && (
            <ul className="mt-2 space-y-1 text-zinc-400">
              {activeMission.hints.map((hint) => (
                <li key={hint} className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-amber-400" />
                  <span>{hint}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
