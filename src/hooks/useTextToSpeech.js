import { useState, useEffect, useCallback, useRef } from 'react';

const NPC_VOICE_PROFILES = {
  marcel: {
    geminiVoice: 'Charon',
    gender: 'male',
    style: 'warm, expressive middle-aged Parisian baker',
  },
  claire: {
    geminiVoice: 'Aoede',
    gender: 'female',
    style: 'lively, witty young Parisian café server',
  },
  lucas: {
    geminiVoice: 'Puck',
    gender: 'male',
    style: 'relaxed young Parisian roommate',
  },
  agent_ratp: {
    geminiVoice: 'Kore',
    gender: 'female',
    style: 'crisp, direct Parisian metro station agent',
  },
  sophie: {
    geminiVoice: 'Aoede',
    gender: 'female',
    style: 'articulate French aerospace engineer',
  },
};

function pickBestFrenchVoice(voices, gender = 'male') {
  if (!voices || voices.length === 0) return null;

  const frFR = voices.filter((v) => v.lang?.toLowerCase() === 'fr-fr');
  const anyFr = voices.filter((v) => v.lang?.toLowerCase().startsWith('fr'));
  const pool = frFR.length > 0 ? frFR : anyFr;
  if (pool.length === 0) return null;

  const maleHints = /henri|remy|rémy|thomas|paul|claude|alain/i;
  const femaleHints = /denise|vivienne|eloise|éloïse|amélie|amelie|celeste|julie|hortense/i;
  const naturalHints = /online \(natural\)|natural|neural|google/i;

  const genderHint = gender === 'female' ? femaleHints : maleHints;

  // 1. Online/Neural + matching gender (Microsoft Henri/Denise Online Natural on Edge!)
  const bestMatch = pool.find(
    (v) => naturalHints.test(v.name) && genderHint.test(v.name)
  );
  if (bestMatch) return bestMatch;

  // 2. Any Online/Neural French voice
  const anyNatural = pool.find((v) => naturalHints.test(v.name));
  if (anyNatural) return anyNatural;

  // 3. Matching gender offline voice
  const anyGender = pool.find((v) => genderHint.test(v.name));
  if (anyGender) return anyGender;

  return pool[0];
}

function base64ToBlobUrl(base64, mimeType) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function useTextToSpeech({ preferNeural = true } = {}) {
  const browserSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [voices, setVoices] = useState([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [activeRate, setActiveRate] = useState(1.0);
  const [neuralAvailable, setNeuralAvailable] = useState(preferNeural);

  const audioElRef = useRef(null);
  const cacheRef = useRef(new Map());
  const requestIdRef = useRef(0);

  useEffect(() => {
    setNeuralAvailable(preferNeural);
  }, [preferNeural]);

  useEffect(() => {
    if (!browserSupported) return;

    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [browserSupported]);

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    if (browserSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsLoadingAudio(false);
  }, [browserSupported]);

  const speakBrowser = useCallback(
    (text, { rate = 1.0, npcId = 'marcel' } = {}) => {
      if (!browserSupported || !text) return;
      window.speechSynthesis.cancel();

      const profile = NPC_VOICE_PROFILES[npcId] || NPC_VOICE_PROFILES.marcel;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'fr-FR';
      utterance.rate = rate;
      utterance.pitch = 1.0;

      const available =
        voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const voice = pickBestFrenchVoice(available, profile.gender);
      if (voice) utterance.voice = voice;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setActiveRate(rate);
      };
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [browserSupported, voices]
  );

  const playBlobUrl = useCallback((url, rate) => {
    const audio = new Audio(url);
    audio.playbackRate = rate;
    audioElRef.current = audio;

    audio.onplay = () => {
      setIsSpeaking(true);
      setActiveRate(rate);
    };
    audio.onended = () => {
      if (audioElRef.current === audio) audioElRef.current = null;
      setIsSpeaking(false);
    };
    audio.onerror = () => {
      if (audioElRef.current === audio) audioElRef.current = null;
      setIsSpeaking(false);
    };

    return audio.play();
  }, []);

  const speak = useCallback(
    async (text, { rate = 1.0, npcId = 'marcel', skipNeural = false } = {}) => {
      if (!text) return;
      stop();

      const myReqId = requestIdRef.current;
      const profile = NPC_VOICE_PROFILES[npcId] || NPC_VOICE_PROFILES.marcel;
      const cacheKey = `${profile.geminiVoice}::${text}`;

      // 1. Instant replay from in-memory audio cache
      const cachedUrl = cacheRef.current.get(cacheKey);
      if (cachedUrl) {
        try {
          await playBlobUrl(cachedUrl, rate);
          return;
        } catch {
          // Fall through to browser TTS
        }
      }

      // 2. Try Gemini Neural TTS via /api/tts if enabled
      if (neuralAvailable && !skipNeural) {
        setIsLoadingAudio(true);
        try {
          const res = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text,
              voiceName: profile.geminiVoice,
              style: profile.style,
            }),
          });

          if (requestIdRef.current !== myReqId) return;

          if (res.ok) {
            const data = await res.json();
            if (data?.audioBase64) {
              const url = base64ToBlobUrl(
                data.audioBase64,
                data.mimeType || 'audio/wav'
              );
              cacheRef.current.set(cacheKey, url);
              setIsLoadingAudio(false);
              await playBlobUrl(url, rate);
              return;
            }
          }
        } catch {
          // Fall back cleanly to Microsoft/Google Natural browser voice
        } finally {
          if (requestIdRef.current === myReqId) {
            setIsLoadingAudio(false);
          }
        }
      }

      if (requestIdRef.current !== myReqId) return;
      speakBrowser(text, { rate, npcId });
    },
    [stop, neuralAvailable, playBlobUrl, speakBrowser]
  );

  return {
    isSupported: browserSupported || neuralAvailable,
    isSpeaking,
    isLoadingAudio,
    activeRate,
    speak,
    stop,
  };
}
