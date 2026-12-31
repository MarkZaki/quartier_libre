import { Bookmark, Volume2, Gauge, Trash2, X } from 'lucide-react';

export default function PhrasebookDrawer({
  isOpen,
  onClose,
  phrases,
  tts,
  onRemovePhrase,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-sm flex-col gap-4 border-l border-white/10 bg-[#12151e] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-amber-400" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                Carnet de Phrases
              </h2>
              <p className="text-xs text-zinc-400">
                {phrases.length} saved expression{phrases.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-100"
            aria-label="Close phrasebook"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
          {phrases.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-5 text-center text-xs leading-relaxed text-zinc-400">
              No saved phrases yet. Click <strong>Explain</strong> on any NPC
              reply and bookmark a key phrase to save it here for review.
            </div>
          ) : (
            phrases.map((item) => (
              <div
                key={item.phrase}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-amber-200">
                      “{item.phrase}”
                    </p>
                    {item.meaning && (
                      <p className="mt-0.5 text-xs text-zinc-200">
                        {item.meaning}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemovePhrase(item)}
                    className="rounded p-1 text-zinc-500 transition-colors hover:bg-white/5 hover:text-rose-300"
                    title="Remove from Carnet"
                    aria-label="Remove phrase"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {item.note && (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                    {item.note}
                  </p>
                )}

                {tts.isSupported && (
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => tts.speak(item.phrase, { rate: 1.0 })}
                      className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-amber-200 transition-colors hover:bg-amber-500/25"
                    >
                      <Volume2 className="h-3 w-3" />
                      1.0x
                    </button>
                    <button
                      type="button"
                      onClick={() => tts.speak(item.phrase, { rate: 0.75 })}
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-white/[0.07]"
                    >
                      <Gauge className="h-3 w-3 text-sky-400" />
                      0.75x
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
