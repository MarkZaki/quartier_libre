const TTS_MODELS = [
  'gemini-2.5-flash-preview-tts',
  'gemini-2.5-pro-preview-tts',
];

function pcmBase64ToWavBase64(pcmBase64, sampleRate = 24000, channels = 1) {
  const pcmBuf = Buffer.from(pcmBase64, 'base64');
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuf.length, 40);

  return Buffer.concat([header, pcmBuf]).toString('base64');
}

export default async function handler(req, res) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!apiKey) {
    return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
  }

  try {
    const { text, voiceName = 'Charon', style = 'natural Parisian French' } =
      req.body || {};

    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Missing text' });
    }

    const payload = JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `Speak the following French line aloud in ${style}, with authentic Parisian intonation and clear articulation. Output ONLY the spoken line:\n\n${text}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName,
            },
          },
        },
      },
    });

    let lastStatus = 503;
    let lastErr = '';

    for (const model of TTS_MODELS) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });

      if (!response.ok) {
        lastStatus = response.status;
        lastErr = await response.text().catch(() => '');
        if (![404, 429, 500, 503].includes(response.status)) break;
        continue;
      }

      const data = await response.json();
      const inline =
        data?.candidates?.[0]?.content?.parts?.[0]?.inlineData ||
        data?.candidates?.[0]?.content?.parts?.[0]?.inline_data;

      if (!inline?.data) continue;

      const mime = inline.mimeType || inline.mime_type || 'audio/L16;rate=24000';
      if (mime.toLowerCase().includes('l16') || mime.toLowerCase().includes('pcm')) {
        const rateMatch = mime.match(/rate=(\d+)/i);
        const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
        const wavBase64 = pcmBase64ToWavBase64(inline.data, sampleRate, 1);
        return res.status(200).json({
          audioBase64: wavBase64,
          mimeType: 'audio/wav',
          model,
        });
      }

      return res.status(200).json({
        audioBase64: inline.data,
        mimeType: mime,
        model,
      });
    }

    return res.status(lastStatus).json({
      error: `Gemini TTS unavailable (${lastStatus}): ${lastErr.slice(0, 160)}`,
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'TTS server error' });
  }
}
