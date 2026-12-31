# Quartier Libre — French Life-Sim & Open-World Conversation Game

## **Quartier Libre** is a browser-based, visual-novel-meets-open-world French life simulator. Instead of isolated flashcards or static dialogue trees, you navigate a stylized French neighborhood, speak or type to reactive NPCs, and live with the consequences of what you say—and _how_ you say it.

## Core Concept

You start each in-game day with a set amount of **Euros (€)**, **Energy**, **Time**, and a **Daily Mission**. You click between neighborhood hubs, listen to NPCs speak _before_ seeing their text, and respond using voice or keyboard. An LLM-driven state engine evaluates your response in character and updates the game world in real time.

### Key Learning Mechanics

- **Listening-First ("Blindfold Mode"):** NPC replies play automatically via TTS with subtitles blurred/hidden by default.
  - `Replay` (1.0x speed)
  - `Slow` (0.75x speed to catch liaisons and elisions)
  - `Reveal French` (shows the text; gently affects your Listening Streak)
  - `Peek English` (last-resort translation)
- **Spoken vs. Textbook Toggle:** Every NPC line can be flipped between natural everyday French (_"Chais pas, on ferme bientôt."_) and formal textbook French (_"Je ne sais pas, nous fermons bientôt."_).
- **Register Meter (`Tu` vs. `Vous`):** Using _tu_ with a strict landlord, barista, or interviewer drops their **Politeness/Trust** meter and triggers an immediate in-character reaction (_"On se connaît ?"_).
- **Zero-Break Soft Corrections:** NPCs stay in character. If something is unclear, they react naturally (_"Pardon, j'ai pas compris"_), while a collapsible **Coach Note** in the corner gives a 1-sentence tip on the most natural phrasing.

---

## World & Neighborhood Hubs (MVP Scope)

1. **La Boulangerie** — Fast-paced morning interactions, politeness checks (`je voudrais` vs. `je veux`), small talk, and money handling.
2. **Le Café** — Casual listening practice, overhearing idioms, and meeting recurring characters (roommates, engineers, locals).
3. **La Colocation (Apartment)** — Casual _tu_ register, negotiating chores/rent, and unlocking evening events.
4. **Le Métro / Rue** — Quick directional prompts, delays, and time-sensitive choices.
5. **Le Bureau / Lab (Unlockable)** — Optional technical coffee chats and interview-style scenarios (aerospace, engineering, GNC, software).

---

## Gameplay Loop & Visual Style

- **Visuals:** 2D clickable neighborhood map + stylized character portraits that swap expressions (`neutral`, `happy`, `confused`, `annoyed`, `impatient`, `impressed`) based on the turn's emotion tag.
- **HUD Aesthetic:** Clean dark-mode overlay (inspired by _Disco Elysium_ / _Persona_) displaying Time of Day, Euros (€), Energy, Active Mission, and NPC Trust/Mood bars.
- **Consequences:** Persistent `localStorage` memory tracks NPC moods, inventory, unlocked locations, and a rolling summary of past conversations—so the baker actually remembers if you were rude yesterday.

---

## Tech Stack

| Layer                  | Technology                                 | Notes                                                                     |
| :--------------------- | :----------------------------------------- | :------------------------------------------------------------------------ |
| **Frontend**           | React + Vite + Tailwind CSS                | Fast iteration, clean dark-mode HUD                                       |
| **Backend / Proxy**    | FastAPI (Python)                           | Optional for MVP; keeps LLM API keys safe                                 |
| **LLM Engine**         | Gemini / OpenAI / Anthropic                | Structured JSON output per turn                                           |
| **Voice Input (STT)**  | Web Speech API (`webkitSpeechRecognition`) | `lang="fr-FR"` with seamless text fallback                                |
| **Voice Output (TTS)** | `window.speechSynthesis` → AI TTS API      | Start free with browser voices; upgrade later to expressive French voices |
| **Persistence**        | `localStorage` (MVP)                       | Zero-setup save state for NPC memory & progress                           |

---

## Structured Turn Schema (The State Engine)

Every turn, the LLM receives the player's message, active location, NPC persona, and game state—and returns **strict JSON** so the frontend updates audio, visuals, and world state simultaneously:

```json
{
  "npc_reply_spoken": "Chais pas, mais on ferme dans dix minutes.",
  "npc_reply_textbook": "Je ne sais pas, mais nous fermons dans dix minutes.",
  "english_translation": "I don't know, but we're closing in ten minutes.",
  "emotion": "impatient",
  "mood_delta": -10,
  "money_delta": 0,
  "energy_delta": -5,
  "register_feedback": "too_informal",
  "unlocked_location": null,
  "mission_completed": false,
  "coach_tip": "You said 'je veux' (I want), which sounds blunt at a bakery. Try 'je voudrais' next time."
}
```

# Suggested Folder Structure (Can be changed)

quartier-libre/
├── src/
│ ├── components/
│ │ ├── HudBar.jsx # Time, €, Energy, Mission badge
│ │ ├── NeighborhoodMap.jsx # Clickable hub selector
│ │ ├── SceneView.jsx # Background + dynamic NPC portrait
│ │ ├── DialogueBox.jsx # Blindfold audio controls + Spoken/Textbook toggle
│ │ ├── VoiceInputBar.jsx # Mic button (Web Speech API) + text input
│ │ └── CoachNoteDrawer.jsx # Collapsible grammar/register feedback
│ ├── data/
│ │ ├── locations.json # Hub metadata, backgrounds, unlocked flags
│ │ ├── npcs.json # Personas, default register, portrait map
│ │ └── missions.json # Daily starter goals
│ ├── hooks/
│ │ ├── useSpeechToText.js # fr-FR recognition wrapper
│ │ ├── useTextToSpeech.js # Playback rate & replay controller
│ │ └── useGameState.js # localStorage reducer for mood/€/flags
│ ├── services/
│ │ └── llmClient.js # Prompt builder + JSON parser
│ └── App.jsx
├── .env.example
└── README.md
