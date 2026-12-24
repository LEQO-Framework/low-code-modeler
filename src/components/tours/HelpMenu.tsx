import { CheckCircle2, ChevronDown, HelpCircle } from "lucide-react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui";
import { subToursByGroup, TourDef, tours } from "./registry";
import { loadCompleted } from "./TourRunner";
import { startTour } from "./tourstore";

/** Entries of the menu. Mounted whenever the menu opens, so the check marks are up to date. */
function TourItems() {
  const completed = loadCompleted();

  const renderItem = (tour: TourDef) => (
    <DropdownMenuItem
      key={tour.id}
      onSelect={() => startTour(tour.id, "menu")}
      className="gap-3"
    >
      <div className="min-w-0 flex-1">
        <div className="font-medium">{tour.title}</div>
        {tour.description && (
          <div className="text-xs text-gray-600">{tour.description}</div>
        )}
      </div>
      {completed.has(tour.id) && (
        <CheckCircle2
          className="h-4 w-4 shrink-0 text-green-600"
          aria-label="Completed"
        />
      )}
    </DropdownMenuItem>
  );

  return (
    <>
      {renderItem(tours.main)}
      {subToursByGroup().map(([group, items]) => (
        <div key={group} role="group" aria-label={group}>
          <div className="mt-1 border-t border-gray-300 px-2 pb-0.5 pt-1.5 text-[11px] font-semibold text-gray-600">
            {group}
          </div>
          {items.map(renderItem)}
        </div>
      ))}
    </>
  );
}

/** "?" button of the toolbar: starts the main tutorial or one of the sub-tutorials. */
export function HelpMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          title="Tutorials"
          aria-label="Tutorials"
          className="border border-gray-300 hover:bg-gray-200"
        >
          <HelpCircle className="h-4 w-4 mr-1" />
          <ChevronDown className="h-3 w-3 ml-1" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        collisionPadding={8}
        className="w-80 max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto"
      >
        <TourItems />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
