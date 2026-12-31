import { useReducer, useEffect, useCallback } from 'react';
import locationsData from '../data/locations.json';
import npcsData from '../data/npcs.json';

const STORAGE_KEY = 'quartier_libre_state_v1';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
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
      tip: "Blindfold Mode is active! Listen to Marcel first before revealing the French text. Remember to greet him with 'Bonjour' and use 'vous'.",
      registerFeedback: 'tip',
      moodDelta: 0,
      moneyDelta: 0,
      energyDelta: 0,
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
      const { locationId, npcId, turn, purchasedItems = [] } = action.payload;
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
        memorySummary = 'Polite regular who bought morning pastries smoothly.';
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
    resetGame,
  };
}
