/** Sabtou Hotels helpers shared by staff and public pages. */
import {
  Bath,
  BedDouble,
  CircleHelp,
  ConciergeBell,
  type LucideIcon,
  Presentation,
  SquareParking,
  UtensilsCrossed,
  Waves,
} from "lucide-react";
import type { HotelArea } from "@/types/hotel";

export const AREA_ICON: Record<HotelArea, LucideIcon> = {
  room: BedDouble,
  bathroom: Bath,
  restaurant: UtensilsCrossed,
  pool: Waves,
  lobby: ConciergeBell,
  parking: SquareParking,
  meeting_room: Presentation,
  other: CircleHelp,
};

/** Areas where a room number makes sense. */
export const ROOM_AREAS: readonly HotelArea[] = ["room", "bathroom"];

/** Today's date in Algeria as `YYYY-MM-DD` (what a hotel means by "today"). */
export function todayInAlgiers(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Algiers",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Whole days from today (Algiers) to a `YYYY-MM-DD` date; negative when past. */
export function daysUntil(isoDate: string, now = new Date()): number {
  const today = Date.parse(`${todayInAlgiers(now)}T00:00:00Z`);
  const target = Date.parse(`${isoDate}T00:00:00Z`);
  return Math.round((target - today) / 86_400_000);
}

/** A `<input type="datetime-local">` value for a date, in the browser's time. */
export function toDateTimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}
