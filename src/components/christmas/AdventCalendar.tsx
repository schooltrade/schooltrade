import { useState, useEffect } from "react";
import { CalendarDays, Check, Gift, LockKeyhole, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useChristmas } from "@/contexts/ChristmasContext";
import { useToast } from "@/hooks/use-toast";
import { ChristmasSkinArt } from "./ChristmasArt";

interface SkinReward {
  id: string;
  name: string;
  rarity: "נפוץ" | "נדיר" | "אקסקלוסיבי" | "אגדי" | "מיתי" | "סופר אגדי";
  emoji: string;
}

const SKIN_EMOJIS = [
  "🎄", "🎅", "🦌", "⛄", "🎁", "🔔", "❄️", "🌟", "🎀", "🍪",
  "🥛", "🕯️", "🧣", "🧤", "🎿", "⛸️", "🛷", "🎠", "🎪", "🎭",
  "🦃", "🍗", "🥧", "🍰", "🎂", "🧁", "🍫", "🍬", "🍭", "🧇",
  "☃️", "🌨️", "🏔️", "🏠", "🏡", "🛖", "⛪", "🕍", "🎆", "🎇",
  "✨", "🎊", "🎉", "🪅", "🎋", "🎍", "🎎", "🎏", "🪭", "🧧",
  "🍾", "🥂", "🍷", "🥃", "🍸", "🍹", "🧉", "🍵", "☕", "🫖",
  "🧊", "🥶", "🌬️", "💨", "🌀", "🌊", "💎", "💍", "👑", "🎩",
  "🧥", "🧦", "👟", "👢", "👞", "🥾", "🎒", "👜", "👛", "🧳",
  "🌲", "🌳", "🌴", "🪵", "🪨", "🪴", "🌱", "🌿", "☘️", "🍀",
  "🦅", "🦉", "🦜", "🕊️", "🦚", "🦤", "🪶", "🐦", "🦨", "🦔",
  "🌙", "⭐", "🌕", "🌖", "🌗", "🌘", "🌑", "🌒", "🌓", "🌔",
  "🪐", "🌌", "💫", "🔮", "🧿", "🎱", "🎯", "🎲", "🃏", "🀄",
];

const generateSkin = (day: number): SkinReward => {
  const rarityChance = Math.random() * 100;
  const dayBonus = day * 2;
  let rarity: SkinReward["rarity"];
  const superLegendaryChance = Math.random() * 10000;
  const is67Eligible = day >= 20 && day <= 25;
  const superThreshold = day === 25 ? 9999.5 : 9999.9;

  if (is67Eligible && superLegendaryChance > superThreshold) rarity = "סופר אגדי";
  else if (rarityChance + dayBonus > 98) rarity = "מיתי";
  else if (rarityChance + dayBonus > 90) rarity = "אגדי";
  else if (rarityChance + dayBonus > 75) rarity = "אקסקלוסיבי";
  else if (rarityChance + dayBonus > 50) rarity = "נדיר";
  else rarity = "נפוץ";
  if (day === 1) rarity = "נפוץ";

  const emoji = SKIN_EMOJIS[Math.floor(Math.random() * SKIN_EMOJIS.length)];
  return {
    id: `skin-${day}-${Date.now()}-${Math.random()}`,
    name: rarity === "סופר אגדי" ? "67 ⭐" : `סקין יום ${day}`,
    rarity,
    emoji: rarity === "סופר אגדי" ? "🔷" : emoji,
  };
};

