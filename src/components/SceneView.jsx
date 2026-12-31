import { useState } from 'react';
import { Volume2, Heart, ShieldCheck, UtensilsCrossed } from 'lucide-react';

const EMOTION_META = {
  neutral: { label: 'Neutral', cls: 'bg-zinc-800 text-zinc-300' },
  happy: { label: 'Happy', cls: 'bg-emerald-500/15 text-emerald-300' },
  impressed: { label: 'Impressed', cls: 'bg-amber-500/20 text-amber-200' },
  confused: { label: 'Confused', cls: 'bg-sky-500/15 text-sky-300' },
  impatient: { label: 'Impatient', cls: 'bg-orange-500/15 text-orange-300' },
  annoyed: { label: 'Annoyed', cls: 'bg-rose-500/20 text-rose-300' },
};

function BakerPortrait({ emotion = 'neutral', isSpeaking = false, npcId = 'marcel' }) {
  const isBaker = npcId === 'marcel';

  const leftBrow = {
    neutral: 'M 72 86 Q 82 83 92 86',
    happy: 'M 72 83 Q 82 77 92 82',
    impressed: 'M 71 80 Q 82 73 92 80',
    confused: 'M 72 80 Q 82 74 92 82',
    impatient: 'M 72 88 L 93 85',
    annoyed: 'M 72 82 L 94 90',
  }[emotion] || 'M 72 86 Q 82 83 92 86';

  const rightBrow = {
    neutral: 'M 108 86 Q 118 83 128 86',
    happy: 'M 108 82 Q 118 77 128 83',
    impressed: 'M 108 80 Q 118 73 129 80',
    confused: 'M 108 88 Q 118 86 128 87',
    impatient: 'M 107 85 L 128 88',
    annoyed: 'M 106 90 L 128 82',
  }[emotion] || 'M 108 86 Q 118 83 128 86';

  const mouthPath = {
    neutral: 'M 88 124 Q 100 127 112 124',
    happy: 'M 84 121 Q 100 136 116 121',
    impressed: 'M 83 120 Q 100 138 117 120',
    confused: 'M 90 127 Q 100 122 110 128',
    impatient: 'M 87 126 L 113 124',
    annoyed: 'M 86 130 Q 100 119 114 130',
  }[emotion] || 'M 88 124 Q 100 127 112 124';

  const eyeRadius = emotion === 'impressed' ? 4.4 : emotion === 'impatient' ? 2.6 : 3.5;

  return (
    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#101218] sm:h-28 sm:w-28">
      <svg
        viewBox="0 0 200 220"
        className="h-full w-full"
        role="img"
        aria-label={`Portrait showing ${emotion} expression`}
      >
        <defs>
          <radialGradient id="portraitBg" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#26201b" />
            <stop offset="100%" stopColor="#101218" />
          </radialGradient>
        </defs>

        <rect width="200" height="220" fill="url(#portraitBg)" />

        {/* Shoulders & Apron */}
        <path
          d="M 32 216 C 36 170 64 156 100 156 C 136 156 164 170 168 216 Z"
          fill={isBaker ? '#e5dfd3' : '#262b38'}
        />
        {isBaker ? (
          <>
            <path d="M 70 160 L 66 216 M 130 160 L 134 216" stroke="#c5baa8" strokeWidth="6" />
            <path d="M 80 162 Q 100 174 120 162" fill="none" stroke="#9e2a2b" strokeWidth="5" strokeLinecap="round" />
          </>
        ) : (
          <path d="M 76 162 Q 100 176 124 162" fill="none" stroke="#c86d51" strokeWidth="7" strokeLinecap="round" />
        )}

        <rect x="86" y="138" width="28" height="24" rx="8" fill="#d9a986" />
        <circle cx="58" cy="104" r="8" fill="#d4a07c" />
        <circle cx="142" cy="104" r="8" fill="#d4a07c" />
        <ellipse cx="100" cy="102" rx="42" ry="48" fill="#e2b594" />

        {isBaker ? (
          <g>
            <path d="M 58 92 Q 56 68 74 62 L 126 62 Q 144 68 142 92 Q 134 74 100 72 Q 66 74 58 92 Z" fill="#5e5752" />
            <path
              d="M 62 66 C 50 48 64 26 84 30 C 92 18 112 18 118 30 C 138 26 150 48 138 66 Z"
              fill="#f3efe6"
              stroke="#d5cbb8"
              strokeWidth="2"
            />
            <rect x="64" y="58" width="72" height="12" rx="4" fill="#e6decb" />
          </g>
        ) : (
          <path
            d="M 56 108 C 52 62 74 44 100 44 C 126 44 148 62 144 108 C 136 78 122 68 100 68 C 78 68 64 78 56 108 Z"
            fill="#3a2822"
          />
        )}

        {(emotion === 'happy' || emotion === 'impressed') && (
          <>
            <ellipse cx="74" cy="112" rx="8" ry="4" fill="#e07a5f" opacity="0.35" />
            <ellipse cx="126" cy="112" rx="8" ry="4" fill="#e07a5f" opacity="0.35" />
          </>
        )}
        {emotion === 'annoyed' && (
          <>
            <ellipse cx="74" cy="110" rx="9" ry="4.5" fill="#e11d48" opacity="0.28" />
            <ellipse cx="126" cy="110" rx="9" ry="4.5" fill="#e11d48" opacity="0.28" />
          </>
        )}

        <path d={leftBrow} fill="none" stroke="#403935" strokeWidth="3.5" strokeLinecap="round" />
        <path d={rightBrow} fill="none" stroke="#403935" strokeWidth="3.5" strokeLinecap="round" />

        {emotion === 'happy' ? (
          <>
            <path d="M 76 98 Q 83 92 90 98" fill="none" stroke="#1f1b18" strokeWidth="3" strokeLinecap="round" />
            <path d="M 110 98 Q 117 92 124 98" fill="none" stroke="#1f1b18" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="83" cy="98" r={eyeRadius} fill="#1f1b18" />
            <circle cx="117" cy="98" r={eyeRadius} fill="#1f1b18" />
            <circle cx="84.5" cy="96.5" r="1.2" fill="#ffffff" />
            <circle cx="118.5" cy="96.5" r="1.2" fill="#ffffff" />
          </>
        )}

        {emotion === 'impatient' && (
          <>
            <line x1="75" y1="95" x2="91" y2="95" stroke="#e2b594" strokeWidth="3" />
            <line x1="109" y1="95" x2="125" y2="95" stroke="#e2b594" strokeWidth="3" />
          </>
        )}

        <path d="M 100 98 Q 104 109 98 112" fill="none" stroke="#b98765" strokeWidth="2.5" strokeLinecap="round" />

        {isBaker && (
          <path
            d="M 80 120 Q 90 112 100 117 Q 110 112 120 120 Q 111 124 100 120 Q 89 124 80 120 Z"
            fill="#5e5752"
          />
        )}

        <path
          d={mouthPath}
          fill={emotion === 'happy' || emotion === 'impressed' ? '#7f1d1d' : 'none'}
          stroke="#4a2b22"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {emotion === 'confused' && (
          <text x="156" y="54" fill="#38bdf8" fontSize="26" fontWeight="bold" fontFamily="sans-serif">
            ?
          </text>
        )}
        {emotion === 'impressed' && (
          <text x="154" y="52" fill="#fbbf24" fontSize="22" fontWeight="bold">
            ✦
          </text>
        )}
        {(emotion === 'annoyed' || emotion === 'impatient') && (
          <path
            d="M 154 44 L 160 50 M 164 42 L 160 50 M 156 54 L 162 52"
            stroke={emotion === 'annoyed' ? '#fb7185' : '#fb923c'}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}
      </svg>

      {isSpeaking && (
        <div
          className="absolute right-1.5 bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-zinc-950"
          title="Speaking"
        >
          <Volume2 className="h-3 w-3" />
        </div>
      )}
    </div>
  );
}

export default function SceneView({ location, npc, npcState, isSpeaking }) {
  const [showMenu, setShowMenu] = useState(false);

  const emotion = npcState?.emotion || 'neutral';
  const mood = npcState?.mood ?? 55;
  const trust = npcState?.trust ?? 40;
  const emotionMeta = EMOTION_META[emotion] || EMOTION_META.neutral;

  return (
    <section className="hud-panel rounded-xl p-4">
      <div className="flex items-center gap-4">
        <BakerPortrait
          emotion={emotion}
          isSpeaking={isSpeaking}
          npcId={npc.id}
        />

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-zinc-100 sm:text-xl">
                {npc.name}
              </h1>
              <p className="text-xs text-zinc-400">
                {npc.role} · {location.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${emotionMeta.cls}`}
              >
                {emotionMeta.label}
              </span>
              <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium text-amber-200 uppercase">
                {npc.defaultRegister}
              </span>
              {location.menu?.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowMenu((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    showMenu
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                      : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/20'
                  }`}
                >
                  <UtensilsCrossed className="h-3 w-3" />
                  Menu
                </button>
              )}
            </div>
          </div>

          {/* Compact Mood & Trust Bars */}
          <div className="grid max-w-sm grid-cols-2 gap-3 pt-0.5 text-[11px]">
            <div>
              <div className="mb-1 flex items-center justify-between text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <Heart className="h-3 w-3 text-rose-400/80" />
                  Mood
                </span>
                <span className="font-mono text-zinc-300 tabular-nums">{mood}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className={`h-full transition-all duration-300 ${
                    mood >= 65
                      ? 'bg-emerald-400'
                      : mood >= 40
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                  }`}
                  style={{ width: `${mood}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-sky-400/80" />
                  Trust
                </span>
                <span className="font-mono text-zinc-300 tabular-nums">{trust}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full bg-sky-400 transition-all duration-300"
                  style={{ width: `${trust}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* On-demand Menu Drawer */}
      {showMenu && location.menu?.length > 0 && (
        <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-white/[0.07] pt-3 text-xs sm:grid-cols-4">
          {location.menu.map((entry) => (
            <div
              key={entry.item}
              className="flex flex-col justify-between rounded-lg bg-white/[0.03] px-2.5 py-2"
            >
              <span className="text-zinc-200">{entry.item}</span>
              <span className="mt-0.5 font-mono text-amber-300 tabular-nums">
                {entry.price.toFixed(2)} €
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
