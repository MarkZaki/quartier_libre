import { Volume2, ShieldCheck, Heart } from 'lucide-react';

const EMOTION_META = {
  neutral: {
    label: 'Neutral',
    badge: 'border-zinc-600/60 bg-zinc-800/80 text-zinc-200',
    glow: 'rgba(217, 167, 74, 0.14)',
  },
  happy: {
    label: 'Happy',
    badge: 'border-emerald-500/50 bg-emerald-950/70 text-emerald-300',
    glow: 'rgba(52, 211, 153, 0.2)',
  },
  impressed: {
    label: 'Impressed',
    badge: 'border-amber-400/60 bg-amber-950/70 text-amber-200',
    glow: 'rgba(251, 191, 36, 0.28)',
  },
  confused: {
    label: 'Confused',
    badge: 'border-sky-500/50 bg-sky-950/70 text-sky-300',
    glow: 'rgba(56, 189, 248, 0.2)',
  },
  impatient: {
    label: 'Impatient',
    badge: 'border-orange-500/60 bg-orange-950/70 text-orange-300',
    glow: 'rgba(249, 115, 22, 0.22)',
  },
  annoyed: {
    label: 'Annoyed',
    badge: 'border-rose-500/60 bg-rose-950/70 text-rose-300',
    glow: 'rgba(244, 63, 94, 0.25)',
  },
};

function BakerPortrait({ emotion = 'neutral', isSpeaking = false, npcId = 'marcel' }) {
  const isBaker = npcId === 'marcel';
  const meta = EMOTION_META[emotion] || EMOTION_META.neutral;

  // Facial expressions driven by emotion tag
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
    <div
      className="relative flex items-center justify-center rounded-xl border border-zinc-700/60 bg-zinc-950/75 p-2 shadow-2xl transition-all duration-300"
      style={{ boxShadow: `0 0 36px ${meta.glow}` }}
    >
      <svg
        viewBox="0 0 200 220"
        className="h-44 w-40 sm:h-48 sm:w-44"
        role="img"
        aria-label={`Portrait showing ${emotion} expression`}
      >
        <defs>
          <radialGradient id="portraitBg" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#2a221c" />
            <stop offset="100%" stopColor="#101218" />
          </radialGradient>
        </defs>

        {/* Portrait frame background */}
        <rect x="4" y="4" width="192" height="212" rx="12" fill="url(#portraitBg)" />
        <rect
          x="4"
          y="4"
          width="192"
          height="212"
          rx="12"
          fill="none"
          stroke="rgba(217,167,74,0.28)"
          strokeWidth="1.5"
        />

        {/* Shoulders & Apron */}
        <path
          d="M 32 216 C 36 170 64 156 100 156 C 136 156 164 170 168 216 Z"
          fill={isBaker ? '#e5dfd3' : '#262b38'}
        />
        {/* Baker apron straps / Café scarf */}
        {isBaker ? (
          <>
            <path d="M 70 160 L 66 216 M 130 160 L 134 216" stroke="#c5baa8" strokeWidth="6" />
            <path d="M 80 162 Q 100 174 120 162" fill="none" stroke="#9e2a2b" strokeWidth="5" strokeLinecap="round" />
          </>
        ) : (
          <path d="M 76 162 Q 100 176 124 162" fill="none" stroke="#c86d51" strokeWidth="7" strokeLinecap="round" />
        )}

        {/* Neck */}
        <rect x="86" y="138" width="28" height="24" rx="8" fill="#d9a986" />

        {/* Ears */}
        <circle cx="58" cy="104" r="8" fill="#d4a07c" />
        <circle cx="142" cy="104" r="8" fill="#d4a07c" />

        {/* Head */}
        <ellipse cx="100" cy="102" rx="42" ry="48" fill="#e2b594" />

        {/* Hair / Chef Toque */}
        {isBaker ? (
          <g>
            {/* Side hair */}
            <path d="M 58 92 Q 56 68 74 62 L 126 62 Q 144 68 142 92 Q 134 74 100 72 Q 66 74 58 92 Z" fill="#5e5752" />
            {/* Baker Toque Hat */}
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

        {/* Cheeks blush on happy/impressed or flushed on annoyed */}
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

        {/* Eyebrows */}
        <path
          d={leftBrow}
          fill="none"
          stroke="#403935"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d={rightBrow}
          fill="none"
          stroke="#403935"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Eyes */}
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

        {/* Impatient half-lids */}
        {emotion === 'impatient' && (
          <>
            <line x1="75" y1="95" x2="91" y2="95" stroke="#e2b594" strokeWidth="3" />
            <line x1="109" y1="95" x2="125" y2="95" stroke="#e2b594" strokeWidth="3" />
          </>
        )}

        {/* Nose */}
        <path d="M 100 98 Q 104 109 98 112" fill="none" stroke="#b98765" strokeWidth="2.5" strokeLinecap="round" />

        {/* Baker Mustache */}
        {isBaker && (
          <path
            d="M 80 120 Q 90 112 100 117 Q 110 112 120 120 Q 111 124 100 120 Q 89 124 80 120 Z"
            fill="#5e5752"
          />
        )}

        {/* Mouth */}
        <path
          d={mouthPath}
          fill={emotion === 'happy' || emotion === 'impressed' ? '#7f1d1d' : 'none'}
          stroke="#4a2b22"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Emotion Visual Cues */}
        {emotion === 'confused' && (
          <text x="156" y="54" fill="#38bdf8" fontSize="26" fontWeight="bold" fontFamily="monospace">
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
        <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1 rounded-full border border-amber-400/50 bg-zinc-950/90 px-2 py-0.5 font-mono text-[10px] text-amber-300">
          <Volume2 className="h-3 w-3 animate-pulse" />
          <span>PARLE</span>
        </div>
      )}
    </div>
  );
}