export const AdventCalendar = () => {
  const { currentDay, isChristmasActive } = useChristmas();
  const { toast } = useToast();
  const [openedDays, setOpenedDays] = useState<number[]>([]);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [showReward, setShowReward] = useState(false);
  const [currentReward, setCurrentReward] = useState<SkinReward | null>(null);
  const [collectedSkins, setCollectedSkins] = useState<SkinReward[]>([]);
  const [has67Skin, setHas67Skin] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("christmas-calendar-2024");
    if (saved) {
      const data = JSON.parse(saved);
      setOpenedDays(data.openedDays || []);
      setCollectedSkins(data.collectedSkins || []);
      setHas67Skin(data.has67Skin || false);
    }
  }, []);

  const saveData = (newOpenedDays: number[], newSkins: SkinReward[], got67: boolean) => {
    localStorage.setItem("christmas-calendar-2024", JSON.stringify({ openedDays: newOpenedDays, collectedSkins: newSkins, has67Skin: got67 }));
  };

  const handleDayClick = (day: number) => {
    if (!isChristmasActive) return;
    if (day > currentDay) {
      toast({ title: "היום הזה עדיין נעול", description: `תוכל לפתוח אותו ב-${day} בדצמבר`, variant: "destructive" });
      return;
    }
    if (openedDays.includes(day)) {
      toast({ title: "כבר פתחת את היום הזה", description: "המתן ליום הבא!" });
      return;
    }

    setSelectedDay(day);
    const newSkins: SkinReward[] = [];
    let gotSuper = false;
    for (let i = 0; i < 10; i++) {
      const skin = generateSkin(day);
      newSkins.push(skin);
      if (skin.rarity === "סופר אגדי") gotSuper = true;
    }
    const rarityOrder: SkinReward["rarity"][] = ["נפוץ", "נדיר", "אקסקלוסיבי", "אגדי", "מיתי", "סופר אגדי"];
    const bestSkin = newSkins.sort((a, b) => rarityOrder.indexOf(b.rarity) - rarityOrder.indexOf(a.rarity))[0];
    setCurrentReward(bestSkin);
    setShowReward(true);

    const newOpenedDays = [...openedDays, day];
    const allNewSkins = [...collectedSkins, ...newSkins];
    const newHas67 = has67Skin || gotSuper;
    setOpenedDays(newOpenedDays);
    setCollectedSkins(allNewSkins);
    setHas67Skin(newHas67);
    saveData(newOpenedDays, allNewSkins, newHas67);
    if (gotSuper) toast({ title: "קיבלת את הסקין הנדיר ביותר!", description: "67 - סופר אגדי מתוך מחלקת האגדות!" });
  };

  const days = Array.from({ length: 25 }, (_, index) => index + 1);

  return (
    <div className="space-y-6" dir="rtl">
      <section className="christmas-panel rounded-3xl p-5 text-center sm:p-7">
        <CalendarDays className="christmas-gold-text mx-auto mb-3 h-7 w-7" aria-hidden="true" />
        <h2 className="christmas-title text-2xl font-bold sm:text-3xl">לוח ההפתעות היומי</h2>
        <p className="christmas-subtitle mt-2 text-sm">פתח יום אחד בכל יום וקבל 10 סקינים — בדיוק כמו קודם.</p>
        {has67Skin && <p className="christmas-ice-text mt-3 inline-flex items-center gap-2 text-sm"><Sparkles className="h-4 w-4" /> סקין 67 נמצא באוסף שלך</p>}
        <div className="mx-auto mt-5 flex max-w-md items-center justify-center gap-5 text-xs text-muted-foreground">
          <span>ימים: <strong className="text-foreground">{openedDays.length}/25</strong></span>
          <span>סקינים: <strong className="text-foreground">{collectedSkins.length}</strong></span>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4">
        {days.map((day) => {
          const isOpened = openedDays.includes(day);
          const isToday = day === currentDay;
          const isFuture = day > currentDay;
          const state = isOpened ? "opened" : isToday ? "today" : isFuture ? "future" : "available";
          return (
            <Card
              key={day}
              data-state={state}
              className="christmas-day aspect-square cursor-pointer transition-transform duration-300 hover:-translate-y-1"
              onClick={() => handleDayClick(day)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") handleDayClick(day); }}
              aria-label={isOpened ? `יום ${day}, נפתח` : isFuture ? `יום ${day}, נעול` : `פתח את יום ${day}`}
            >
              {isOpened ? (
                <div className="relative flex h-full flex-col items-center justify-center p-2">
                  <ChristmasSkinArt skinId={`all-skin-${((day * 17) % 499) + 1}`} alt={`פריט מיום ${day}`} className="h-[72%] w-[72%] rounded-xl" />
                  <span className="absolute bottom-2 flex items-center gap-1 rounded-full bg-card/80 px-2 py-1 text-[10px] text-foreground backdrop-blur"><Check className="h-3 w-3" /> נאסף</span>
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 p-2">
                  {isFuture ? <LockKeyhole className="h-5 w-5 text-muted-foreground" /> : <Gift className={`h-5 w-5 ${isToday ? "christmas-gold-text" : "christmas-ice-text"}`} />}
                  <span className="christmas-title text-2xl font-bold sm:text-3xl">{day}</span>
                  {isToday && <span className="christmas-gold-text text-[10px] font-semibold">פתוח היום</span>}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <Dialog open={showReward} onOpenChange={setShowReward}>
        <DialogContent className="christmas-panel max-w-sm text-center" dir="rtl">
          <DialogHeader><DialogTitle className="christmas-title text-2xl">המתנה של יום {selectedDay}</DialogTitle></DialogHeader>
          {currentReward && (
            <div className="space-y-4 py-3">
              <ChristmasSkinArt skinId={currentReward.id} special67={currentReward.rarity === "סופר אגדי"} alt={currentReward.name} className="mx-auto aspect-square w-48 rounded-3xl shadow-2xl" eager />
              <div>
                <h3 className="christmas-gold-text text-xl font-bold">{currentReward.name}</h3>
                <p className="christmas-ice-text mt-1 text-sm font-semibold">{currentReward.rarity}</p>
              </div>
              <p className="text-sm text-muted-foreground">קיבלת 10 סקינים; מוצגת הפריט הנדיר ביותר מהחבילה.</p>
              <Button onClick={() => setShowReward(false)} className="christmas-control w-full">הוסף לאוסף</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
