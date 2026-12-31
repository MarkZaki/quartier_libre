import { useState } from 'react';
import locationsData from './data/locations.json';
import npcsData from './data/npcs.json';
import missionsData from './data/missions.json';
import { useGameState } from './hooks/useGameState';
import { useSpeechToText } from './hooks/useSpeechToText';
import { useTextToSpeech } from './hooks/useTextToSpeech';
import { usePwaInstall } from './hooks/usePwaInstall';
import { sendTurnToLLM, isDemoMode } from './services/llmClient';
import HudBar from './components/HudBar';
import NeighborhoodMap from './components/NeighborhoodMap';
import SceneView from './components/SceneView';
import DialogueBox from './components/DialogueBox';
import VoiceInputBar from './components/VoiceInputBar';
import CoachNoteDrawer from './components/CoachNoteDrawer';

export default function App() {
  const {
    state,
    selectLocation,
    addPlayerMessage,
    applyTurnResult,
    recordBlindfoldReveal,
    resetGame,
  } = useGameState();

  const stt = useSpeechToText({ lang: 'fr-FR' });
  const tts = useTextToSpeech();
  const pwa = usePwaInstall();

  const [isThinking, setIsThinking] = useState(false);
  const [errorBanner, setErrorBanner] = useState(null);

  const demoMode = isDemoMode();
  const activeLocation =
    locationsData.find((l) => l.id === state.activeLocationId) || locationsData[0];
  const activeNpc = npcsData[activeLocation.npcId] || npcsData.marcel;
  const activeNpcState = state.npcStates[activeNpc.id] || {
    mood: activeNpc.initialMood,
    trust: activeNpc.initialTrust,
    emotion: 'neutral',
  };
  const activeMission = missionsData.find((m) => m.id === state.activeMissionId);
  const missionCompleted = Boolean(
    activeMission && state.completedMissions.includes(activeMission.id)
  );
  const locationHistory = state.historyByLocation[activeLocation.id] || [];

  const handlePlayerSubmit = async (text) => {
    setErrorBanner(null);
    addPlayerMessage(activeLocation.id, text);
    setIsThinking(true);

    try {
      const { turn, purchasedItems } = await sendTurnToLLM({
        userMessage: text,
        location: activeLocation,
        npc: activeNpc,
        npcState: activeNpcState,
        gameState: state,
        mission: activeMission,
        history: locationHistory,
      });

      applyTurnResult({
        locationId: activeLocation.id,
        npcId: activeNpc.id,
        turn,
        purchasedItems,
      });
    } catch (err) {
      setErrorBanner(
        err?.message ||
          'Failed to reach LLM endpoint. Check your .env settings or clear VITE_LLM_API_KEY to use Demo Mode.'
      );
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0c10] text-[#e8e4dc]">
      <HudBar
        state={state}
        activeMission={activeMission}
        demoMode={demoMode}
        pwa={pwa}
        onReset={() => {
          tts.stop();
          resetGame();
        }}
      />

      <main className="mx-auto max-w-7xl px-4 py-5">
        {errorBanner && (
          <div className="mb-4 rounded-lg border border-rose-500/40 bg-rose-950/50 px-4 py-2.5 text-xs text-rose-200">
            {errorBanner}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Rail: Neighborhood Map & Coach Note */}
          <div className="flex flex-col gap-5 lg:col-span-4 xl:col-span-3">
            <NeighborhoodMap
              locations={locationsData}
              activeLocationId={state.activeLocationId}
              unlockedLocations={state.unlockedLocations}
              inventory={state.inventory}
              onSelectLocation={(id) => {
                tts.stop();
                selectLocation(id);
              }}
            />

            <CoachNoteDrawer
              note={state.latestCoachNote}
              activeMission={activeMission}
              missionCompleted={missionCompleted}
            />
          </div>

          {/* Main Stage: Scene, Blindfold Dialogue, Voice/Text Input */}
          <div className="flex flex-col gap-5 lg:col-span-8 xl:col-span-9">
            <SceneView
              location={activeLocation}
              npc={activeNpc}
              npcState={activeNpcState}
              isSpeaking={tts.isSpeaking}
            />

            <DialogueBox
              npc={activeNpc}
              history={locationHistory}
              isThinking={isThinking}
              tts={tts}
              onRevealFrench={recordBlindfoldReveal}
            />

            <VoiceInputBar
              stt={stt}
              disabled={isThinking}
              onSubmit={handlePlayerSubmit}
              onBeforeListen={() => tts.stop()}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
