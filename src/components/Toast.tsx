"use client";
// From MZauron/playdate src/components/Toast.tsx @ eeb9dd8 (an optional action, for Undo).

/**
 * A dark bar near the bottom, above the tab bar ("Saved", "Meal removed · Undo"). The caller decides when it shows and when it goes.
 * It is announced politely, without moving focus.
 */
export function Toast({ children, action }: { children: React.ReactNode; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(7rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
      <div role="status" className="pointer-events-auto flex min-h-touch items-center gap-3 rounded-button bg-night px-4 text-[15px] font-medium text-white">
        <span>{children}</span>
        {action ? (
          <button type="button" onClick={action.onClick} className="min-h-touch px-2 font-semibold text-mint focus-visible:outline-2 focus-visible:outline-mint">
            {action.label}
          </button>
        ) : null}
      </div>
    </div>
  );
}
