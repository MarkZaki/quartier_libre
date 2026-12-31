const DEFAULT_MODEL_CHAIN = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.0-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
];

function buildModelChain(preferredModel) {
  const list = preferredModel
    ? [preferredModel, ...DEFAULT_MODEL_CHAIN]
    : [...DEFAULT_MODEL_CHAIN];
  return Array.from(new Set(list));
}

export default async function handler(req, res) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const preferredModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL_CHAIN[0];

  if (req.method === 'GET') {
    return res.status(200).json({
      configured: Boolean(apiKey),
      model: preferredModel,
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
      code: 'NO_API_KEY',
    });
  }

  try {
    const {
      systemPrompt,
      history = [],
      userMessage,
      audioBase64,
      audioMimeType,
    } = req.body || {};

    if (!systemPrompt || (!userMessage && !audioBase64)) {
      return res
        .status(400)
        .json({ error: 'Missing systemPrompt and userMessage or audioBase64' });
    }

    const userParts = [];
    if (audioBase64) {
      userParts.push({
        inlineData: {
          mimeType: audioMimeType || 'audio/wav',
          data: audioBase64,
        },
      });
      userParts.push({
        text: 'IMPORTANT: The player (a French learner, possibly with a non-native accent) spoke the attached audio clip. 1) You MUST transcribe verbatim what they said in French into the "player_transcript" JSON field (never null). 2) If the audio is silent, cut off, or unintelligible, set "player_transcript" to "(inaudible)", set emotion to "confused" and mood_delta to 0 (do NOT get annoyed at mic glitches), and politely ask them to repeat. 3) Otherwise react naturally in character—never penalize accent, only register/word choice.',
      });
    } else {
      userParts.push({ text: userMessage });
    }

    const contents = [
      ...history.slice(-8).map((entry) => ({
        role: entry.role === 'player' ? 'user' : 'model',
        parts: [
          {
            text:
              entry.role === 'player'
                ? entry.text
                : JSON.stringify({
                    npc_reply_spoken: entry.spoken,
                    npc_reply_textbook: entry.textbook,
                    emotion: entry.emotion,
                  }),
          },
        ],
      })),
      {
        role: 'user',
        parts: userParts,
      },
    ];

    const payload = JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents,
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    });

    const modelsToTry = buildModelChain(preferredModel);
    let lastStatus = 503;
    let lastErrText = 'All Gemini models are currently busy.';

    for (const model of modelsToTry) {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const response = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });

      if (response.ok) {
        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          return res.status(200).json({ content: rawText, provider: 'gemini', model });
        }
        lastStatus = 502;
        lastErrText = `Empty response from ${model}.`;
        continue;
      }

      lastStatus = response.status;
      lastErrText = await response.text().catch(() => '');

      // Retry next model on 404 (unavailable), 429 (quota), or 503/500 (high demand)
      if (![404, 429, 500, 503].includes(response.status)) {
        break;
      }
    }

    return res.status(lastStatus).json({
      error: `Gemini API error (${lastStatus}): ${lastErrText.slice(0, 220)}`,
    });
  } catch (err) {
    return res.status(500).json({
      error: err?.message || 'Unexpected server error calling Gemini.',
    });
  }
}
