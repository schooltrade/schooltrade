import { useState, useEffect } from "react";
import { CalendarDays, Gamepad2, Gem, Snowflake } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdventCalendar } from "./AdventCalendar";
import { SkinsCollection } from "./SkinsCollection";
import { ChristmasGame } from "./ChristmasGame";

export const ChristmasTabs = () => {
  const [isGameAvailable, setIsGameAvailable] = useState(false);

  useEffect(() => {
    const checkGameAvailability = () => {
      const now = new Date();
      const month = now.getMonth();
      const day = now.getDate();
      setIsGameAvailable(month === 11 && day >= 25 && day <= 30);
    };
    checkGameAvailability();
    const interval = setInterval(checkGameAvailability, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative z-10 mx-auto w-full max-w-7xl space-y-6" dir="rtl">
      <section className="christmas-hero rounded-3xl px-6 py-8 text-center sm:px-10 sm:py-10">
        <div className="christmas-fog -right-10 -top-10" aria-hidden="true" />
        <div className="relative">
          <span className="christmas-ice-text mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-border/30 bg-card/30">
            <Snowflake className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="christmas-gold-text mb-2 text-xs font-semibold uppercase tracking-[0.22em]">SCHOOLTRADE WINTER</p>
          <h1 className="christmas-title text-3xl font-bold sm:text-4xl">אירוע חג המולד</h1>
          <p className="christmas-subtitle mx-auto mt-3 max-w-xl text-sm leading-6 sm:text-base">אוסף איורים מקורי, הפתעות יומיות וכפר חורפי — באותם כללים ובאותן מתנות שאספת.</p>
        </div>
      </section>

      <Tabs defaultValue="calendar" className="w-full">
        <TabsList className={`christmas-tab-list grid h-auto w-full ${isGameAvailable ? "grid-cols-3" : "grid-cols-2"}`}>
          <TabsTrigger value="calendar" className="christmas-tab min-h-11 px-2 py-2.5 text-xs sm:text-sm">
            <CalendarDays className="h-4 w-4" /> לוח חג המולד
          </TabsTrigger>
          <TabsTrigger value="collection" className="christmas-tab min-h-11 px-2 py-2.5 text-xs sm:text-sm">
            <Gem className="h-4 w-4" /> אוסף סקינים
          </TabsTrigger>
          {isGameAvailable && (
            <TabsTrigger value="game" className="christmas-tab min-h-11 px-2 py-2.5 text-xs sm:text-sm">
              <Gamepad2 className="h-4 w-4" /> משחק חג
            </TabsTrigger>
          )}
        </TabsList>
        <TabsContent value="calendar" className="mt-6"><AdventCalendar /></TabsContent>
        <TabsContent value="collection" className="mt-6"><SkinsCollection /></TabsContent>
        {isGameAvailable && <TabsContent value="game" className="mt-6"><ChristmasGame /></TabsContent>}
      </Tabs>
    </div>
  );
};
