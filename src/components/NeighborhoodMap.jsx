import { MapPin, Lock, ShoppingBag, Compass } from 'lucide-react';

export default function NeighborhoodMap({
  locations,
  activeLocationId,
  unlockedLocations,
  inventory,
  onSelectLocation,
}) {
  return (
    <aside className="hud-panel flex flex-col gap-4 rounded-xl p-4">
      <div className="flex items-center justify-between border-b border-zinc-800/90 pb-2.5">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-amber-400" />
          <h2 className="font-mono text-xs font-semibold tracking-[0.18em] text-zinc-300 uppercase">
            Plan du Quartier
          </h2>
        </div>
        <span className="font-mono text-[10px] text-zinc-500">9e ARR.</span>
      </div>

      {/* Stylized 2D Hub List */}
      <div className="flex flex-col gap-2">
        {locations.map((loc) => {
          const isUnlocked = unlockedLocations.includes(loc.id);
          const isActive = loc.id === activeLocationId;

          return (
            <button
              key={loc.id}
              type="button"
              disabled={!isUnlocked}
              onClick={() => isUnlocked && onSelectLocation(loc.id)}
              className={`group relative flex w-full flex-col rounded-lg border p-3 text-left transition-all ${
                isActive
                  ? 'border-amber-400/70 bg-amber-500/10 shadow-[0_0_20px_rgba(217,167,74,0.12)]'
                  : isUnlocked
                    ? 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-600 hover:bg-zinc-900'
                    : 'cursor-not-allowed border-dashed border-zinc-800/80 bg-zinc-950/50 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isUnlocked ? (
                    <MapPin
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-amber-400' : 'text-zinc-400 group-hover:text-zinc-200'
                      }`}
                    />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
                  )}
                  <span
                    className={`text-sm font-semibold ${
                      isActive
                        ? 'text-amber-100'
                        : isUnlocked
                          ? 'text-zinc-200'
                          : 'text-zinc-500'
                    }`}
                  >
                    {loc.name}
                  </span>
                </div>

                {isActive && (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                    ICI
                  </span>
                )}
                {!isUnlocked && (
                  <span className="font-mono text-[10px] uppercase text-zinc-600">
                    Locked
                  </span>
                )}
              </div>

              <p className="mt-1 pl-6 text-xs text-zinc-400">{loc.subtitle}</p>
              <p className="mt-0.5 pl-6 font-mono text-[10px] text-zinc-500">
                {loc.district} • Register:{' '}
                <span className="uppercase text-zinc-300">
                  {loc.registerExpected}
                </span>
              </p>

              {!isUnlocked && loc.unlockHint && (
                <p className="mt-1.5 pl-6 text-[11px] leading-snug text-zinc-500 italic">
                  {loc.unlockHint}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Satchel / Inventory */}
      <div className="border-t border-zinc-800/90 pt-3">
        <div className="mb-2 flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-zinc-400 uppercase">
          <ShoppingBag className="h-3.5 w-3.5 text-amber-400/80" />
          <span>Sac ({inventory.length})</span>
        </div>
        {inventory.length === 0 ? (
          <p className="text-xs text-zinc-500 italic">
            Your tote bag is empty. Pick up a baguette or croissant.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {inventory.map((item) => (
              <span
                key={item}
                className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-200"
              >
                {item}
              </span>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
