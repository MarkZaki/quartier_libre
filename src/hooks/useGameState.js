import { useReducer, useEffect, useCallback } from 'react';
import locationsData from '../data/locations.json';
import npcsData from '../data/npcs.json';
import missionsData from '../data/missions.json';

const STORAGE_KEY = 'quartier_libre_state_v1';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function buildNextDayGreeting(npc, npcState, nextDay) {
  const isRudeMemory =
    npcState?.lastRegister === 'too_informal' || (npcState?.mood ?? 55) < 42;
  const isWarmMemory = (npcState?.mood ?? 55) >= 68;

  if (npc.id === 'marcel') {
    if (isRudeMemory) {
      return {
        id: `day-${nextDay}-marcel-${Date.now()}`,
        role: 'npc',
        npcId: npc.id,
        spoken:
          "Ah, re-bonjour... On essaie d'être un peu plus poli qu'hier matin, d'accord ? Qu'est-ce que je vous mets ?",
        textbook:
          "Ah, bonjour de nouveau... Essayons d'être un peu plus poli qu'hier matin, d'accord ? Que puis-je vous servir ?",
        english:
          "Ah, hello again... Let's try to be a little more polite than yesterday morning, alright? What can I get you?",
        emotion: 'impatient',
        explanation: {
          conveyed_meaning:
            "Marcel remembers yesterday's rough start! He's giving you a second chance, with a dry Parisian nudge to keep it polite today.",
          why_said_like_that:
            "'Re-bonjour' means 'hello again', and 'On essaie de...' ('Let's try to...') is a classic French way of giving a pointed reminder without shouting.",
          key_phrases: [
            { phrase: "re-bonjour", meaning: "hello again", note: "Used when seeing someone a second time." },
            { phrase: "qu'hier matin", meaning: "than yesterday morning", note: "Comparison using 'plus ... que' + 'hier matin'." },
          ],
        },
        timestamp: '08:15',
      };
    }

    if (isWarmMemory) {
      return {
        id: `day-${nextDay}-marcel-${Date.now()}`,
        role: 'npc',
        npcId: npc.id,
        spoken:
          "Tiens, bonjour ! Ça fait plaisir de vous revoir ! J'vous mets la même chose qu'hier—une tradition et un croissant ?",
        textbook:
          "Tiens, bonjour ! Cela fait plaisir de vous revoir ! Est-ce que je vous prépare la même chose qu'hier—une baguette tradition et un croissant ?",
        english:
          "Well, hello! Nice to see you again! Shall I get you the same as yesterday—a tradition baguette and a croissant?",
        emotion: 'happy',
        explanation: {
          conveyed_meaning:
            "You're officially becoming a neighborhood regular! Marcel remembers your good manners from yesterday and greets you like a valued client.",
          why_said_like_that:
            "'Tiens !' is a warm exclamation of pleasant surprise ('Well look who it is!'), and 'la même chose qu'hier' ('the same as yesterday') is a classic regular-customer phrase.",
          key_phrases: [
            { phrase: "Tiens, bonjour !", meaning: "Well, hello!", note: "Warm, natural expression of pleasant surprise." },
            { phrase: "la même chose qu'hier", meaning: "the same as yesterday", note: "Everyday phrase once you become a regular ('un habitué')." },
          ],
        },
        timestamp: '08:15',
      };
    }
  }

  return {
    id: `day-${nextDay}-${npc.id}-${Date.now()}`,
    role: 'npc',
    npcId: npc.id,
    spoken: npc.openingLine.npc_reply_spoken,
    textbook: npc.openingLine.npc_reply_textbook,
    english: npc.openingLine.english_translation,
    emotion: npc.openingLine.emotion || 'neutral',
    explanation: npc.openingLine.explanation || null,
    timestamp: '08:15',
  };
}

