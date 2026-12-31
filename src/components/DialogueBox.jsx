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
  Lightbulb,
  Quote,
} from 'lucide-react';

export default function DialogueBox({
  npc,
  history,
  isThinking,
  tts,
  onRevealFrench,
}) {
  const [activeTab, setActiveTab] = useState('dialogue'); // 'dialogue' | 'explain'
  const [frenchRevealed, setFrenchRevealed] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);
  const [textMode, setTextMode] = useState('spoken'); // 'spoken' | 'textbook'
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [showTranscriptLog, setShowTranscriptLog] = useState(false);

  const lastSpokenIdRef = useRef(null);

  const latestNpcTurn = [...history].reverse().find((item) => item.role === 'npc');
  const activeFrenchText = latestNpcTurn
    ? textMode === 'spoken'
      ? latestNpcTurn.spoken
      : latestNpcTurn.textbook
    : '';

  // Support older localStorage turns seamlessly
  const explanation =
    latestNpcTurn?.explanation ||
    (latestNpcTurn?.id?.startsWith('init-') ? npc?.openingLine?.explanation : null);

  // Re-engage Blindfold Mode, return to Dialogue tab, & auto-speak on new NPC turns
  useEffect(() => {
    if (!latestNpcTurn) return;
    if (lastSpokenIdRef.current !== latestNpcTurn.id) {
      lastSpokenIdRef.current = latestNpcTurn.id;
      setActiveTab('dialogue');
      setFrenchRevealed(false);
      setShowEnglish(false);
      if (autoSpeak && tts.isSupported) {
        const lineToSpeak =
          textMode === 'spoken' ? latestNpcTurn.spoken : latestNpcTurn.textbook;
        tts.speak(lineToSpeak, { rate: 1.0 });
      }
    }
  }, [latestNpcTurn, autoSpeak, textMode, tts]);

  const handleRevealFrench = () => {
    if (!frenchRevealed) {
      setFrenchRevealed(true);
      onRevealFrench?.();
    } else {
      setFrenchRevealed(false);
    }
  };

  const handleOpenExplainTab = () => {
    setActiveTab('explain');
    if (!frenchRevealed) {
      setFrenchRevealed(true);
      onRevealFrench?.();
    }
  };

  const handleReplay = (rate) => {
    if (!activeFrenchText) return;
    tts.speak(activeFrenchText, { rate });
  };

  return (
    <section className="hud-panel flex flex-col gap-4 rounded-xl p-5">
      {/* Top Bar: Tabs (Dialogue | Explain) + Mode Switch + Auto-TTS */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/90 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Primary Tab Switcher */}
          <div
            className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 font-mono text-[11px]"
            role="tablist"
            aria-label="Dialogue view mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'dialogue'}
              onClick={() => setActiveTab('dialogue')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold transition ${
                activeTab === 'dialogue'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Dialogue
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'explain'}
              disabled={isThinking}
              onClick={handleOpenExplainTab}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold transition disabled:opacity-40 ${
                activeTab === 'explain'
                  ? 'bg-amber-500/20 text-amber-200'
                  : 'text-zinc-400 hover:text-amber-200'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Explain &amp; Translate
            </button>
          </div>

          <span className="hidden rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline-block">
            {frenchRevealed ? 'TEXT VISIBLE' : 'BLINDFOLD MODE'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Spoken vs Textbook Segmented Toggle */}
          <div
            className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 font-mono text-[11px]"
            role="group"
            aria-label="French register variant"
          >
            <button
              type="button"
              onClick={() => setTextMode('spoken')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                textMode === 'spoken'
                  ? 'bg-amber-500/20 text-amber-200'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <MessageSquare className="h-3 w-3" />
              Spoken
            </button>
            <button
              type="button"
              onClick={() => setTextMode('textbook')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                textMode === 'textbook'
                  ? 'bg-sky-500/20 text-sky-200'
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
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
              autoSpeak
                ? 'border-zinc-700 bg-zinc-900 text-zinc-200'
                : 'border-zinc-800 bg-zinc-950 text-zinc-500'
            }`}
            title="Toggle automatic TTS playback on new NPC replies"
          >
            {autoSpeak ? (
              <Volume2 className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Auto-TTS</span>
          </button>

          {history.length > 1 && (
            <button
              type="button"
              onClick={() => setShowTranscriptLog((v) => !v)}
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 font-mono text-[11px] text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-200"
            >
              {showTranscriptLog ? 'Hide Log' : `Log (${history.length})`}
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Conversation History */}
      {showTranscriptLog && (
        <div className="max-h-40 space-y-2 overflow-y-auto rounded-lg border border-zinc-800/80 bg-zinc-950/70 p-3 text-xs">
          {history.slice(0, -1).map((entry) => (
            <div
              key={entry.id}
              className={`flex flex-col gap-0.5 ${
                entry.role === 'player' ? 'items-end text-right' : 'items-start'
              }`}
            >
              <span className="font-mono text-[10px] text-zinc-500">
                {entry.role === 'player' ? 'VOUS' : npc.name.toUpperCase()} •{' '}
                {entry.timestamp}
              </span>
              <p
                className={`max-w-[85%] rounded-md px-2.5 py-1.5 ${
                  entry.role === 'player'
                    ? 'bg-amber-500/15 text-amber-100'
                    : 'bg-zinc-900 text-zinc-300'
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

      {/* TAB 1: DIALOGUE (BLINDFOLD MODE) */}
      {activeTab === 'dialogue' ? (
        <div className="relative min-h-[104px] rounded-xl border border-zinc-800/90 bg-zinc-950/70 p-4 sm:p-5">
          {isThinking ? (
            <div className="flex items-center gap-3 py-4 font-mono text-sm text-amber-300/90">
              <span className="inline-flex gap-1">
                <span className="h-2 w-2 animate-bounce rounded-full bg-amber-400 [animation-delay:-0.2s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-amber-400 [animation-delay:-0.1s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-amber-400" />
              </span>
              <span>{npc.name} is reacting...</span>
            </div>
          ) : (
            <>
              <p
                className={`font-serif text-2xl leading-relaxed tracking-wide text-zinc-100 sm:text-[26px] ${
                  frenchRevealed ? 'blindfold-clear' : 'blindfold-blur opacity-65'
                }`}
              >
                “{activeFrenchText}”
              </p>

              {!frenchRevealed && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-zinc-950/35 px-4 text-center">
                  <span className="rounded-full border border-amber-500/35 bg-zinc-950/90 px-3 py-1 font-mono text-[11px] text-amber-200 shadow-lg">
                    Blindfold Mode — Listen first, then respond or reveal
                  </span>
                </div>
              )}

              {showEnglish && latestNpcTurn?.english && (
                <div className="mt-3 border-t border-zinc-800/90 pt-2.5 text-sm text-zinc-400 italic">
                  <span className="mr-2 font-mono text-[10px] not-italic tracking-wider text-zinc-500 uppercase">
                    EN
                  </span>
                  {latestNpcTurn.english}
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        /* TAB 2: EXPLAIN & TRANSLATE BREAKDOWN */
        <div className="space-y-4 rounded-xl border border-amber-500/25 bg-zinc-950/80 p-4 sm:p-5">
          {/* What he said: Spoken vs Textbook + Translation */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.18em] text-amber-300 uppercase">
              <Quote className="h-3.5 w-3.5" />
              <span>What {npc.name.split(' ')[0]} Said &amp; Translation</span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-3">
                <span className="font-mono text-[10px] tracking-wider text-amber-300/90 uppercase">
                  Spoken French
                </span>
                <p className="mt-1 font-serif text-lg leading-snug text-zinc-100">
                  “{latestNpcTurn?.spoken}”
                </p>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-3">
                <span className="font-mono text-[10px] tracking-wider text-sky-300/90 uppercase">
                  Textbook French
                </span>
                <p className="mt-1 font-serif text-lg leading-snug text-zinc-200">
                  “{latestNpcTurn?.textbook}”
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/40 px-3.5 py-2.5 text-sm text-zinc-200">
              <span className="mr-2 font-mono text-[10px] tracking-wider text-zinc-400 uppercase">
                English
              </span>
              {latestNpcTurn?.english}
            </div>
          </div>

          {/* Conveyed Meaning & Why He Said It Like That */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-950/20 p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-300 uppercase">
                <Languages className="h-3.5 w-3.5" />
                <span>Conveyed Meaning (Subtext &amp; Tone)</span>
              </div>
              <p className="text-xs leading-relaxed text-zinc-200">
                {explanation?.conveyed_meaning ||
                  latestNpcTurn?.english ||
                  'Listen for the tone and politeness cues in his response.'}
              </p>
            </div>

            <div className="rounded-lg border border-amber-500/20 bg-amber-950/20 p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-amber-300 uppercase">
                <Lightbulb className="h-3.5 w-3.5" />
                <span>Why He Said It Like That</span>
              </div>
              <p className="text-xs leading-relaxed text-zinc-200">
                {explanation?.why_said_like_that ||
                  'Compare the Spoken and Textbook versions above to spot everyday French contractions, dropped "ne", and politeness markers.'}
              </p>
            </div>
          </div>

          {/* Key Phrases Breakdown */}
          {explanation?.key_phrases?.length > 0 && (
            <div className="space-y-2 border-t border-zinc-800/80 pt-3">
              <div className="font-mono text-[10px] font-semibold tracking-[0.18em] text-zinc-400 uppercase">
                Key Phrases Breakdown
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {explanation.key_phrases.map((item) => (
                  <div
                    key={item.phrase}
                    className="rounded-lg border border-zinc-800/90 bg-zinc-900/60 p-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-1">
                      <span className="font-semibold text-amber-200">
                        « {item.phrase} »
                      </span>
                      <span className="text-zinc-300">{item.meaning}</span>
                    </div>
                    {item.note && (
                      <p className="mt-1 text-[11px] leading-snug text-zinc-400">
                        {item.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Blindfold & Audio Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isThinking || !tts.isSupported}
            onClick={() => handleReplay(1.0)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-40"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Replay (1.0x)
          </button>

          <button
            type="button"
            disabled={isThinking || !tts.isSupported}
            onClick={() => handleReplay(0.75)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-40"
          >
            <Gauge className="h-3.5 w-3.5 text-sky-400" />
            Slow (0.75x)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'dialogue' && (
            <>
              <button
                type="button"
                disabled={isThinking}
                onClick={handleRevealFrench}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  frenchRevealed
                    ? 'border-zinc-700 bg-zinc-800 text-zinc-200'
                    : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-amber-500/50 hover:text-amber-200'
                }`}
              >
                {frenchRevealed ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    Hide French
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
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  showEnglish
                    ? 'border-sky-500/40 bg-sky-950/50 text-sky-200'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                }`}
              >
                <Languages className="h-3.5 w-3.5" />
                {showEnglish ? 'Hide English' : 'Peek English'}
              </button>
            </>
          )}

          <button
            type="button"
            disabled={isThinking}
            onClick={() =>
              activeTab === 'explain'
                ? setActiveTab('dialogue')
                : handleOpenExplainTab()
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              activeTab === 'explain'
                ? 'border-amber-500/50 bg-amber-500/20 text-amber-200'
                : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-amber-500/40 hover:text-amber-200'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            {activeTab === 'explain' ? 'Back to Dialogue' : 'Explain'}
          </button>
        </div>
      </div>

      {!tts.isSupported && (
        <p className="font-mono text-[11px] text-zinc-500">
          Browser speech synthesis unavailable—use Reveal French to read dialogue.
        </p>
      )}
    </section>
  );
}
