import { useState, useEffect, useCallback, useRef } from 'react';

function pickBestFrenchVoice(voices) {
  if (!voices || voices.length === 0) return null;

  const frFR = voices.filter((v) => v.lang?.toLowerCase() === 'fr-fr');
  const anyFr = voices.filter((v) => v.lang?.toLowerCase().startsWith('fr'));

  const pool = frFR.length > 0 ? frFR : anyFr;
  if (pool.length === 0) return null;

  // Prefer natural/neural/Google/Thomas/Denise voices if available
  const preferred = pool.find((v) =>
    /google|natural|neural|thomas|henri|denise|amélie|paul/i.test(v.name)
  );
  return preferred || pool[0];
}

export function useTextToSpeech() {
  const isSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeRate, setActiveRate] = useState(1.0);
  const utteranceRef = useRef(null);

  useEffect(() => {
    if (!isSupported) return;

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      setVoices(available);
      setSelectedVoice(pickBestFrenchVoice(available));
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [isSupported]);

  const speak = useCallback(
    (text, { rate = 1.0 } = {}) => {
      if (!isSupported || !text) return;

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'fr-FR';
      utterance.rate = rate;
      utterance.pitch = 1.0;

      const voice = selectedVoice || pickBestFrenchVoice(window.speechSynthesis.getVoices());
      if (voice) {
        utterance.voice = voice;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
        setActiveRate(rate);
      };
      utterance.onend = () => {
        setIsSpeaking(false);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [isSupported, selectedVoice]
  );

  return {
    isSupported,
    isSpeaking,
    activeRate,
    selectedVoiceName: selectedVoice?.name || (voices.length ? 'Default fr-FR' : 'Browser TTS'),
    speak,
    stop,
  };
}