function buildInitialState() {
  const marcel = npcsData.marcel;
  const initialNpcStates = Object.values(npcsData).reduce((acc, npc) => {
    acc[npc.id] = {
      mood: npc.initialMood,
      trust: npc.initialTrust,
      emotion: npc.openingLine?.emotion || 'neutral',
      lastRegister: 'neutral',
      memorySummary: `First time meeting ${npc.name}.`,
      turnsCount: 0,
    };
    return acc;
  }, {});

  return {
    day: 1,
    timeMinutes: 8 * 60 + 15, // 08:15
    euros: 24.5,
    energy: 85,
    listeningStreak: 0,
    revealedCurrentTurn: false,
    activeLocationId: 'boulangerie',
    unlockedLocations: locationsData
      .filter((loc) => loc.unlockedByDefault)
      .map((loc) => loc.id),
    activeMissionId: 'morning_boulangerie',
    completedMissions: [],
    inventory: [],
    savedPhrases: [],
    npcStates: initialNpcStates,
    historyByLocation: {
      boulangerie: [
        {
          id: 'init-marcel-1',
          role: 'npc',
          npcId: marcel.id,
          spoken: marcel.openingLine.npc_reply_spoken,
          textbook: marcel.openingLine.npc_reply_textbook,
          english: marcel.openingLine.english_translation,
          emotion: marcel.openingLine.emotion,
          explanation: marcel.openingLine.explanation || null,
          timestamp: '08:15',
        },
      ],
    },
    latestCoachNote: {
      tip: "Listen to Marcel first before revealing the text. Start with 'Bonjour monsieur' and use 'vous'.",
      registerFeedback: 'tip',
      moodDelta: 0,
      moneyDelta: 0,
      energyDelta: 0,
      lastPlayerMessage: null,
      naturalRewrite: null,
    },
  };
}

export function formatGameTime(totalMinutes) {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function loadSavedState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.npcStates || !parsed.historyByLocation) {
      return buildInitialState();
    }
    return {
      ...buildInitialState(),
      ...parsed,
      savedPhrases: Array.isArray(parsed.savedPhrases) ? parsed.savedPhrases : [],
    };
  } catch {
    return buildInitialState();
  }
}

