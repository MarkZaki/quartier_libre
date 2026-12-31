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
7. Include an "explanation" object that helps a learner understand not just the translation, but the subtext/conveyed meaning, WHY the NPC phrased it that way (spoken contractions, register, cultural etiquette), and 1-3 key phrases.
8. Output STRICT JSON ONLY (no markdown fences, no commentary) matching this exact schema:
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
  "coach_tip": "string (1 concise English sentence explaining the best phrasing or praising good French)",
  "explanation": {
    "conveyed_meaning": "string (what the NPC really means, their emotional subtext and social intent)",
    "why_said_like_that": "string (why they chose this phrasing: spoken vs textbook differences, idioms, register, or French cultural nuance)",
    "key_phrases": [
      { "phrase": "French snippet", "meaning": "English meaning", "note": "short grammar/usage note" }
    ]
  }
}`;
}

function normalizeExplanation(rawExplanation, fallbackEnglish, fallbackTip) {
  const keyPhrases = Array.isArray(rawExplanation?.key_phrases)
    ? rawExplanation.key_phrases
        .filter((item) => item && typeof item.phrase === 'string')
        .slice(0, 4)
        .map((item) => ({
          phrase: item.phrase.trim(),
          meaning: typeof item.meaning === 'string' ? item.meaning.trim() : '',
          note: typeof item.note === 'string' ? item.note.trim() : '',
        }))
    : [];

  return {
    conveyed_meaning:
      typeof rawExplanation?.conveyed_meaning === 'string' &&
      rawExplanation.conveyed_meaning.trim()
        ? rawExplanation.conveyed_meaning.trim()
        : fallbackEnglish,
    why_said_like_that:
      typeof rawExplanation?.why_said_like_that === 'string' &&
      rawExplanation.why_said_like_that.trim()
        ? rawExplanation.why_said_like_that.trim()
        : fallbackTip,
    key_phrases: keyPhrases,
  };
}

function normalizeTurnResponse(raw) {
  const emotion = VALID_EMOTIONS.has(raw?.emotion) ? raw.emotion : 'neutral';
  const english =
    typeof raw?.english_translation === 'string' && raw.english_translation.trim()
      ? raw.english_translation.trim()
      : "Sorry, I didn't quite catch that. Could you repeat?";
  const coachTip =
    typeof raw?.coach_tip === 'string' && raw.coach_tip.trim()
      ? raw.coach_tip.trim()
      : 'Nice effort—listen to the phrasing and try echoing the cadence.';

  return {
    npc_reply_spoken:
      typeof raw?.npc_reply_spoken === 'string' && raw.npc_reply_spoken.trim()
        ? raw.npc_reply_spoken.trim()
        : "Pardon, j'ai pas bien saisi. Vous pouvez répéter ?",
    npc_reply_textbook:
      typeof raw?.npc_reply_textbook === 'string' && raw.npc_reply_textbook.trim()
        ? raw.npc_reply_textbook.trim()
        : "Pardon, je n'ai pas bien compris. Pouvez-vous répéter ?",
    english_translation: english,
    emotion,
    mood_delta: Number.isFinite(Number(raw?.mood_delta)) ? Number(raw.mood_delta) : 0,
    money_delta: Number.isFinite(Number(raw?.money_delta)) ? Number(raw.money_delta) : 0,
    energy_delta: Number.isFinite(Number(raw?.energy_delta)) ? Number(raw.energy_delta) : -3,
    register_feedback:
      typeof raw?.register_feedback === 'string' ? raw.register_feedback : 'appropriate',
    unlocked_location: raw?.unlocked_location || null,
    mission_completed: Boolean(raw?.mission_completed),
    coach_tip: coachTip,
    explanation: normalizeExplanation(raw?.explanation, english, coachTip),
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
          explanation: {
            conveyed_meaning: "Claire is pushing back with playful Parisian sharpness—you got too familiar too fast by using 'tu'.",
            why_said_like_that: "'Eh oh' is a classic spoken interjection to call someone out, and 'hein' at the end adds a blunt 'alright? / right?' emphasis.",
            key_phrases: [
              { phrase: "on s'est déjà vus ?", meaning: "have we met before?", note: "Sarcastic French comeback when a stranger uses 'tu'." },
              { phrase: "Ici c'est vous, hein", meaning: "Around here it's 'vous', okay?", note: "'Hein' is a very common spoken tag for emphasis." },
            ],
          },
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
        explanation: {
          conveyed_meaning: "She's upbeat, understood your order immediately, and is heading straight to the espresso machine for you.",
          why_said_like_that: "'Ça marche !' (literally 'it walks/works') is the everyday French equivalent of 'Sounds good / You got it!'. In fast speech, 'je vous' glides into 'j'vous' and 'cela' becomes 'ça'.",
          key_phrases: [
            { phrase: "Ça marche !", meaning: "You got it! / Deal!", note: "Used constantly in shops, cafés, and casual plans." },
            { phrase: "j'vous amène ça", meaning: "I'll bring that right over to you", note: "Spoken contraction of 'je vous amène cela'." },
          ],
        },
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
        explanation: {
          conveyed_meaning:
            "Marcel feels disrespected because you addressed him casually ('tu'/'salut') as if you were buddies. He's setting a firm boundary while reminding you how hard he works.",
          why_said_like_that:
            "In France, using 'tu' with an older artisan you don't know breaks social etiquette. 'On se connaît ?' is the quintessential French retort to unwanted tutoiement. Notice how he still uses 'vous' with you ('s'il vous plaît') to model the expected distance, while speaking naturally ('Moi j'me lève').",
          key_phrases: [
            { phrase: "On se connaît ?", meaning: "Do we know each other?", note: "Classic rhetorical pushback when someone uses 'tu' inappropriately." },
            { phrase: "Moi j'me lève", meaning: "Me, I wake up...", note: "Adding 'moi' emphasizes personal effort; 'je me' contracts to 'j'me' in speech." },
          ],
        },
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
          "'I want'... Well, the king wants, but I've got a line behind you. We say 'I would like', don't we?",
        emotion: 'impatient',
        mood_delta: -10,
        money_delta: 0,
        energy_delta: -5,
        register_feedback: 'too_informal',
        unlocked_location: null,
        mission_completed: false,
        coach_tip:
          "You said 'je veux' (I want), which sounds blunt at a bakery. Try 'je voudrais' next time.",
        explanation: {
          conveyed_meaning:
            "He's mildly teasing and scolding you for sounding bossy—ordering with 'je veux' sounds like giving a command rather than making a polite request.",
          why_said_like_that:
            "French parents famously correct kids with 'Le roi dit nous voulons' / 'On ne dit pas je veux, on dit je voudrais'. Saying 'j'ai la queue derrière' ('I have a line behind you') signals he's busy and wants polite, brisk service.",
          key_phrases: [
            { phrase: "Eh ben", meaning: "Well then / Sheesh", note: "Spoken contraction of 'Eh bien', often used with dry sarcasm." },
            { phrase: "j'ai la queue derrière", meaning: "I've got a line behind you", note: "'La queue' is the normal French word for a waiting line/queue." },
            { phrase: "On dit « je voudrais »", meaning: "One says / We say 'I would like'", note: "Using 'on' makes a correction sound like a universal social rule." },
          ],
        },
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
        explanation: {
          conveyed_meaning:
            "He's not angry, just genuinely confused—he didn't understand what you said and is nudging you to try again in French.",
          why_said_like_that:
            "Notice how he drops 'ne' in negation ('j'ai pas' instead of 'je n'ai pas') and uses 'suivi' ('followed') instead of 'compris' ('understood'), which is how native speakers soften 'I didn't understand'.",
          key_phrases: [
            { phrase: "j'ai pas tout suivi", meaning: "I didn't catch all of that", note: "Dropped 'ne' in speech; 'suivre' literally means 'to follow'." },
            { phrase: "là", meaning: "there / right now (filler)", note: "Spoken French frequently adds 'là' at the end of a phrase for emphasis." },
          ],
        },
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
            explanation: {
              conveyed_meaning:
                "You completely won him over! He's genuinely delighted by your manners, hands over your order, and personally recommends his favorite neighborhood café.",
              why_said_like_that:
                "'Et voilà pour vous !' is the universal warm handoff in French shops. 'Ça vous fait...' is how prices are announced (literally 'that makes for you'), and 'Franchement, ça fait plaisir' expresses genuine, unguarded warmth.",
              key_phrases: [
                { phrase: `Ça vous fait ${priceStr} €`, meaning: `That comes to €${cost.toFixed(2)}`, note: "Standard cashier phrasing—never 'c'est le prix'." },
                { phrase: "ça fait plaisir", meaning: "it's a real pleasure / nice to see", note: "Warm everyday expression of appreciation." },
              ],
            },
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
          explanation: {
            conveyed_meaning:
              "He's happy with your polite French, rings up your pastries, and asks the classic bakery follow-up: 'Anything else with that?'",
            why_said_like_that:
              "Every French baker asks 'Et avec ceci ?' ('And with this?'). In rapid spoken French, 'autre chose' often compresses to 'aut' chose'—a great elision to train your ear on!",
            key_phrases: [
              { phrase: "Et avec ceci ?", meaning: "And anything else with that?", note: "The signature French bakery/market question after your first item." },
              { phrase: "aut' chose", meaning: "something else", note: "Spoken elision of 'autre chose' (the 're' disappears before a consonant)." },
            ],
          },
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
        explanation: {
          conveyed_meaning:
            "He's serving you anyway, but he's slightly miffed that you just named items without 'Bonjour', 'Je voudrais', or 'S'il vous plaît'.",
          why_said_like_that:
            "In France, politeness markers aren't optional fluff—they're social grease. Notice the spoken contractions 'p'tit' ('petit') and dropped 'ne' in 'ça coûte rien' ('cela ne coûte rien').",
          key_phrases: [
            { phrase: "Un p'tit", meaning: "a little", note: "Spoken contraction of 'un petit', used to soften a gentle critique." },
            { phrase: "ça coûte rien", meaning: "it doesn't cost anything", note: "Dropped 'ne' from 'cela ne coûte rien'—very idiomatic." },
          ],
        },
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
            "Merci à vous ! Allez, bonne journée, et passez donc au Café de la Place si vous avez le temps !",
          npc_reply_textbook:
            "Je vous remercie ! Passez une excellente journée, et n'hésitez pas à aller au Café de la Place si vous avez le temps !",
          english_translation:
            "Thank you! Have a great day, and do stop by Café de la Place if you have time!",
          emotion: 'impressed',
          mood_delta: 12,
          money_delta: 0,
          energy_delta: 10,
          register_feedback: 'polite_bonus',
          unlocked_location: 'cafe',
          mission_completed: true,
          coach_tip:
            "Bravo! Closing with 'Merci, bonne journée' is essential in French shops. You've unlocked Le Café!",
          explanation: {
            conveyed_meaning:
              "A warm, satisfied send-off! Because you closed the interaction politely, he treats you like a neighborhood regular and points you toward Le Café.",
            why_said_like_that:
              "'Merci à vous' mirrors your thanks back politely. 'Allez, bonne journée' uses 'Allez' (literally 'go') as a friendly verbal send-off—like 'Alright then, have a good one!'—and 'passez donc' adds warm encouragement.",
            key_phrases: [
              { phrase: "Merci à vous", meaning: "Thank YOU", note: "Polite way to return someone's 'merci'." },
              { phrase: "Allez, bonne journée", meaning: "Alright, have a great day!", note: "'Allez' is a warm conversational closer, not a command to leave." },
              { phrase: "passez donc", meaning: "do drop by", note: "Adding 'donc' to an imperative makes an invitation warmer." },
            ],
          },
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
        explanation: {
          conveyed_meaning:
            "He's surprised you're saying goodbye before buying anything, and playfully tries to tempt you with a croissant.",
          why_said_like_that:
            "In spoken French, 'ne' is dropped before 'même pas' ('Vous prenez même pas...' = 'You're not even taking...').",
          key_phrases: [
            { phrase: "même pas", meaning: "not even", note: "Often paired with dropped 'ne' in everyday spoken French." },
          ],
        },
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
        explanation: {
          conveyed_meaning:
            "He's gladly rattling off his morning prices and highlighting that everything just came out of the oven.",
          why_said_like_that:
            "In French shops, prices are usually stated with 'être à' ('est à 1,30 €') rather than 'coûte'. Repeating 'tout' in 'Tout est encore tout chaud' is an affectionate, natural intensifier ('piping hot').",
          key_phrases: [
            { phrase: "est à 1,30 €", meaning: "is €1.30", note: "'Être à + price' is the most natural way to state prices in speech." },
            { phrase: "tout chaud", meaning: "piping hot / fresh from the oven", note: "'Tout + adjective' intensifies it warmly." },
          ],
        },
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
        explanation: {
          conveyed_meaning:
            "Your greeting/compliment put him in a great mood—he proudly mentions his artisanal ingredients and suggests the classic morning combo.",
          why_said_like_that:
            "Shopkeepers use 'je vous mets...' (literally 'I put for you...') to mean 'Shall I bag/get you...?'. 'Beurre AOP' refers to protected-origin French butter, a huge point of pride for bakers.",
          key_phrases: [
            { phrase: "j'vous mets...", meaning: "shall I get/bag you...?", note: "Spoken contraction of 'je vous mets'—universal at bakeries and markets." },
            { phrase: "levain maison", meaning: "house-made sourdough starter", note: "'Maison' after a noun means 'homemade / in-house'." },
          ],
        },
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
      explanation: {
        conveyed_meaning:
          "He's politely nodding along to your remark and steering the conversation back to taking your morning order.",
        why_said_like_that:
          "'Mais dites-moi' ('Tell me...') is a polite conversational pivot in French, and 'qu'est-ce que j'vous sers' is the relaxed spoken version of 'que puis-je vous servir'.",
        key_phrases: [
          { phrase: "Mais dites-moi", meaning: "Tell me / So...", note: "Polite bridge to redirect a conversation using 'vous'." },
          { phrase: "qu'est-ce que j'vous sers", meaning: "what can I serve you", note: "Spoken compression of 'qu'est-ce que je vous sers'." },
        ],
      },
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