export default function SceneView({ location, npc, npcState, isSpeaking }) {
  const emotion = npcState?.emotion || 'neutral';
  const mood = npcState?.mood ?? 55;
  const trust = npcState?.trust ?? 40;
  const emotionMeta = EMOTION_META[emotion] || EMOTION_META.neutral;

  return (
    <section
      className="hud-panel relative overflow-hidden rounded-xl p-5"
      style={{
        backgroundImage: `radial-gradient(circle at 80% 15%, rgba(217,167,74,0.14), transparent 55%), linear-gradient(135deg, ${location.theme.bgFrom} 0%, ${location.theme.bgVia} 52%, ${location.theme.bgTo} 100%)`,
      }}
    >
      {/* Subtle architectural bakery background motif */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.07]">
        <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 800 300">
          <path d="M 40 300 L 40 90 Q 40 30 120 30 Q 200 30 200 90 L 200 300" fill="none" stroke="#f5d08a" strokeWidth="2" />
          <path d="M 240 300 L 240 90 Q 240 30 320 30 Q 400 30 400 90 L 400 300" fill="none" stroke="#f5d08a" strokeWidth="2" />
          <line x1="0" y1="245" x2="800" y2="245" stroke="#f5d08a" strokeWidth="1.5" />
        </svg>
      </div>

      <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        {/* Left: NPC Portrait + Identity */}
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <BakerPortrait
            emotion={emotion}
            isSpeaking={isSpeaking}
            npcId={npc.id}
          />

          <div className="space-y-2.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] tracking-[0.2em] text-amber-400/90 uppercase">
                  {location.name}
                </span>
                <span className="text-zinc-600">/</span>
                <span className="font-mono text-[11px] text-zinc-400">
                  {location.district}
                </span>
              </div>
              <h1 className="font-serif text-3xl tracking-wide text-zinc-100 sm:text-4xl">
                {npc.name}
              </h1>
              <p className="text-xs text-zinc-400">
                {npc.role} • {location.subtitle}
              </p>
            </div>

            {/* Emotion & Register Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${emotionMeta.badge}`}
              >
                Mood: {emotionMeta.label}
              </span>
              <span className="inline-flex items-center rounded border border-zinc-700 bg-zinc-900/90 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
                Register:{' '}
                <strong className="ml-1 text-amber-300 uppercase">
                  {npc.defaultRegister}
                </strong>
              </span>
            </div>

            {/* Mood & Trust Bars */}
            <div className="grid max-w-xs grid-cols-2 gap-3 pt-1 font-mono text-[11px]">
              <div>
                <div className="mb-1 flex items-center justify-between text-zinc-400">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3 w-3 text-rose-400" />
                    Humeur
                  </span>
                  <span className="tabular-nums text-zinc-200">{mood}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className={`h-full transition-all duration-500 ${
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
                    <ShieldCheck className="h-3 w-3 text-sky-400" />
                    Confiance
                  </span>
                  <span className="tabular-nums text-zinc-200">{trust}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full bg-sky-400 transition-all duration-500"
                    style={{ width: `${trust}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Chalkboard Menu Card */}
        {location.menu && location.menu.length > 0 && (
          <div className="w-full rounded-lg border border-amber-500/20 bg-zinc-950/75 p-3.5 md:w-64">
            <div className="mb-2 flex items-center justify-between border-b border-zinc-800 pb-1.5">
              <span className="font-mono text-[10px] font-semibold tracking-[0.2em] text-amber-300/90 uppercase">
                Ardoise du Jour
              </span>
              <span className="font-mono text-[10px] text-zinc-500">TARIFS</span>
            </div>
            <ul className="space-y-1.5 text-xs">
              {location.menu.map((entry) => (
                <li
                  key={entry.item}
                  className="flex items-center justify-between text-zinc-300"
                >
                  <span>{entry.item}</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {entry.price.toFixed(2)} €
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2.5 border-t border-zinc-800/80 pt-2 text-[11px] leading-relaxed text-zinc-500 italic">
              {location.ambiance}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
