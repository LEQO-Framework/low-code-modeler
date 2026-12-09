import { ChevronRight, CheckCircle2 } from "lucide-react";
import { tours, TourDef, TourId } from "./registry";
import { startTour } from "./tourstore";
import { loadCompleted } from "./TourRunner";
 
/** List of all sub-tours, grouped like the toolbar. Used as the last step of the main tour. */
export function FeatureHub({ origin = "hub" }: { origin?: "hub" | "menu" }) {
  const completed = loadCompleted();
 
  // Every tour except the main one, grouped by toolbar section, in registry order.
  const groups = new Map<string, TourDef[]>();
  for (const t of Object.values(tours)) {
    if (t.id === "main") continue;
    groups.set(t.group, [...(groups.get(t.group) ?? []), t]);
  }
 
  const open = (id: TourId) => startTour(id, origin);
 
  return (
    <div className="text-left">
      <p className="mb-3 text-sm text-gray-700">
        Qonstruct has more features in the toolbar. Pick one for a short, hands-on tour:
      </p>
 
      <div className="space-y-3">
        {[...groups].map(([group, items]) => (
          <div key={group}>
            <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-gray-500">
              {group}
            </div>
            <div className="space-y-1">
              {items.map((t) => {
                const done = completed.has(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => open(t.id)}
                    className="group flex w-full items-center gap-3 rounded-md border border-gray-200 bg-white px-3 py-2 text-left hover:border-blue-300 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-400"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-gray-900">{t.title}</div>
                      {t.description && (
                        <div className="truncate text-xs text-gray-500">{t.description}</div>
                      )}
                    </div>
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" aria-label="Completed" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-blue-600" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
 
      <p className="mt-3 text-xs text-gray-500">
        You can start these anytime with the ? button in each dialog.
      </p>
    </div>
  );
}
 