function gameReducer(state, action) {
  switch (action.type) {
    case 'SELECT_LOCATION': {
      const { locationId } = action.payload;
      if (!state.unlockedLocations.includes(locationId)) {
        return state;
      }
      const location = locationsData.find((l) => l.id === locationId);
      const locationMission = missionsData.find((m) => m.locationId === locationId);
      const existingHistory = state.historyByLocation[locationId];
      let updatedHistory = state.historyByLocation;

      if (!existingHistory && location) {
        const npc = npcsData[location.npcId];
        if (npc?.openingLine) {
          updatedHistory = {
            ...state.historyByLocation,
            [locationId]: [
              {
                id: `init-${npc.id}-${Date.now()}`,
                role: 'npc',
                npcId: npc.id,
                spoken: npc.openingLine.npc_reply_spoken,
                textbook: npc.openingLine.npc_reply_textbook,
                english: npc.openingLine.english_translation,
                emotion: npc.openingLine.emotion || 'neutral',
                explanation: npc.openingLine.explanation || null,
                timestamp: formatGameTime(state.timeMinutes),
              },
            ],
          };
        }
      }

      return {
        ...state,
        activeLocationId: locationId,
        activeMissionId: locationMission ? locationMission.id : state.activeMissionId,
        revealedCurrentTurn: false,
        historyByLocation: updatedHistory,
      };
    }

    case 'ADD_PLAYER_MESSAGE': {
      const { locationId, text } = action.payload;
      const prevList = state.historyByLocation[locationId] || [];
      const nextStreak = state.revealedCurrentTurn
        ? state.listeningStreak
        : state.listeningStreak + 1;

      return {
        ...state,
        listeningStreak: nextStreak,
        revealedCurrentTurn: false,
        historyByLocation: {
          ...state.historyByLocation,
          [locationId]: [
            ...prevList,
            {
              id: `player-${Date.now()}`,
              role: 'player',
              text,
              timestamp: formatGameTime(state.timeMinutes),
            },
          ].slice(-24),
        },
      };
    }

    case 'APPLY_TURN_RESULT': {
      const {
        locationId,
        npcId,
        turn,
        purchasedItems = [],
        playerMessage = null,
      } = action.payload;
      const prevNpc = state.npcStates[npcId] || {
        mood: 50,
        trust: 40,
        emotion: 'neutral',
        lastRegister: 'neutral',
        memorySummary: '',
        turnsCount: 0,
      };

      const moodDelta = Number(turn.mood_delta) || 0;
      const moneyDelta = Number(turn.money_delta) || 0;
      const energyDelta = Number(turn.energy_delta) || 0;
      const trustDelta =
        moodDelta > 0 ? Math.ceil(moodDelta * 0.6) : Math.floor(moodDelta * 0.5);

      const nextTime = state.timeMinutes + 5;
      const nextMood = clamp(prevNpc.mood + moodDelta, 0, 100);
      const nextTrust = clamp(prevNpc.trust + trustDelta, 0, 100);
      const nextEuros = Math.max(0, Number((state.euros + moneyDelta).toFixed(2)));
      const nextEnergy = clamp(state.energy + energyDelta, 0, 100);

      const unlocked =
        turn.unlocked_location &&
        !state.unlockedLocations.includes(turn.unlocked_location)
          ? [...state.unlockedLocations, turn.unlocked_location]
          : state.unlockedLocations;

      const completedMissions =
        turn.mission_completed &&
        !state.completedMissions.includes(state.activeMissionId)
          ? [...state.completedMissions, state.activeMissionId]
          : state.completedMissions;

      const nextInventory =
        purchasedItems.length > 0
          ? Array.from(new Set([...state.inventory, ...purchasedItems]))
          : state.inventory;

      const prevList = state.historyByLocation[locationId] || [];
      const npcMessage = {
        id: `npc-${Date.now()}`,
        role: 'npc',
        npcId,
        spoken: turn.npc_reply_spoken,
        textbook: turn.npc_reply_textbook,
        english: turn.english_translation,
        emotion: turn.emotion || 'neutral',
        registerFeedback: turn.register_feedback,
        explanation: turn.explanation || null,
        timestamp: formatGameTime(nextTime),
      };

      let memorySummary = prevNpc.memorySummary;
      if (turn.register_feedback === 'too_informal') {
        memorySummary = 'Customer used overly informal French earlier; stay sharp.';
      } else if (turn.mission_completed) {
        memorySummary = 'Polite regular who handled the interaction smoothly.';
      } else if (moodDelta >= 8) {
        memorySummary = 'Friendly, well-mannered customer.';
      }

      return {
        ...state,
        timeMinutes: nextTime,
        euros: nextEuros,
        energy: nextEnergy,
        unlockedLocations: unlocked,
        completedMissions,
        inventory: nextInventory,
        revealedCurrentTurn: false,
        npcStates: {
          ...state.npcStates,
          [npcId]: {
            ...prevNpc,
            mood: nextMood,
            trust: nextTrust,
            emotion: turn.emotion || 'neutral',
            lastRegister: turn.register_feedback || 'appropriate',
            memorySummary,
            turnsCount: (prevNpc.turnsCount || 0) + 1,
          },
        },
        historyByLocation: {
          ...state.historyByLocation,
          [locationId]: [...prevList, npcMessage].slice(-24),
        },
        latestCoachNote: {
          tip: turn.coach_tip || 'Keep listening carefully to the cadence and register.',
          registerFeedback: turn.register_feedback || 'appropriate',
          moodDelta,
          moneyDelta,
          energyDelta,
          missionCompleted: Boolean(turn.mission_completed),
          unlockedLocation: turn.unlocked_location || null,
          lastPlayerMessage: playerMessage,
          naturalRewrite: turn.natural_rewrite || null,
        },
      };
    }

    case 'RECORD_BLINDFOLD_REVEAL': {
      if (state.revealedCurrentTurn) return state;
      return {
        ...state,
        revealedCurrentTurn: true,
        listeningStreak: Math.max(0, state.listeningStreak - 1),
      };
    }

    case 'TOGGLE_SAVE_PHRASE': {
      const item = action.payload;
      if (!item?.phrase) return state;
      const exists = state.savedPhrases.some(
        (p) => p.phrase.toLowerCase() === item.phrase.toLowerCase()
      );
      const nextPhrases = exists
        ? state.savedPhrases.filter(
            (p) => p.phrase.toLowerCase() !== item.phrase.toLowerCase()
          )
        : [
            {
              phrase: item.phrase,
              meaning: item.meaning || '',
              note: item.note || '',
              savedAt: Date.now(),
            },
            ...state.savedPhrases,
          ];
      return { ...state, savedPhrases: nextPhrases };
    }

    case 'NEXT_DAY': {
      const nextDay = state.day + 1;
      const activeLoc =
        locationsData.find((l) => l.id === state.activeLocationId) || locationsData[0];
      const activeNpc = npcsData[activeLoc.npcId] || npcsData.marcel;
      const activeNpcState = state.npcStates[activeNpc.id];

      const morningGreeting = buildNextDayGreeting(activeNpc, activeNpcState, nextDay);

      return {
        ...state,
        day: nextDay,
        timeMinutes: 8 * 60 + 15,
        euros: Number((state.euros + 15).toFixed(2)),
        energy: 90,
        inventory: [],
        completedMissions: [],
        revealedCurrentTurn: false,
        npcStates: {
          ...state.npcStates,
          [activeNpc.id]: {
            ...activeNpcState,
            emotion: morningGreeting.emotion,
          },
        },
        historyByLocation: {
          ...state.historyByLocation,
          [activeLoc.id]: [morningGreeting],
        },
        latestCoachNote: {
          tip: `Jour ${nextDay} begins (+15.00€ daily budget). Notice how ${activeNpc.name.split(' ')[0]} remembers your last visit!`,
          registerFeedback: 'tip',
          moodDelta: 0,
          moneyDelta: 15,
          energyDelta: 0,
          lastPlayerMessage: null,
          naturalRewrite: null,
        },
      };
    }

    case 'RESET_GAME': {
      return buildInitialState();
    }

    default:
      return state;
  }
}

