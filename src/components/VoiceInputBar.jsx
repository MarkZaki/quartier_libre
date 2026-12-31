import { useState, useEffect } from 'react';
import { Mic, Square, Send, Volume2, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';

const PROMPTS_BY_LOCATION = {
  boulangerie: [
    {
      label: 'Greet & Order',
      text: "Bonjour monsieur, je voudrais une baguette tradition et un croissant, s'il vous plaît.",
      english: 'Hello sir, I would like a tradition baguette and a croissant, please.',
    },
    {
      label: 'Ask Price',
      text: "C'est combien la tradition, s'il vous plaît ?",
      english: 'How much is the tradition baguette, please?',
    },
    {
      label: "That's all",
      text: "Non merci, c'est tout !",
      english: "No thanks, that's all!",
    },
    {
      label: 'Pay & Thank',
      text: 'Je paie par carte. Merci beaucoup, bonne journée !',
      english: "I'll pay by card. Thank you very much, have a great day!",
    },
  ],
  cafe: [
    {
      label: 'Order Coffee',
      text: "Bonjour ! Je vais prendre un allongé, s'il vous plaît.",
      english: "Hello! I'll have an americano, please.",
    },
    {
      label: 'Sit Outside',
      text: "En terrasse, s'il vous plaît. Merci beaucoup !",
      english: 'On the terrace, please. Thank you very much!',
    },
    {
      label: 'Ask Recommendation',
      text: "Qu'est-ce que vous me conseillez ce matin ?",
      english: 'What do you recommend this morning?',
    },
    {
      label: 'Ask for Bill',
      text: "Excusez-moi, je peux avoir l'addition, s'il vous plaît ?",
      english: 'Excuse me, could I get the bill, please?',
    },
  ],
};

export default function VoiceInputBar({
  locationId = 'boulangerie',
  npcId = 'marcel',
  useNativeAudio = false,
  recorder,
  stt,
  tts,
  disabled,
  onSubmit,
  onSubmitAudio,
  onBeforeListen,
}) {
  const [input, setInput] = useState('');
  const [showHelpers, setShowHelpers] = useState(false);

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

      {/* Fixed-height status row + live mic meter + Reply Ideas toggle */}
      <div className="flex min-h-[20px] items-center justify-between gap-3">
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

        <div className="flex shrink-0 items-center gap-2">
          {useNativeAudio && recorder.isRecording && (
            <div
              className="h-1.5 w-20 overflow-hidden rounded-full bg-zinc-800"
              title="Live microphone input level"
            >
              <div
                className="h-full bg-emerald-400 transition-all duration-75"
                style={{ width: `${Math.max(6, recorder.audioLevel)}%` }}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowHelpers((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-amber-200"
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
            <span>Help me reply</span>
            {showHelpers ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* On-demand Speaking Helpers (listen first or click to fill) */}
      {showHelpers && (
        <div className="grid grid-cols-1 gap-2 border-t border-white/[0.07] pt-2.5 sm:grid-cols-2">
          {quickPrompts.map((chip) => (
            <div
              key={chip.label}
              className="flex flex-col justify-between gap-1.5 rounded-lg border border-white/[0.08] bg-[#0d1017] p-2.5 text-xs"
            >
              <div>
                <span className="text-[11px] font-semibold text-amber-300">
                  {chip.label}
                </span>
                <p className="mt-0.5 font-medium text-zinc-100">“{chip.text}”</p>
                <p className="mt-0.5 text-[11px] text-zinc-400">{chip.english}</p>
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                {tts?.isSupported && (
                  <button
                    type="button"
                    onClick={() => tts.speak(chip.text, { rate: 0.85, npcId })}
                    className="inline-flex items-center gap-1 rounded bg-white/[0.05] px-2 py-0.5 text-[11px] text-zinc-200 transition-colors hover:bg-amber-500/20 hover:text-amber-200"
                  >
                    <Volume2 className="h-3 w-3" />
                    Hear
                  </button>
                )}
                <button
                  type="button"
                  disabled={disabled || (useNativeAudio && recorder.isRecording)}
                  onClick={() => {
                    setInput(chip.text);
                    setShowHelpers(false);
                  }}
                  className="rounded bg-white/[0.05] px-2 py-0.5 text-[11px] text-zinc-300 transition-colors hover:bg-white/10 disabled:opacity-40"
                >
                  Use text
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
