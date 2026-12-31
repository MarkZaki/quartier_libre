import { useState } from 'react';
import {
  BookOpen,
  Volume2,
  Bookmark,
  BookmarkCheck,
  MessageSquare,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

export default function TutorPrepCard({
  lesson,
  locationName,
  npcId,
  tts,
  savedPhrases = [],
  onToggleSavePhrase,
  onStartConversation,
}) {
  const [tab, setTab] = useState('vocab'); // 'vocab' | 'examples' | 'rules'

  if (!lesson) return null;

  const isSaved = (phrase) =>
    savedPhrases.some((p) => p.phrase.toLowerCase() === phrase.toLowerCase());

  return (
    <section className="hud-panel flex flex-col gap-4 rounded-xl p-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-3.5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Pre-Scene French Tutor</span>
          </div>
          <h2 className="mt-1 text-lg font-semibold text-zinc-100">
            {lesson.title}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">{lesson.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onStartConversation}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
        >
          <span>Start Talking</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Study Tabs */}
      <div className="inline-flex w-fit rounded-lg border border-white/10 bg-[#0d1017] p-0.5 text-xs">
        <button
          type="button"
          onClick={() => setTab('vocab')}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
            tab === 'vocab'
              ? 'bg-white/10 text-zinc-100'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Key Words ({lesson.vocab.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('examples')}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
            tab === 'examples'
              ? 'bg-white/10 text-zinc-100'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Examples ({lesson.examples.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('rules')}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
            tab === 'rules'
              ? 'bg-white/10 text-zinc-100'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Etiquette
        </button>
      </div>

      {/* TAB 1: Vocabulary */}
      {tab === 'vocab' && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {lesson.vocab.map((item) => {
            const saved = isSaved(item.french);
            return (
              <div
                key={item.french}
                className="flex flex-col justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0d1017] p-3.5"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-amber-200">
                      {item.french}
                    </span>
                    <span className="text-xs text-zinc-300">{item.english}</span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                    /{item.pronunciation}/
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {item.note}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {tts.isSupported && (
                    <button
                      type="button"
                      onClick={() =>
                        tts.speak(item.french, { rate: 0.85, npcId })
                      }
                      className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 transition-colors hover:bg-amber-500/25"
                    >
                      <Volume2 className="h-3 w-3" />
                      Hear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onToggleSavePhrase?.({
                        phrase: item.french,
                        meaning: item.english,
                        note: item.note,
                      })
                    }
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      saved
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-white/[0.05] text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {saved ? (
                      <>
                        <BookmarkCheck className="h-3 w-3" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3 w-3" />
                        Save
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: Example Sentences */}
      {tab === 'examples' && (
        <div className="space-y-2.5">
          {lesson.examples.map((ex) => (
            <div
              key={ex.label}
              className="rounded-xl border border-white/[0.08] bg-[#0d1017] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-amber-300">
                  {ex.label}
                </span>
                {tts.isSupported && (
                  <button
                    type="button"
                    onClick={() => tts.speak(ex.french, { rate: 0.9, npcId })}
                    className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 transition-colors hover:bg-amber-500/25"
                  >
                    <Volume2 className="h-3 w-3" />
                    Listen &amp; Repeat
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-sm font-medium text-zinc-100">
                “{ex.french}”
              </p>
              <p className="mt-1 text-xs text-zinc-400">{ex.english}</p>
              <p className="mt-1.5 text-[11px] text-zinc-500">{ex.breakdown}</p>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: Cultural & Register Etiquette */}
      {tab === 'rules' && (
        <ul className="space-y-2.5">
          {lesson.rules.map((rule, idx) => (
            <li
              key={rule}
              className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-[#0d1017] p-3.5 text-xs leading-relaxed text-zinc-200"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 font-mono text-[11px] font-semibold text-amber-300">
                {idx + 1}
              </span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Footer CTA */}
      <div className="flex items-center justify-between border-t border-white/[0.08] pt-3">
        <span className="text-xs text-zinc-400">
          You can reopen this Prep guide anytime from the top bar.
        </span>
        <button
          type="button"
          onClick={onStartConversation}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
        >
          <span>Enter {locationName}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}
