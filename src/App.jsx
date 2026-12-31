import { useState, useEffect } from 'react';
import locationsData from './data/locations.json';
import npcsData from './data/npcs.json';
import missionsData from './data/missions.json';
import lessonsData from './data/lessons.json';
import { useGameState } from './hooks/useGameState';
import { useSpeechToText } from './hooks/useSpeechToText';
import { useAudioRecorder } from './hooks/useAudioRecorder';
import { useTextToSpeech } from './hooks/useTextToSpeech';
import { usePwaInstall } from './hooks/usePwaInstall';
import {
  sendTurnToLLM,
  getEngineMode,
  checkServerGeminiStatus,
} from './services/llmClient';
import HudBar from './components/HudBar';
import NeighborhoodMap from './components/NeighborhoodMap';
import PhrasebookDrawer from './components/PhrasebookDrawer';
import TutorPrepCard from './components/TutorPrepCard';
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
    toggleSavePhrase,
    nextDay,
    resetGame,
  } = useGameState();

  const stt = useSpeechToText({ lang: 'fr-FR' });
  const recorder = useAudioRecorder();
  const pwa = usePwaInstall();

  const [isThinking, setIsThinking] = useState(false);
  const [errorBanner, setErrorBanner] = useState(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [phrasebookOpen, setPhrasebookOpen] = useState(false);
  const [lastAudioUrl, setLastAudioUrl] = useState(null);

  const initialMode = getEngineMode();
  const [engineMode, setEngineMode] = useState(initialMode);

  useEffect(() => {
    if (initialMode !== 'gemini-proxy') return;
    checkServerGeminiStatus().then(({ configured }) => {
      setEngineMode(configured ? 'gemini-proxy' : 'demo');
    });
  }, [initialMode]);

  const useNativeAudio =
    engineMode === 'gemini-local' || engineMode === 'gemini-proxy';
  const tts = useTextToSpeech({ preferNeural: useNativeAudio });

  const activeLocation =
    locationsData.find((l) => l.id === state.activeLocationId) || locationsData[0];
  const activeLesson = lessonsData[activeLocation.id] || null;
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

  const [showPrep, setShowPrep] = useState(
    () => Boolean(lessonsData[state.activeLocationId]) && locationHistory.length <= 1
  );

  const handlePlayerSubmit = async (text) => {
    setErrorBanner(null);
    setLastAudioUrl(null);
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
        playerMessage: text,
      });
    } catch (err) {
      setErrorBanner(
        err?.message ||
          'Failed to reach Gemini API. Check your API key or clear .env to use Demo Mode.'
      );
    } finally {
      setIsThinking(false);
    }
  };

  const handlePlayerAudioSubmit = async ({ base64, mimeType, audioUrl }) => {
    setErrorBanner(null);
    setLastAudioUrl(audioUrl || null);
    setIsThinking(true);

    try {
      const { turn, purchasedItems } = await sendTurnToLLM({
        userMessage: '',
        audioBase64: base64,
        audioMimeType: mimeType,
        location: activeLocation,
        npc: activeNpc,
        npcState: activeNpcState,
        gameState: state,
        mission: activeMission,
        history: locationHistory,
      });

      const spokenText = turn.player_transcript || '(No transcript returned)';
      addPlayerMessage(activeLocation.id, spokenText);

      applyTurnResult({
        locationId: activeLocation.id,
        npcId: activeNpc.id,
        turn,
        purchasedItems,
        playerMessage: spokenText,
      });
    } catch (err) {
      setErrorBanner(
        err?.message ||
          'Failed to process voice reply with Gemini. Check your API key or type below.'
      );
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0e13] text-[#eceae4]">
      <HudBar
        state={state}
        activeLocation={activeLocation}
        engineMode={engineMode}
        pwa={pwa}
        showPrep={showPrep}
        hasLesson={Boolean(activeLesson)}
        onTogglePrep={() => {
          tts.stop();
          setShowPrep((v) => !v);
        }}
        onOpenMap={() => setMapOpen(true)}
        onOpenPhrasebook={() => setPhrasebookOpen(true)}
        onReset={() => {
          tts.stop();
          setLastAudioUrl(null);
          resetGame();
          setShowPrep(true);
        }}
      />

      <main className="mx-auto flex max-w-3xl flex-col gap-3.5 px-4 py-4">
        {errorBanner && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-2.5 text-xs text-rose-200">
            {errorBanner}
          </div>
        )}

        <SceneView
          location={activeLocation}
          npc={activeNpc}
          npcState={activeNpcState}
          isSpeaking={tts.isSpeaking}
        />

        {showPrep && activeLesson ? (
          <TutorPrepCard
            lesson={activeLesson}
            locationName={activeLocation.name}
            npcId={activeNpc.id}
            tts={tts}
            savedPhrases={state.savedPhrases}
            onToggleSavePhrase={toggleSavePhrase}
            onStartConversation={() => {
              tts.stop();
              setShowPrep(false);
            }}
          />
        ) : (
          <>
            <DialogueBox
              npc={activeNpc}
              history={locationHistory}
              isThinking={isThinking}
              tts={tts}
              savedPhrases={state.savedPhrases}
              onRevealFrench={recordBlindfoldReveal}
              onToggleSavePhrase={toggleSavePhrase}
            />

            <CoachNoteDrawer
              note={state.latestCoachNote}
              lastAudioUrl={lastAudioUrl}
              day={state.day}
              activeMission={activeMission}
              missionCompleted={missionCompleted}
              tts={tts}
              onNextDay={() => {
                tts.stop();
                setLastAudioUrl(null);
                nextDay();
              }}
            />

            <VoiceInputBar
              locationId={activeLocation.id}
              npcId={activeNpc.id}
              useNativeAudio={useNativeAudio}
              recorder={recorder}
              stt={stt}
              tts={tts}
              disabled={isThinking}
              onSubmit={handlePlayerSubmit}
              onSubmitAudio={handlePlayerAudioSubmit}
              onBeforeListen={() => {
                const wasSpeaking = tts.isSpeaking;
                tts.stop();
                return wasSpeaking;
              }}
            />
          </>
        )}
      </main>

      <NeighborhoodMap
        isOpen={mapOpen}
        onClose={() => setMapOpen(false)}
        locations={locationsData}
        activeLocationId={state.activeLocationId}
        unlockedLocations={state.unlockedLocations}
        inventory={state.inventory}
        onSelectLocation={(id) => {
          tts.stop();
          selectLocation(id);
          const nextHist = state.historyByLocation[id] || [];
          setShowPrep(Boolean(lessonsData[id]) && nextHist.length <= 1);
        }}
      />

      <PhrasebookDrawer
        isOpen={phrasebookOpen}
        onClose={() => setPhrasebookOpen(false)}
        phrases={state.savedPhrases}
        tts={tts}
        onRemovePhrase={toggleSavePhrase}
      />
    </div>
  );
}
