import { useState, useRef, useCallback, useEffect } from 'react';

function pickAudioMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function encodeMonoWav(audioBuffer, targetSampleRate = 16000) {
  const numChannels = audioBuffer.numberOfChannels;
  const srcRate = audioBuffer.sampleRate;
  const srcLen = audioBuffer.length;

  // Mix down to mono
  const mono = new Float32Array(srcLen);
  for (let c = 0; c < numChannels; c += 1) {
    const ch = audioBuffer.getChannelData(c);
    for (let i = 0; i < srcLen; i += 1) {
      mono[i] += ch[i] / numChannels;
    }
  }

  // Linear downsample to 16kHz for compact, crystal-clear speech WAV
  const ratio = srcRate / targetSampleRate;
  const outLen = Math.max(1, Math.round(srcLen / ratio));
  const pcm = new Int16Array(outLen);
  for (let i = 0; i < outLen; i += 1) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = mono[idx] ?? 0;
    const s1 = mono[Math.min(idx + 1, srcLen - 1)] ?? s0;
    const sample = Math.max(-1, Math.min(1, s0 + (s1 - s0) * frac));
    pcm[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
  }

  const buffer = new ArrayBuffer(44 + pcm.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcm.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM header size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, targetSampleRate, true);
  view.setUint32(28, targetSampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, pcm.length * 2, true);

  let offset = 44;
  for (let i = 0; i < pcm.length; i += 1) {
    view.setInt16(offset, pcm[i], true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

async function convertBlobToCleanWav(blob) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return blob;
  const ctx = new AudioCtx();
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    return encodeMonoWav(decoded, 16000);
  } finally {
    ctx.close().catch(() => {});
  }
}

export function useAudioRecorder() {
  const isSupported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  const [isRecording, setIsRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [activeMicLabel, setActiveMicLabel] = useState(null);
  const [error, setError] = useState(null);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);
  const chunksRef = useRef([]);
  const resolveStopRef = useRef(null);

  const cleanupAudio = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setAudioLevel(0);
    setIsRecording(false);
  }, []);

  useEffect(() => cleanupAudio, [cleanupAudio]);

  const startRecording = useCallback(async () => {
    if (!isSupported) {
      setError('Audio recording is not supported in this browser. Type your reply below.');
      return false;
    }

    setError(null);
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;
      const trackLabel = stream.getAudioTracks()[0]?.label || null;
      if (trackLabel) setActiveMicLabel(trackLabel);

      // Live mic level meter using Web Audio AnalyserNode
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          audioCtxRef.current = ctx;

          const data = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            if (!audioCtxRef.current) return;
            analyser.getByteTimeDomainData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i += 1) {
              const v = (data[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / data.length);
            setAudioLevel(Math.min(100, Math.round(rms * 380)));
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        }
      } catch {
        // Meter is optional
      }

      const mimeType = pickAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        const rawMime = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0];
        const rawBlob = new Blob(chunksRef.current, { type: rawMime });
        chunksRef.current = [];
        cleanupAudio();

        if (resolveStopRef.current) {
          const resolve = resolveStopRef.current;
          resolveStopRef.current = null;
          if (rawBlob.size < 400) {
            setError('Recording was too short. Speak a full French phrase, then click Stop.');
            resolve(null);
            return;
          }
          try {
            let finalBlob = rawBlob;
            try {
              finalBlob = await convertBlobToCleanWav(rawBlob);
            } catch {
              finalBlob = rawBlob;
            }
            const base64 = await blobToBase64(finalBlob);
            const audioUrl = URL.createObjectURL(finalBlob);
            resolve({
              base64,
              mimeType: finalBlob.type || rawMime,
              audioUrl,
            });
          } catch {
            setError('Could not process audio clip. Try again or type below.');
            resolve(null);
          }
        }
      };

      mediaRecorderRef.current = recorder;
      // Single clean container (no timeslice fragmentation)
      recorder.start();
      setIsRecording(true);
      return true;
    } catch (err) {
      cleanupAudio();
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setError('Microphone permission denied. Allow mic access in your browser bar or type below.');
      } else if (err?.name === 'NotFoundError') {
        setError('No microphone detected on this device.');
      } else {
        setError('Could not access microphone. Check your browser/Windows input device.');
      }
      return false;
    }
  }, [isSupported, cleanupAudio]);

  const stopRecording = useCallback(() => {
    return new Promise((resolve) => {
      const recorder = mediaRecorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        cleanupAudio();
        resolve(null);
        return;
      }
      resolveStopRef.current = resolve;
      try {
        recorder.stop();
      } catch {
        resolveStopRef.current = null;
        cleanupAudio();
        resolve(null);
      }
    });
  }, [cleanupAudio]);

  const cancelRecording = useCallback(() => {
    resolveStopRef.current = null;
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // ignore
      }
    }
    cleanupAudio();
  }, [cleanupAudio]);

  return {
    isSupported,
    isRecording,
    audioLevel,
    activeMicLabel,
    error,
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
