const VALID_EMOTIONS = new Set([
  'neutral',
  'happy',
  'confused',
  'annoyed',
  'impatient',
  'impressed',
]);

export function isDemoMode() {
  return !import.meta.env.VITE_LLM_API_KEY?.trim();
}

export function buildSystemPrompt({ location, npc, npcState, gameState, mission }) {
  const menuText = (location.menu || [])
    .map((m) => `- ${m.item}: ${m.price.toFixed(2)}€`)
    .join('\n');

  return `You are ${npc.name} (${npc.role}, age ${npc.age}) in the French language life-sim game "Quartier Libre".
Location: ${location.name} (${location.subtitle}, ${location.district}).
Persona: ${npc.persona}
Expected social register: "${npc.defaultRegister}" ("vous" = formal/polite, "tu" = casual).
Current NPC state: Mood ${npcState.mood}/100, Trust ${npcState.trust}/100, Memory: "${npcState.memorySummary}".
Player state: ${gameState.euros.toFixed(2)}€, Energy ${gameState.energy}/100, Inventory: [${gameState.inventory.join(', ') || 'empty'}].
Active mission: ${mission ? `${mission.title} — ${mission.summary}` : 'Free roam'}.
Available items & prices:
${menuText || 'None'}

RULES:
1. Stay 100% in character as ${npc.name}. NEVER break character in your French replies.
2. React naturally to register mistakes: if expected register is "vous" and the player uses "tu", "salut", or blunt "je veux", drop mood_delta (-8 to -18) and respond like a real Parisian (e.g., "On se connaît ?").
3. If the player speaks unclear French or English, stay in character ("Pardon, j'ai pas bien compris...") with emotion "confused" and guide them gently in coach_tip.
4. Provide TWO French versions of your reply:
   - "npc_reply_spoken": natural everyday spoken Parisian French (contractions, dropped "ne", natural fillers).
   - "npc_reply_textbook": clean, formal textbook French with the exact same meaning.
5. Keep replies concise (1-2 sentences) so they are ideal for listening-first TTS playback.
6. Set "mission_completed": true and "unlocked_location": "cafe" once the player politely completes a purchase (or orders + pays/thanks) at La Boulangerie without offending Marcel.
7. Output STRICT JSON ONLY (no markdown fences, no commentary) matching this exact schema:
{
  "npc_reply_spoken": "string",
  "npc_reply_textbook": "string",
  "english_translation": "string",
  "emotion": "neutral" | "happy" | "confused" | "annoyed" | "impatient" | "impressed",
  "mood_delta": number,
  "money_delta": number,
  "energy_delta": number,
  "register_feedback": "appropriate" | "too_informal" | "too_formal" | "polite_bonus" | "unclear",
  "unlocked_location": null | "cafe",
  "mission_completed": boolean,
  "coach_tip": "string (1 concise English sentence explaining the best phrasing or praising good French)"
}`;
}

function normalizeTurnResponse(raw) {
  const emotion = VALID_EMOTIONS.has(raw?.emotion) ? raw.emotion : 'neutral';
  return {
    npc_reply_spoken:
      typeof raw?.npc_reply_spoken === 'string' && raw.npc_reply_spoken.trim()
        ? raw.npc_reply_spoken.trim()
        : "Pardon, j'ai pas bien saisi. Vous pouvez répéter ?",
    npc_reply_textbook:
      typeof raw?.npc_reply_textbook === 'string' && raw.npc_reply_textbook.trim()
        ? raw.npc_reply_textbook.trim()
        : "Pardon, je n'ai pas bien compris. Pouvez-vous répéter ?",
    english_translation:
      typeof raw?.english_translation === 'string' && raw.english_translation.trim()
        ? raw.english_translation.trim()
        : "Sorry, I didn't quite catch that. Could you repeat?",
    emotion,
    mood_delta: Number.isFinite(Number(raw?.mood_delta)) ? Number(raw.mood_delta) : 0,
    money_delta: Number.isFinite(Number(raw?.money_delta)) ? Number(raw.money_delta) : 0,
    energy_delta: Number.isFinite(Number(raw?.energy_delta)) ? Number(raw.energy_delta) : -3,
    register_feedback:
      typeof raw?.register_feedback === 'string' ? raw.register_feedback : 'appropriate',
    unlocked_location: raw?.unlocked_location || null,
    mission_completed: Boolean(raw?.mission_completed),
    coach_tip:
      typeof raw?.coach_tip === 'string' && raw.coach_tip.trim()
        ? raw.coach_tip.trim()
        : 'Nice effort—listen to the phrasing and try echoing the cadence.',
  };
}

