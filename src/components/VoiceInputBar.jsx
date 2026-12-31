import { useState, useEffect } from 'react';
import { Mic, Square, Send } from 'lucide-react';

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
  useNativeAudio = false,
  recorder,
  stt,
  disabled,
  onSubmit,
  onSubmitAudio,
  onBeforeListen,
}) {
  const [input, setInput] = useState('');
  const quickPrompts =
    PROMPTS_BY_LOCATION[locationId] || PROMPTS_BY_LOCATION.boulangerie;

  useEffect(() => {
    if (!useNativeAudio && stt.transcript) {
      setInput(stt.transcript);
    }
  }, [useNativeAudio, stt.transcript]);

  const isActiveMic = useNativeAudio ? recorder.isRecording : stt.isListening;
  const micSupported = useNativeAudio ? recorder.isSupported : stt.isSupported;
  const activeError = useNativeAudio ? recorder.error : stt.error;

  const displayValue =
    !useNativeAudio && stt.isListening && stt.interimTranscript
      ? `${input ? `${input} ` : ''}${stt.interimTranscript}`
      : input;

  const handleStopAndSendAudio = async () => {
    const clip = await recorder.stopRecording();
    if (clip?.base64) {
      onSubmitAudio?.(clip);
    }
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if (disabled) return;

    if (useNativeAudio && recorder.isRecording) {
      await handleStopAndSendAudio();
      return;
    }

    const cleaned = displayValue.trim();
    if (!cleaned) return;
    if (!useNativeAudio && stt.isListening) {
      stt.stopListening();
    }
    onSubmit(cleaned);
    setInput('');
    stt.resetTranscript();
  };

  const toggleMic = async () => {
    if (useNativeAudio) {
      if (recorder.isRecording) {
        await handleStopAndSendAudio();
      } else {
        onBeforeListen?.();
        await recorder.startRecording();
      }
      return;
    }

    if (stt.isListening) {
      stt.stopListening();
    } else {
      const wasSpeaking = onBeforeListen?.();
      stt.startListening({ delayMs: wasSpeaking ? 300 : 0 });
    }
  };

  const statusText = activeError
    ? activeError
    : useNativeAudio
      ? recorder.isRecording
        ? `Recording French audio${recorder.activeMicLabel ? ` · ${recorder.activeMicLabel}` : ''} — click Stop to send`
        : 'Click Mic to speak directly to Gemini, or type in French.'
      : stt.isListening
        ? stt.micStatus === 'speech'
          ? 'Recognizing French speech...'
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
          disabled={disabled || !micSupported}
          title={
            micSupported
              ? isActiveMic
                ? useNativeAudio
                  ? 'Stop recording and send to Gemini'
                  : 'Stop listening'
                : useNativeAudio
                  ? 'Record French voice reply for Gemini'
                  : 'Speak in French (fr-FR)'
              : 'Voice input not supported in this browser'
          }
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors ${
            isActiveMic
              ? 'border-rose-500 bg-rose-500/20 text-rose-300'
              : micSupported
                ? 'border-white/10 bg-white/[0.04] text-zinc-200 hover:border-amber-400/50 hover:text-amber-200'
                : 'cursor-not-allowed border-white/[0.06] bg-transparent text-zinc-600'
          }`}
        >
          {isActiveMic ? (
            <Square className="h-4 w-4 fill-current" />
          ) : (
            <Mic className="h-5 w-5" />
          )}
        </button>

        <input
          type="text"
          value={displayValue}
          onChange={(e) => setInput(e.target.value)}
          disabled={disabled || (useNativeAudio && recorder.isRecording)}
          placeholder={
            useNativeAudio && recorder.isRecording
              ? 'Enregistrement en cours... Parlez en français'
              : 'Répondez en français...'
          }
          className="h-11 flex-1 rounded-lg border border-white/10 bg-[#0d1017] px-3.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-amber-400/60 disabled:opacity-60"
        />

        <button
          type="submit"
          disabled={
            disabled ||
            !(
              (useNativeAudio && recorder.isRecording) ||
              displayValue.trim().length > 0
            )
          }
          className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-amber-500 px-4 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">
            {useNativeAudio && recorder.isRecording ? 'Send Voice' : 'Send'}
          </span>
        </button>
      </form>

      {/* Fixed-height status row + live mic meter when recording */}
      <div className="flex min-h-[18px] items-center justify-between gap-3">
        <p
          className={`truncate text-xs ${
            activeError
              ? 'text-amber-300'
              : isActiveMic
                ? 'text-rose-300'
                : 'text-zinc-500'
          }`}
        >
          {statusText}
        </p>

        {useNativeAudio && recorder.isRecording && (
          <div
            className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-zinc-800"
            title="Live microphone input level"
          >
            <div
              className="h-full bg-emerald-400 transition-all duration-75"
              style={{ width: `${Math.max(6, recorder.audioLevel)}%` }}
            />
          </div>
        )}
      </div>

      {/* Quick-reply chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {quickPrompts.map((chip) => (
          <button
            key={chip.label}
            type="button"
            disabled={disabled || (useNativeAudio && recorder.isRecording)}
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
