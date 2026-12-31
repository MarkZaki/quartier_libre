import { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  Gauge,
  Eye,
  EyeOff,
  Languages,
  BookOpen,
  MessageSquare,
  VolumeX,
  HelpCircle,
  Bookmark,
  BookmarkCheck,
  X,
} from 'lucide-react';

export default function DialogueBox({
  npc,
  history,
  isThinking,
  tts,
  savedPhrases = [],
  onRevealFrench,
  onToggleSavePhrase,
}) {
  const [frenchRevealed, setFrenchRevealed] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);
  const [showExplain, setShowExplain] = useState(false);
  const [textMode, setTextMode] = useState('spoken'); // 'spoken' | 'textbook'
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [showTranscriptLog, setShowTranscriptLog] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const lastSpokenIdRef = useRef(null);

  const latestNpcTurn = [...history].reverse().find((item) => item.role === 'npc');
  const activeFrenchText = latestNpcTurn
    ? textMode === 'spoken'
      ? latestNpcTurn.spoken
      : latestNpcTurn.textbook
    : '';

  const explanation =
    latestNpcTurn?.explanation ||
    (latestNpcTurn?.id?.startsWith('init-') ? npc?.openingLine?.explanation : null);

  // Unlock audio automatically on any user interaction on the page (for iOS/Android)
  useEffect(() => {
    if (audioUnlocked) return;
    const unlock = () => setAudioUnlocked(true);
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [audioUnlocked]);

  // Reset to Blindfold Mode (and close Explain/English) on every new NPC turn
  useEffect(() => {
    if (!latestNpcTurn) return;
    if (lastSpokenIdRef.current !== latestNpcTurn.id) {
      lastSpokenIdRef.current = latestNpcTurn.id;
      setFrenchRevealed(false);
      setShowEnglish(false);
      setShowExplain(false);
      if (autoSpeak && tts.isSupported && audioUnlocked) {
        const lineToSpeak =
          textMode === 'spoken' ? latestNpcTurn.spoken : latestNpcTurn.textbook;
        tts.speak(lineToSpeak, { rate: 1.0, npcId: npc.id });
      }
    }
  }, [latestNpcTurn, autoSpeak, textMode, tts, audioUnlocked, npc.id]);

  const handleRevealFrench = () => {
    if (!frenchRevealed) {
      setFrenchRevealed(true);
      onRevealFrench?.();
    } else {
      setFrenchRevealed(false);
    }
  };

  const handleToggleExplain = () => {
    const next = !showExplain;
    setShowExplain(next);
    if (next && !frenchRevealed) {
      setFrenchRevealed(true);
      onRevealFrench?.();
    }
  };

  const handleReplay = (rate) => {
    setAudioUnlocked(true);
    if (!activeFrenchText) return;
    tts.speak(activeFrenchText, { rate, npcId: npc.id });
  };

  const isPhraseSaved = (phrase) =>
    savedPhrases.some((p) => p.phrase.toLowerCase() === phrase.toLowerCase());

  return (
    <section className="hud-panel flex flex-col gap-3.5 rounded-xl p-4 sm:p-5">
      {/* Calm Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-zinc-400">
            {frenchRevealed ? 'Transcript visible' : 'Blindfold Mode'}
          </span>
          {history.length > 1 && (
            <button
              type="button"
              onClick={() => setShowTranscriptLog((v) => !v)}
              className="rounded-md px-2 py-0.5 text-xs text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-200"
            >
              {showTranscriptLog ? 'Hide history' : `History (${history.length})`}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex rounded-lg border border-white/10 bg-[#0d1017] p-0.5 text-xs"
            role="group"
            aria-label="French style"
          >
            <button
              type="button"
              onClick={() => setTextMode('spoken')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
                textMode === 'spoken'
                  ? 'bg-white/10 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <MessageSquare className="h-3 w-3" />
              Spoken
            </button>
            <button
              type="button"
              onClick={() => setTextMode('textbook')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
                textMode === 'textbook'
                  ? 'bg-white/10 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <BookOpen className="h-3 w-3" />
              Textbook
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (autoSpeak) tts.stop();
              setAutoSpeak((v) => !v);
            }}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              autoSpeak
                ? 'border-white/10 bg-white/[0.04] text-amber-300'
                : 'border-white/[0.07] bg-transparent text-zinc-500'
            }`}
            title={autoSpeak ? 'Auto-play voice: ON' : 'Auto-play voice: OFF'}
            aria-label="Toggle auto-play voice"
          >
            {autoSpeak ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Optional Conversation Log */}
      {showTranscriptLog && (
        <div className="max-h-40 space-y-2 overflow-y-auto rounded-lg border border-white/[0.07] bg-[#0d1017] p-3 text-xs">
          {history.slice(0, -1).map((entry) => (
            <div
              key={entry.id}
              className={`flex flex-col gap-0.5 ${
                entry.role === 'player' ? 'items-end text-right' : 'items-start'
              }`}
            >
              <span className="text-[11px] text-zinc-500">
                {entry.role === 'player' ? 'You' : npc.name} · {entry.timestamp}
              </span>
              <p
                className={`max-w-[85%] rounded-lg px-3 py-1.5 leading-relaxed ${
                  entry.role === 'player'
                    ? 'bg-amber-500/15 text-amber-100'
                    : 'bg-white/[0.05] text-zinc-300'
                }`}
              >
                {entry.role === 'player'
                  ? entry.text
                  : textMode === 'spoken'
                    ? entry.spoken
                    : entry.textbook}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Main Dialogue Stage — Stable Height, Crisp Inter Font */}
      <div className="relative flex min-h-[112px] flex-col justify-center rounded-xl border border-white/[0.07] bg-[#0d1017] px-5 py-4">
        {isThinking ? (
          <p className="text-sm text-zinc-400">{npc.name} is replying...</p>
        ) : (
          <>
            <p
              className={`text-lg leading-relaxed font-medium text-zinc-100 sm:text-[20px] ${
                frenchRevealed ? 'blindfold-clear' : 'blindfold-blur opacity-55'
              }`}
            >
              “{activeFrenchText}”
            </p>

            {!frenchRevealed && (
              <div className="absolute inset-0 flex items-center justify-center rounded-xl px-4 text-center">
                {!audioUnlocked && tts.isSupported ? (
                  <button
                    type="button"
                    onClick={() => handleReplay(1.0)}
                    className="inline-flex items-center gap-2 rounded-full border border-amber-400/45 bg-[#13161f]/95 px-4 py-2 text-xs font-semibold text-amber-200 shadow-lg transition-colors hover:bg-amber-500/20"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Tap to hear {npc.name.split(' ')[0]}
                  </button>
                ) : (
                  <span className="pointer-events-none rounded-full border border-white/10 bg-[#13161f]/95 px-3.5 py-1.5 text-xs font-medium text-zinc-300 shadow-md">
                    Listen first — or click Reveal French
                  </span>
                )}
              </div>
            )}

            {showEnglish && !showExplain && latestNpcTurn?.english && (
              <p className="mt-3 border-t border-white/[0.07] pt-2.5 text-sm leading-relaxed text-zinc-400">
                {latestNpcTurn.english}
              </p>
            )}
          </>
        )}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isThinking || !tts.isSupported || tts.isLoadingAudio}
            onClick={() => handleReplay(1.0)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 disabled:opacity-40"
          >
            <Volume2 className="h-3.5 w-3.5" />
            {tts.isLoadingAudio ? 'Loading...' : 'Replay'}
          </button>

          <button
            type="button"
            disabled={isThinking || !tts.isSupported}
            onClick={() => handleReplay(0.75)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.07] disabled:opacity-40"
          >
            <Gauge className="h-3.5 w-3.5 text-sky-400" />
            0.75x
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isThinking}
            onClick={handleRevealFrench}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.07] disabled:opacity-40"
          >
            {frenchRevealed ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Hide
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Reveal French
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isThinking}
            onClick={() => setShowEnglish((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 ${
              showEnglish
                ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.07]'
            }`}
          >
            <Languages className="h-3.5 w-3.5" />
            English
          </button>

          <button
            type="button"
            disabled={isThinking}
            onClick={handleToggleExplain}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 ${
              showExplain
                ? 'border-amber-500/50 bg-amber-500/20 text-amber-200'
                : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-amber-500/35 hover:text-amber-200'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Explain
          </button>
        </div>
      </div>

      {/* Strictly On-Demand Explain & Translate Panel */}
      {showExplain && !isThinking && (
        <div className="space-y-3.5 rounded-xl border border-amber-500/25 bg-[#0d1017] p-4 text-sm">
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-2.5">
            <span className="text-xs font-semibold text-amber-200">
              Translation &amp; Explanation
            </span>
            <button
              type="button"
              onClick={() => setShowExplain(false)}
              className="rounded p-1 text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-200"
              aria-label="Close explanation"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-zinc-400">Translation</p>
            <p className="text-sm leading-relaxed text-zinc-100">
              {latestNpcTurn?.english}
            </p>
            {latestNpcTurn?.spoken !== latestNpcTurn?.textbook && (
              <p className="text-xs text-zinc-400">
                <span className="text-zinc-500">Textbook French:</span>{' '}
                {latestNpcTurn?.textbook}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-white/[0.03] p-3">
              <p className="mb-1 text-xs font-semibold text-emerald-300">
                Conveyed Meaning
              </p>
              <p className="text-xs leading-relaxed text-zinc-300">
                {explanation?.conveyed_meaning || latestNpcTurn?.english}
              </p>
            </div>

            <div className="rounded-lg bg-white/[0.03] p-3">
              <p className="mb-1 text-xs font-semibold text-amber-300">
                Why He Said It Like That
              </p>
              <p className="text-xs leading-relaxed text-zinc-300">
                {explanation?.why_said_like_that ||
                  'Compare the Spoken and Textbook forms to notice natural French contractions and politeness markers.'}
              </p>
            </div>
          </div>

          {explanation?.key_phrases?.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <p className="text-xs font-medium text-zinc-400">
                Key Phrases (tap to hear or save to Carnet)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {explanation.key_phrases.map((item) => {
                  const saved = isPhraseSaved(item.phrase);
                  return (
                    <div
                      key={item.phrase}
                      className="flex flex-col justify-between gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] p-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-amber-200">
                          “{item.phrase}”
                        </span>{' '}
                        <span className="text-zinc-300">— {item.meaning}</span>
                        {item.note && (
                          <p className="mt-1 leading-snug text-zinc-400">
                            {item.note}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 pt-0.5">
                        {tts.isSupported && (
                          <button
                            type="button"
                            onClick={() =>
                              tts.speak(item.phrase, { rate: 0.75, npcId: npc.id })
                            }
                            className="inline-flex items-center gap-1 rounded bg-white/[0.05] px-2 py-0.5 text-[11px] text-zinc-200 transition-colors hover:bg-amber-500/20 hover:text-amber-200"
                          >
                            <Volume2 className="h-3 w-3" />
                            0.75x
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleSavePhrase?.(item)}
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] transition-colors ${
                            saved
                              ? 'bg-amber-500/20 text-amber-200'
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
            </div>
          )}
        </div>
      )}
    </section>
  );
}