function extractJson(text) {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]);
    }
    throw new Error('Could not parse JSON from LLM response');
  }
}

/**
 * Interactive local simulation for La Boulangerie (and unlocked Le Café)
 * when no VITE_LLM_API_KEY is configured.
 */
function generateMockTurn({ userMessage, location, npcState, gameState }) {
  const msg = userMessage.trim();
  const lower = msg.toLowerCase();

  // Detect register & politeness cues
  const usesTu = /\b(tu|t'as|toi|ton|ta|tes|salut|coucou|mec|pote|donne-moi|file-moi)\b/i.test(lower);
  const usesJeVeux = /\bje veux\b/i.test(lower);
  const usesPoliteOrder =
    /\b(je voudrais|j'aimerais|pourrais-je|est-ce que je pourrais|je vais prendre|s'il vous pla[iî]t|svp)\b/i.test(
      lower
    );
  const usesGreeting = /\b(bonjour|bonsoir|monsieur|madame)\b/i.test(lower);
  const usesThanksOrBye =
    /\b(merci|bonne journ[ée]e|au revoir|[àa] bient[ôo]t|parfait|super|voil[àa]|carte|esp[èe]ces|payer|sans contact)\b/i.test(
      lower
    );
  const asksPriceOrMenu =
    /\b(combien|prix|co[ûu]te|menu|qu'est-ce que|vous avez|avez-vous|frais|chaud)\b/i.test(lower);
  const isCompliment =
    /\b(d[ée]licieux|bon|excellent|magnifique|sent bon|superbe|j'adore|meilleur)\b/i.test(lower);

  const wantsBaguette = /\b(baguette|tradition|pain)\b/i.test(lower);
  const wantsCroissant = /\bcroissant/i.test(lower);
  const wantsPainChoc = /\bpain au chocolat|chocolatine\b/i.test(lower);
  const wantsEclair = /\b[ée]clair\b/i.test(lower);
  const orderedSomething =
    wantsBaguette || wantsCroissant || wantsPainChoc || wantsEclair;

  const isMostlyEnglish =
    /\b(hello|hi|please|want|can i|how much|bread|thanks|thank you|give me)\b/i.test(lower) &&
    !usesGreeting &&
    !usesPoliteOrder &&
    !orderedSomething;

  const purchasedItems = [];
  let cost = 0;
  if (wantsBaguette) {
    purchasedItems.push('Baguette tradition');
    cost += 1.3;
  }
  if (wantsCroissant) {
    purchasedItems.push('Croissant au beurre');
    cost += 1.4;
  }
  if (wantsPainChoc) {
    purchasedItems.push('Pain au chocolat');
    cost += 1.5;
  }
  if (wantsEclair) {
    purchasedItems.push('Éclair au café');
    cost += 3.2;
  }

  // Le Café preview branch
  if (location.id === 'cafe') {
    if (usesTu) {
      return {
        turn: {
          npc_reply_spoken: "Eh oh, on s'est déjà vus ? Ici c'est vous, hein.",
          npc_reply_textbook: "Excusez-moi, nous connaissons-nous ? Ici, on utilise le vouvoiement.",
          english_translation: "Hey now, have we met? Around here it's 'vous', alright.",
          emotion: 'annoyed',
          mood_delta: -12,
          money_delta: 0,
          energy_delta: -4,
          register_feedback: 'too_informal',
          unlocked_location: null,
          mission_completed: false,
          coach_tip: "Even at a casual Parisian café, start with 'vous' with staff until invited to use 'tu'.",
        },
        purchasedItems: [],
      };
    }
    return {
      turn: {
        npc_reply_spoken: "Ça marche ! Un allongé bien serré, j'vous amène ça tout de suite.",
        npc_reply_textbook: "Très bien ! Un café allongé, je vous apporte cela tout de suite.",
        english_translation: "You got it! One strong americano, I'll bring that right over.",
        emotion: 'happy',
        mood_delta: 8,
        money_delta: -2.8,
        energy_delta: 12,
        register_feedback: 'appropriate',
        unlocked_location: null,
        mission_completed: false,
        coach_tip: "Notice how Claire contracts 'je vous' into 'j'vous' in rapid spoken French!",
      },
      purchasedItems: ['Un allongé'],
    };
  }

  // 1. Register violation: Tu / Salut to Marcel
  if (usesTu) {
    return {
      turn: {
        npc_reply_spoken:
          "Pardon ? On se connaît ? Moi j'me lève à quatre heures, un peu de respect, s'il vous plaît.",
        npc_reply_textbook:
          "Pardon ? Nous connaissons-nous ? Je me lève à quatre heures du matin, un peu de respect, s'il vous plaît.",
        english_translation:
          "Excuse me? Do we know each other? I wake up at 4 AM—a little respect, please.",
        emotion: 'annoyed',
        mood_delta: -15,
        money_delta: 0,
        energy_delta: -5,
        register_feedback: 'too_informal',
        unlocked_location: null,
        mission_completed: false,
        coach_tip:
          "Avoid 'tu' or 'salut' with shopkeepers in France. Try 'Bonjour monsieur, je voudrais...'.",
      },
      purchasedItems: [],
    };
  }

  // 2. Blunt "je veux"
  if (usesJeVeux) {
    return {
      turn: {
        npc_reply_spoken:
          "« Je veux »... Eh ben, le roi veut, mais moi j'ai la queue derrière. On dit « je voudrais », non ?",
        npc_reply_textbook:
          "« Je veux »... Eh bien, j'ai d'autres clients qui attendent. On dit plutôt « je voudrais », n'est-ce pas ?",
        english_translation:
          "'I want'... Well, I've got a line behind you. We say 'I would like', don't we?",
        emotion: 'impatient',
        mood_delta: -10,
        money_delta: 0,
        energy_delta: -5,
        register_feedback: 'too_informal',
        unlocked_location: null,
        mission_completed: false,
        coach_tip:
          "You said 'je veux' (I want), which sounds blunt at a bakery. Try 'je voudrais' next time.",
      },
      purchasedItems: [],
    };
  }

  // 3. English or unintelligible input
  if (isMostlyEnglish || msg.length < 2) {
    return {
      turn: {
        npc_reply_spoken:
          "Euh... pardon, j'ai pas tout suivi là. En français, qu'est-ce que vous voulez ?",
        npc_reply_textbook:
          "Excusez-moi, je n'ai pas tout compris. En français, que désirez-vous ?",
        english_translation:
          "Uh... sorry, I didn't quite follow that. In French, what would you like?",
        emotion: 'confused',
        mood_delta: -3,
        money_delta: 0,
        energy_delta: -4,
        register_feedback: 'unclear',
        unlocked_location: null,
        mission_completed: false,
        coach_tip:
          "Try answering in French! For example: 'Bonjour monsieur, je voudrais une baguette tradition et un croissant, s'il vous plaît.'",
      },
      purchasedItems: [],
    };
  }

  // 4. Ordering pastries
  if (orderedSomething) {
    const alreadyHasItems = gameState.inventory.length > 0;
    const combinedItems = Array.from(new Set([...gameState.inventory, ...purchasedItems]));
    const hasBothMissionItems =
      combinedItems.includes('Baguette tradition') &&
      combinedItems.includes('Croissant au beurre');

    if (usesPoliteOrder || usesGreeting) {
      const priceStr = cost.toFixed(2).replace('.', ',');
      const completeNow = hasBothMissionItems && (usesThanksOrBye || npcState.turnsCount >= 1);

      if (completeNow) {
        return {
          turn: {
            npc_reply_spoken: `Et voilà pour vous ! Ça vous fait ${priceStr} €. Franchement, ça fait plaisir des clients polis comme vous. Passez au Café de la Place après !`,
            npc_reply_textbook: `Voici votre commande. Cela vous fait ${priceStr} euros. C'est un plaisir de servir des clients aussi polis. Passez donc au Café de la Place ensuite !`,
            english_translation: `Here you go! That'll be €${cost.toFixed(2)}. Honestly, it's a pleasure having polite customers like you. Stop by Café de la Place afterward!`,
            emotion: 'impressed',
            mood_delta: 14,
            money_delta: -cost,
            energy_delta: 10,
            register_feedback: 'polite_bonus',
            unlocked_location: 'cafe',
            mission_completed: true,
            coach_tip:
              "Superb! Polite 'vous' + 'je voudrais' won Marcel over, completed your mission, and unlocked Le Café.",
          },
          purchasedItems,
        };
      }

      const itemSummary = purchasedItems.join(' et ').toLowerCase();
      return {
        turn: {
          npc_reply_spoken: `Très bien, ${itemSummary}—ça marche ! Ça vous fait ${priceStr} €. Et avec ceci, vous voulez aut' chose ?`,
          npc_reply_textbook: `Très bien, ${itemSummary}. Cela vous fait ${priceStr} euros. Désirez-vous autre chose avec ceci ?`,
          english_translation: `Very well, ${itemSummary}—coming right up! That comes to €${cost.toFixed(2)}. Would you like anything else with that?`,
          emotion: 'happy',
          mood_delta: 10,
          money_delta: -cost,
          energy_delta: -2,
          register_feedback: 'polite_bonus',
          unlocked_location: null,
          mission_completed: false,
          coach_tip: hasBothMissionItems
            ? "Great phrasing! Wrap up the purchase with 'Non merci, c'est tout. Je paie par carte, bonne journée !' to finish the mission."
            : alreadyHasItems
              ? "Nice polite order! Say 'C'est tout, merci !' to complete your checkout."
              : "Great use of polite French! If you also need a croissant or baguette tradition for your mission, ask for it now.",
        },
        purchasedItems,
      };
    }

    // Ordered item without "je voudrais" or "bonjour"
    const priceStr = cost.toFixed(2).replace('.', ',');
    return {
      turn: {
        npc_reply_spoken: `Bon... ${purchasedItems.join(' et ')}, ça fait ${priceStr} €. Un p'tit « s'il vous plaît », ça coûte rien, vous savez.`,
        npc_reply_textbook: `Bien... ${purchasedItems.join(' et ')}, cela fait ${priceStr} euros. Un petit « s'il vous plaît » ne coûte rien, vous savez.`,
        english_translation: `Alright... ${purchasedItems.join(' and ')}, that's €${cost.toFixed(2)}. A little 'please' doesn't cost anything, you know.`,
        emotion: 'impatient',
        mood_delta: -4,
        money_delta: -cost,
        energy_delta: -3,
        register_feedback: 'too_informal',
        unlocked_location: null,
        mission_completed: false,
        coach_tip:
          "You got your order, but adding 'Je voudrais...' and 's'il vous plaît' will boost Marcel's mood and trust.",
      },
      purchasedItems,
    };
  }

  // 5. Paying / thanking / wrapping up after ordering
  if (usesThanksOrBye) {
    if (gameState.inventory.length > 0) {
      return {
        turn: {
          npc_reply_spoken:
            "Merci à vous ! Gardez la monnaie... ah non, c'est moi qui rends ! Allez, bonne journée, passez donc au Café de la Place !",
          npc_reply_textbook:
            "Je vous remercie ! Passez une excellente journée, et n'hésitez pas à aller au Café de la Place !",
          english_translation:
            "Thank you! Have a great day, and do stop by Café de la Place!",
          emotion: 'impressed',
          mood_delta: 12,
          money_delta: 0,
          energy_delta: 10,
          register_feedback: 'polite_bonus',
          unlocked_location: 'cafe',
          mission_completed: true,
          coach_tip:
            "Bravo! Closing with 'Merci, bonne journée' is essential in French shops. You've unlocked Le Café!",
        },
        purchasedItems: [],
      };
    }

    return {
      turn: {
        npc_reply_spoken:
          "Oh, vous partez déjà ? Vous prenez même pas un p'tit croissant ?",
        npc_reply_textbook:
          "Oh, vous partez déjà ? Vous ne prenez même pas un petit croissant ?",
        english_translation:
          "Oh, leaving already? You're not even grabbing a little croissant?",
        emotion: 'confused',
        mood_delta: 2,
        money_delta: 0,
        energy_delta: -2,
        register_feedback: 'appropriate',
        unlocked_location: null,
        mission_completed: false,
        coach_tip:
          "Polite tone! Before leaving, try ordering: 'Je voudrais une baguette tradition et un croissant, s'il vous plaît.'",
      },
      purchasedItems: [],
    };
  }

  // 6. Asking prices or what's available
  if (asksPriceOrMenu) {
    return {
      turn: {
        npc_reply_spoken:
          "Alors, la tradition est à 1,30 €, le croissant au beurre à 1,40 €, et le pain au chocolat à 1,50 €. Tout est encore tout chaud !",
        npc_reply_textbook:
          "La baguette tradition coûte 1,30 euro, le croissant au beurre 1,40 euro, et le pain au chocolat 1,50 euro. Tout est encore chaud !",
        english_translation:
          "So, the tradition baguette is €1.30, the butter croissant is €1.40, and the pain au chocolat is €1.50. Everything is still piping hot!",
        emotion: 'happy',
        mood_delta: 5,
        money_delta: 0,
        energy_delta: -2,
        register_feedback: 'appropriate',
        unlocked_location: null,
        mission_completed: false,
        coach_tip:
          "Great question! Now order politely with 'Je voudrais une baguette tradition et un croissant, s'il vous plaît.'",
      },
      purchasedItems: [],
    };
  }

  // 7. Complimenting or greeting nicely
  if (isCompliment || usesGreeting) {
    return {
      turn: {
        npc_reply_spoken:
          "Ah, bonjour ! Merci bien, c'est du beurre AOP et du levain maison. Alors, j'vous mets une tradition et un croissant ?",
        npc_reply_textbook:
          "Ah, bonjour ! Merci beaucoup, j'utilise du beurre AOP et du levain maison. Alors, est-ce que je vous prépare une baguette tradition et un croissant ?",
        english_translation:
          "Ah, hello! Thank you kindly, it's PDO butter and house sourdough. So, shall I get you a tradition baguette and a croissant?",
        emotion: 'happy',
        mood_delta: 8,
        money_delta: 0,
        energy_delta: -2,
        register_feedback: 'polite_bonus',
        unlocked_location: null,
        mission_completed: false,
        coach_tip:
          "Warm Parisian opening! Reply with 'Oui s'il vous plaît, je voudrais une tradition et un croissant.'",
      },
      purchasedItems: [],
    };
  }

  // 8. Default conversational fallback
  return {
    turn: {
      npc_reply_spoken:
        "Hmm, d'accord... Mais dites-moi, qu'est-ce que j'vous sers ce matin ? Une tradition ? Un croissant ?",
      npc_reply_textbook:
        "Hmm, d'accord... Mais dites-moi, que puis-je vous servir ce matin ? Une baguette tradition ? Un croissant ?",
      english_translation:
        "Hmm, alright... Tell me, what can I get for you this morning? A tradition baguette? A croissant?",
      emotion: 'neutral',
      mood_delta: 0,
      money_delta: 0,
      energy_delta: -3,
      register_feedback: 'appropriate',
      unlocked_location: null,
      mission_completed: false,
      coach_tip:
        "Try steering back to your order: 'Je voudrais une baguette tradition et un croissant, s'il vous plaît.'",
    },
    purchasedItems: [],
  };
}

export async function sendTurnToLLM({
  userMessage,
  location,
  npc,
  npcState,
  gameState,
  mission,
  history = [],
}) {
  const apiKey = import.meta.env.VITE_LLM_API_KEY?.trim();
  const apiUrl =
    import.meta.env.VITE_LLM_API_URL?.trim() ||
    'https://api.openai.com/v1/chat/completions';
  const model = import.meta.env.VITE_LLM_MODEL?.trim() || 'gpt-4o-mini';

  // Fallback to smart interactive Demo Mode when no API key is set
  if (!apiKey) {
    await new Promise((resolve) => setTimeout(resolve, 480));
    const mock = generateMockTurn({ userMessage, location, npcState, gameState });
    return {
      turn: normalizeTurnResponse(mock.turn),
      purchasedItems: mock.purchasedItems,
      usedMock: true,
    };
  }

  const systemPrompt = buildSystemPrompt({
    location,
    npc,
    npcState,
    gameState,
    mission,
  });

  const formattedHistory = history.slice(-8).map((entry) => ({
    role: entry.role === 'player' ? 'user' : 'assistant',
    content:
      entry.role === 'player'
        ? entry.text
        : JSON.stringify({
            npc_reply_spoken: entry.spoken,
            npc_reply_textbook: entry.textbook,
            emotion: entry.emotion,
          }),
  }));

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        ...formattedHistory,
        { role: 'user', content: userMessage },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`LLM API error (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Empty response from LLM endpoint.');
  }

  const parsed = extractJson(content);
  return {
    turn: normalizeTurnResponse(parsed),
    purchasedItems: [],
    usedMock: false,
  };
}
