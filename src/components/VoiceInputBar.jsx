import { useState, useEffect } from 'react';
import { Mic, MicOff, Send } from 'lucide-react';

const PROMPTS_BY_LOCATION = {
  boulangerie: [
    {
      label: 'Polite order (Vous)',
      text: "Bonjour monsieur, je voudrais une baguette tradition et un croissant, s'il vous plaît.",
    },
    {
      label: 'Blunt ("Je veux")',
      text: 'Je veux une baguette.',
    },
    {
      label: 'Casual ("Tu")',
      text: "Salut ! T'as des croissants chauds ?",
    },
    {
      label: 'Pay & Thank',
      text: 'Merci beaucoup, je paie par carte. Bonne journée !',
    },
  ],
  cafe: [
    {
      label: 'Order coffee (Vous)',
      text: "Bonjour ! Je vais prendre un allongé, s'il vous plaît.",
    },
    {
      label: 'Terrace + Thank',
      text: "En terrasse, s'il vous plaît. Merci beaucoup !",
    },
    {
      label: 'Casual ("Tu")',
      text: 'Salut ! Tu me fais un café ?',
    },
    {
      label: 'Ask recommendation',
      text: "Qu'est-ce que vous me conseillez ce matin ?",
    },
  ],
};

export default function VoiceInputBar({
  locationId = 'boulangerie',
  stt,
  disabled,
  onSubmit,
  onBeforeListen,
}) {
  const quickPrompts =
    PROMPTS_BY_LOCATION[locationId] || PROMPTS_BY_LOCATION.boulangerie;
  const [input, setInput] = useState('');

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

  // Single calm status line so layout never jumps when toggling mic
  const statusText = stt.error
    ? stt.error
    : stt.isListening
      ? stt.micStatus === 'speech'
        ? 'Recognizing French speech — click Mic or Send when done.'
        : stt.micStatus === 'sound'
          ? 'Hearing audio — keep speaking in French...'
          : `Listening (fr-FR)${stt.activeMicLabel ? ` · ${stt.activeMicLabel}` : ''}...`
      : !stt.isSupported
        ? 'Voice input unavailable in this browser — type in French above.'
        : 'Speak in French or type your reply.';

  return (
    <section className="hud-panel flex flex-col gap-2.5 rounded-xl p-4">
      <form onSubmit={handleSend} className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleMic}
          disabled={disabled || !stt.isSupported}
          title={
            stt.isSupported
              ? stt.isListening
                ? 'Stop listening'
                : 'Speak in French (fr-FR)'
              : 'Web Speech API not supported in this browser'
          }
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors ${
            stt.isListening
              ? 'border-rose-500 bg-rose-500/20 text-rose-300'
              : stt.isSupported
                ? 'border-white/10 bg-white/[0.04] text-zinc-200 hover:border-amber-400/50 hover:text-amber-200'
                : 'cursor-not-allowed border-white/[0.06] bg-transparent text-zinc-600'
          }`}
        >
          {stt.isListening ? (
            <MicOff className="h-5 w-5" />
          ) : (
            <Mic className="h-5 w-5" />
          )}
        </button>

        <input
          type="text"
          value={displayValue}
          onChange={(e) => setInput(e.target.value)}
          disabled={disabled}
          placeholder="Répondez en français..."
          className="h-11 flex-1 rounded-lg border border-white/10 bg-[#0d1017] px-3.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-amber-400/60 disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={disabled || !displayValue.trim()}
          className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-amber-500 px-4 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>

      {/* Fixed-height status slot (prevents layout jitter) */}
      <p
        className={`min-h-[18px] text-xs ${
          stt.error
            ? 'text-amber-300'
            : stt.isListening
              ? 'text-rose-300'
              : 'text-zinc-500'
        }`}
      >
        {statusText}
      </p>

      {/* Quick-reply chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {quickPrompts.map((chip) => (
          <button
            key={chip.label}
            type="button"
            disabled={disabled}
            onClick={() => setInput(chip.text)}
            className="rounded-md border border-white/[0.08] bg-white/[0.02] px-2.5 py-1 text-xs text-zinc-400 transition-colors hover:border-amber-400/40 hover:text-amber-200 disabled:opacity-40"
            title={chip.text}
          >
            {chip.label}
          </button>
        ))}
      </div>
    </section>
  );
}
