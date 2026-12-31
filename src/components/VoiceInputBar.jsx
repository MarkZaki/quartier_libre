import { useState, useEffect } from 'react';
import { Mic, MicOff, Send, Sparkles } from 'lucide-react';

const QUICK_PROMPTS = [
  {
    label: 'Polite order (Vous)',
    text: "Bonjour monsieur, je voudrais une baguette tradition et un croissant, s'il vous plaît.",
  },
  {
    label: 'Blunt ("Je veux")',
    text: 'Je veux une baguette.',
  },
  {
    label: 'Too casual ("Tu")',
    text: "Salut ! T'as des croissants chauds ?",
  },
  {
    label: 'Pay & Thank',
    text: 'Merci beaucoup, je paie par carte. Bonne journée !',
  },
];

export default function VoiceInputBar({
  stt,
  disabled,
  onSubmit,
  onBeforeListen,
}) {
  const [input, setInput] = useState('');

  // Sync finalized Web Speech API transcript into the input box
  useEffect(() => {
    if (stt.transcript) {
      setInput(stt.transcript);
    }
  }, [stt.transcript]);

  const displayValue =
    stt.isListening && stt.interimTranscript
      ? `${input ? `${input} ` : ''}${stt.interimTranscript}`
      : input;

  const handleSend = (e) => {
    e?.preventDefault();
    const cleaned = displayValue.trim();
    if (!cleaned || disabled) return;
    if (stt.isListening) {
      stt.abortListening();
    }
    onSubmit(cleaned);
    setInput('');
    stt.resetTranscript();
  };

  const toggleMic = () => {
    if (stt.isListening) {
      stt.stopListening();
    } else {
      onBeforeListen?.();
      stt.startListening();
    }
  };

  return (
    <section className="hud-panel flex flex-col gap-3 rounded-xl p-4">
      <form onSubmit={handleSend} className="flex items-center gap-2.5">
        {/* Mic Button */}
        <button
          type="button"
          onClick={toggleMic}
          disabled={disabled || !stt.isSupported}
          title={
            stt.isSupported
              ? stt.isListening
                ? 'Stop listening (fr-FR)'
                : 'Speak in French (fr-FR)'
              : 'Web Speech API not supported in this browser — type below'
          }
          className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition ${
            stt.isListening
              ? 'border-rose-500 bg-rose-500/20 text-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.35)]'
              : stt.isSupported
                ? 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-amber-500/60 hover:text-amber-200'
                : 'cursor-not-allowed border-zinc-800 bg-zinc-950 text-zinc-600'
          }`}
        >
          {stt.isListening ? (
            <>
              <span className="absolute inset-0 animate-ping rounded-lg border border-rose-500/60" />
              <MicOff className="h-5 w-5" />
            </>
          ) : (
            <Mic className="h-5 w-5" />
          )}
        </button>

        {/* Text Input */}
        <input
          type="text"
          value={displayValue}
          onChange={(e) => setInput(e.target.value)}
          disabled={disabled}
          placeholder={
            stt.isListening
              ? 'Écoute en cours (fr-FR)... Parlez maintenant'
              : 'Répondez en français... (or click the mic to speak)'
          }
          className="h-11 flex-1 rounded-lg border border-zinc-800 bg-zinc-950/90 px-3.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 disabled:opacity-50"
        />

        {/* Send Button */}
        <button
          type="submit"
          disabled={disabled || !displayValue.trim()}
          className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-amber-500 px-4 text-xs font-bold tracking-wider text-zinc-950 uppercase transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>

      {/* Live Mic Status + Active Input Device */}
      {stt.isListening && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-rose-500/30 bg-rose-950/25 px-3 py-1.5 font-mono text-[11px] text-rose-200">
          <span>
            {stt.micStatus === 'speech'
              ? 'Recognizing French speech... (click Mic or Send when done)'
              : stt.micStatus === 'sound'
                ? 'Sound detected — keep speaking in French...'
                : 'Listening for audio (fr-FR)...'}
          </span>
          {stt.activeMicLabel && (
            <span className="truncate text-[10px] text-zinc-400">
              Mic: {stt.activeMicLabel}
            </span>
          )}
        </div>
      )}

      {/* STT status / fallback error */}
      {stt.error && (
        <p className="font-mono text-[11px] leading-relaxed text-amber-300/90">
          {stt.error}
        </p>
      )}
      {!stt.isSupported && (
        <p className="font-mono text-[11px] text-zinc-500">
          Voice input requires Chrome/Edge Web Speech API. Keyboard input is active.
        </p>
      )}

      {/* Quick-reply test chips */}
      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <span className="inline-flex items-center gap-1 font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
          <Sparkles className="h-3 w-3 text-amber-500/70" />
          Try:
        </span>
        {QUICK_PROMPTS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            disabled={disabled}
            onClick={() => setInput(chip.text)}
            className="rounded-md border border-zinc-800 bg-zinc-950/80 px-2 py-1 text-[11px] text-zinc-400 transition hover:border-amber-500/40 hover:text-amber-200 disabled:opacity-40"
            title={chip.text}
          >
            {chip.label}
          </button>
        ))}
      </div>
    </section>
  );
}
