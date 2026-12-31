import { useState, useEffect, useRef, useCallback } from 'react';

async function readDefaultMicLabel() {
  try {
    if (!navigator?.mediaDevices?.enumerateDevices) return null;
    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioInputs = devices.filter((d) => d.kind === 'audioinput');
    const defaultMic =
      audioInputs.find((d) => d.deviceId === 'default') || audioInputs[0];
    return defaultMic?.label || null;
  } catch {
    return null;
  }
}

export function useSpeechToText({ lang = 'fr-FR' } = {}) {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState(null);
  const [micStatus, setMicStatus] = useState('idle');
  const [activeMicLabel, setActiveMicLabel] = useState(null);

  const recognitionRef = useRef(null);
  const startTimerRef = useRef(null);
  const soundDetectedRef = useRef(false);
  const micLabelRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);
    setIsSupported(Boolean(SpeechRecognition));

    return () => {
      if (startTimerRef.current) clearTimeout(startTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    if (startTimerRef.current) {
      clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    const active = recognitionRef.current;
    if (!active) {
      setIsListening(false);
      setMicStatus('idle');
      return;
    }
    try {
      active.stop();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setMicStatus('idle');
    }
  }, []);

  // Use stop() rather than abort() to avoid wedging Edge's Windows audio capture
  const abortListening = stopListening;

  const startListening = useCallback(
    ({ delayMs = 0 } = {}) => {
      const SpeechRecognition =
        typeof window !== 'undefined' &&
        (window.SpeechRecognition || window.webkitSpeechRecognition);

      if (!SpeechRecognition) {
        setError('Web Speech API is not supported in this browser. Type your reply below.');
        return;
      }

      if (startTimerRef.current) {
        clearTimeout(startTimerRef.current);
        startTimerRef.current = null;
      }

      const hadPrevious = Boolean(recognitionRef.current);
      if (recognitionRef.current) {
        const old = recognitionRef.current;
        recognitionRef.current = null;
        try {
          old.stop();
        } catch {
          // ignore
        }
      }

      setError(null);
      setTranscript('');
      setInterimTranscript('');
      soundDetectedRef.current = false;

      const launch = () => {
        const recognition = new SpeechRecognition();
        recognition.lang = lang;
        // continuous=false prevents Edge from wedging the mic after Turn 1
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognitionRef.current = recognition;

        recognition.onstart = () => {
          if (recognitionRef.current !== recognition) return;
          setIsListening(true);
          setMicStatus('audio');
          setError(null);
          readDefaultMicLabel().then((label) => {
            if (label) {
              micLabelRef.current = label;
              setActiveMicLabel(label);
            }
          });
        };

        recognition.onaudiostart = () => {
          if (recognitionRef.current !== recognition) return;
          setMicStatus('audio');
        };

        recognition.onsoundstart = () => {
          if (recognitionRef.current !== recognition) return;
          soundDetectedRef.current = true;
          setMicStatus('sound');
        };

        recognition.onspeechstart = () => {
          if (recognitionRef.current !== recognition) return;
          soundDetectedRef.current = true;
          setMicStatus('speech');
        };

        recognition.onresult = (event) => {
          if (recognitionRef.current !== recognition) return;
          let finalText = '';
          let interimText = '';

          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const result = event.results[i];
            const phrase = result[0]?.transcript || '';
            if (result.isFinal) {
              finalText += phrase;
            } else {
              interimText += phrase;
            }
          }

          if (finalText) {
            setTranscript((prev) =>
              prev ? `${prev} ${finalText.trim()}` : finalText.trim()
            );
          }
          setInterimTranscript(interimText);
        };

        recognition.onerror = (event) => {
          if (recognitionRef.current !== recognition) return;
          const code = event.error;
          const micName = micLabelRef.current ? ` (${micLabelRef.current})` : '';

          if (code === 'not-allowed' || code === 'service-not-allowed') {
            setError('Microphone permission denied. Allow mic access in your browser or type below.');
          } else if (code === 'audio-capture') {
            setError(`Could not capture audio from your microphone${micName}.`);
          } else if (code === 'no-speech') {
            setError(
              soundDetectedRef.current
                ? `Sound detected${micName}, but French speech wasn't recognized.`
                : `No audio received from default mic${micName}.`
            );
          } else if (code === 'network') {
            setError('Speech recognition network error. Use keyboard input as fallback.');
          } else if (code !== 'aborted') {
            setError(`Voice input error (${code}). Keyboard input is ready.`);
          }

          recognitionRef.current = null;
          setIsListening(false);
          setMicStatus('idle');
          setInterimTranscript('');
        };

        recognition.onend = () => {
          if (recognitionRef.current !== recognition) return;
          recognitionRef.current = null;
          setIsListening(false);
          setMicStatus('idle');
          setInterimTranscript('');
        };

        try {
          recognition.start();
        } catch {
          recognitionRef.current = null;
          setError('Could not start speech recognition. Click the mic again or type below.');
          setIsListening(false);
          setMicStatus('idle');
        }
      };

      const totalDelay = Math.max(delayMs, hadPrevious ? 220 : 0);
      if (totalDelay > 0) {
        startTimerRef.current = setTimeout(launch, totalDelay);
      } else {
        launch();
      }
    },
    [lang]
  );

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setError(null);
  }, []);

  return {
    isSupported,
    isListening,
    micStatus,
    activeMicLabel,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    abortListening,
    resetTranscript,
  };
}
