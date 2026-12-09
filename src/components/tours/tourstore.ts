import { Origin, TourId } from "./registry";

type Listener = (id: TourId, origin: Origin) => void;
let listener: Listener | null = null;

export const startTour = (id: TourId, origin: Origin = "menu") => {
  if (!listener) console.warn("startTour: <TourRunner /> is not mounted");
  listener?.(id, origin);
};

export const onStartTour = (l: Listener) => { 
  listener = l; 
  return () => { 
    if(listener === l) listener = null;
  }; 
};