import { CalendarDays, Snowflake } from "lucide-react";
import { useChristmas } from "@/contexts/ChristmasContext";

export const ChristmasCountdown = () => {
  const { daysUntilChristmas, isChristmasActive } = useChristmas();

  if (!isChristmasActive || daysUntilChristmas <= 0) return null;

  return (
    <div className="christmas-countdown fixed inset-x-0 top-16 z-50 px-4 py-2 text-center" dir="rtl">
      <div className="container mx-auto flex items-center justify-center gap-3 text-sm sm:text-base">
        <Snowflake className="christmas-ice-text h-5 w-5" aria-hidden="true" />
        <span className="font-medium">ימים עד חג המולד:</span>
        <strong className="christmas-gold-text text-xl tabular-nums">{daysUntilChristmas}</strong>
        <CalendarDays className="christmas-gold-text h-5 w-5" aria-hidden="true" />
      </div>
    </div>
  );
};
