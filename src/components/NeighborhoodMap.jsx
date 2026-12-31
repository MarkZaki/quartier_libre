import { MapPin, Lock, ShoppingBag, X } from 'lucide-react';

export default function NeighborhoodMap({
  isOpen,
  onClose,
  locations,
  activeLocationId,
  unlockedLocations,
  inventory,
  onSelectLocation,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-sm flex-col gap-4 border-l border-white/10 bg-[#12151e] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Plan du Quartier
            </h2>
            <p className="text-xs text-zinc-400">9e Arrondissement • Paris</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-100"
            aria-label="Close neighborhood map"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Hubs */}
        <div className="flex-1 space-y-2 overflow-y-auto pr-1">
          {locations.map((loc) => {
            const isUnlocked = unlockedLocations.includes(loc.id);
            const isActive = loc.id === activeLocationId;

            return (
              <button
                key={loc.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => {
                  if (!isUnlocked) return;
                  onSelectLocation(loc.id);
                  onClose();
                }}
                className={`flex w-full flex-col rounded-xl border p-3.5 text-left transition-colors ${
                  isActive
                    ? 'border-amber-400/60 bg-amber-500/10'
                    : isUnlocked
                      ? 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
                      : 'cursor-not-allowed border-dashed border-white/[0.07] bg-white/[0.01] opacity-55'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isUnlocked ? (
                      <MapPin
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-amber-400' : 'text-zinc-400'
                        }`}
                      />
                    ) : (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    )}
                    <span className="text-sm font-semibold text-zinc-100">
                      {loc.name}
                    </span>
                  </div>

                  {isActive ? (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                      Here
                    </span>
                  ) : !isUnlocked ? (
                    <span className="text-[10px] font-medium text-zinc-500">
                      Locked
                    </span>
                  ) : null}
                </div>

                <p className="mt-1 pl-6 text-xs text-zinc-400">
                  {loc.subtitle} • Register:{' '}
                  <span className="font-medium text-zinc-200 uppercase">
                    {loc.registerExpected}
                  </span>
                </p>

                {!isUnlocked && loc.unlockHint && (
                  <p className="mt-1.5 pl-6 text-[11px] leading-snug text-zinc-500">
                    {loc.unlockHint}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {/* Satchel / Inventory */}
        <div className="border-t border-white/10 pt-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
            <ShoppingBag className="h-3.5 w-3.5 text-amber-400" />
            <span>Your Bag ({inventory.length})</span>
          </div>
          {inventory.length === 0 ? (
            <p className="text-xs text-zinc-500">
              Empty — buy a baguette or croissant at La Boulangerie.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {inventory.map((item) => (
                <span
                  key={item}
                  className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-200"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
