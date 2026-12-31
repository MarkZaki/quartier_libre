export default async function handler(req, res) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

  if (req.method === 'GET') {
    return res.status(200).json({
      configured: Boolean(apiKey),
      model,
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

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents,
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return res.status(response.status).json({
        error: `Gemini API error (${response.status}): ${errText.slice(0, 220)}`,
      });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return res.status(502).json({ error: 'Empty response from Gemini.' });
    }

    return res.status(200).json({ content: rawText, provider: 'gemini', model });
  } catch (err) {
    return res.status(500).json({
      error: err?.message || 'Unexpected server error calling Gemini.',
    });
  }
}