export function useGameState() {
  const [state, dispatch] = useReducer(gameReducer, undefined, loadSavedState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const selectLocation = useCallback((locationId) => {
    dispatch({ type: 'SELECT_LOCATION', payload: { locationId } });
  }, []);

  const addPlayerMessage = useCallback((locationId, text) => {
    dispatch({ type: 'ADD_PLAYER_MESSAGE', payload: { locationId, text } });
  }, []);

  const applyTurnResult = useCallback((payload) => {
    dispatch({ type: 'APPLY_TURN_RESULT', payload });
  }, []);

  const recordBlindfoldReveal = useCallback(() => {
    dispatch({ type: 'RECORD_BLINDFOLD_REVEAL' });
  }, []);

  const toggleSavePhrase = useCallback((phraseItem) => {
    dispatch({ type: 'TOGGLE_SAVE_PHRASE', payload: phraseItem });
  }, []);

  const nextDay = useCallback(() => {
    dispatch({ type: 'NEXT_DAY' });
  }, []);

  const resetGame = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    dispatch({ type: 'RESET_GAME' });
  }, []);

  return {
    state,
    selectLocation,
    addPlayerMessage,
    applyTurnResult,
    recordBlindfoldReveal,
    toggleSavePhrase,
    nextDay,
    resetGame,
  };
}
