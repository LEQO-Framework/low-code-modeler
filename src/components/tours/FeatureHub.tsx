import { ChevronRight, CheckCircle2 } from "lucide-react";
import { subToursByGroup, TourId } from "./registry";
import { startTour } from "./tourstore";
import { loadCompleted } from "./TourRunner";
 
/** List of all sub-tours, grouped like the toolbar. Used as the last step of the main tour. */
export function FeatureHub({ origin = "hub" }: { origin?: "hub" | "menu" }) {
  const completed = loadCompleted();
 
  const open = (id: TourId) => startTour(id, origin);
 
  return (
    <div className="text-left">
      <p className="mb-3 text-sm text-gray-700">
        Qonstruct has more features in the toolbar. Pick one for a short, hands-on tour:
      </p>
 
      <div className="max-h-[50vh] space-y-3 overflow-y-auto pr-1">
        {subToursByGroup().map(([group, items]) => (
          <div key={group}>
            <div className="mb-1 text-[10px] font-semibold text-gray-600 tracking-wide">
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
        You can start these anytime from the ? menu in the toolbar or with the ? button in each dialog.
      </p>
    </div>
  );
}
 