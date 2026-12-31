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
  const [micStatus, setMicStatus] = useState('idle'); // idle | audio | sound | speech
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
      if (startTimerRef.current) {
        clearTimeout(startTimerRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const abortListening = useCallback(() => {
    if (startTimerRef.current) {
      clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    const active = recognitionRef.current;
    recognitionRef.current = null;
    if (active) {
      try {
        active.abort();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
    setMicStatus('idle');
    setInterimTranscript('');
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
      abortListening();
    }
  }, [abortListening]);

  const startListening = useCallback(() => {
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

    // If a previous recognition session is still tearing down, abort it first
    // and wait briefly so Chromium's single native STT service releases the mic.
    const hadPrevious = Boolean(recognitionRef.current);
    if (recognitionRef.current) {
      const old = recognitionRef.current;
      recognitionRef.current = null;
      try {
        old.abort();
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
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognitionRef.current = recognition;

      recognition.onstart = () => {
        if (recognitionRef.current !== recognition) return;
        setIsListening(true);
        setMicStatus('audio');
        setError(null);
        // Passively read the mic label without opening a competing getUserMedia stream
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
          setError(`Could not capture audio from your microphone${micName}. Check if another app is using it.`);
        } else if (code === 'no-speech') {
          if (!soundDetectedRef.current) {
            setError(
              `No audio received from your default mic${micName}. Check your browser mic setting or Windows Sound Input.`
            );
          } else {
            setError(
              `Sound was detected${micName}, but French speech wasn't recognized. Try speaking clearly in French or type below.`
            );
          }
        } else if (code === 'network') {
          setError('Speech recognition network error (Chrome/Edge requires internet for STT). Use keyboard input as fallback.');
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

    if (hadPrevious) {
      startTimerRef.current = setTimeout(launch, 150);
    } else {
      launch();
    }
  }, [lang]);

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
