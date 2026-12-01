export interface Sticker {
  id: string;
  emoji: string;
  label: string;
  hue: number;
}

export interface StickerCategory {
  id: string;
  name: string;
  stickers: Sticker[];
}

export const STICKER_CATEGORIES: StickerCategory[] = [
  {
    id: "school",
    name: "בית ספר",
    stickers: [
      { id: "good-luck", emoji: "🍀", label: "בהצלחה במבחן!", hue: 140 },
      { id: "studying", emoji: "📚", label: "לומד/ת עכשיו", hue: 220 },
      { id: "homework", emoji: "📝", label: "מה יש בשיעורי בית?", hue: 45 },
      { id: "nailed-it", emoji: "💯", label: "קיבלתי 100!", hue: 0 },
      { id: "late", emoji: "⏰", label: "מאחר/ת קצת", hue: 25 },
      { id: "break", emoji: "🥪", label: "נפגשים בהפסקה?", hue: 30 },
      { id: "bell", emoji: "🔔", label: "צלצול!", hue: 50 },
      { id: "brain", emoji: "🧠", label: "גאון/ית", hue: 320 },
    ],
  },
  {
    id: "feelings",
    name: "רגשות",
    stickers: [
      { id: "lol", emoji: "😂", label: "מתפוצץ/ת מצחוק", hue: 48 },
      { id: "love", emoji: "🥰", label: "אוהב/ת את זה", hue: 340 },
      { id: "shock", emoji: "😱", label: "מה?!", hue: 260 },
      { id: "tired", emoji: "😴", label: "עייף/ה...", hue: 230 },
      { id: "cool", emoji: "😎", label: "סבבה", hue: 195 },
      { id: "sad", emoji: "🥺", label: "נו באמת", hue: 210 },
      { id: "thinking", emoji: "🤔", label: "רגע, חושב/ת", hue: 35 },
      { id: "party", emoji: "🥳", label: "יש!!!", hue: 290 },
    ],
  },
  {
    id: "trade",
    name: "מסחר",
    stickers: [
      { id: "deal", emoji: "🤝", label: "סגרנו עסקה!", hue: 150 },
      { id: "price", emoji: "🏷️", label: "כמה זה עולה?", hue: 10 },
      { id: "still-available", emoji: "📦", label: "זה עדיין זמין?", hue: 30 },
      { id: "sold", emoji: "✅", label: "נמכר!", hue: 120 },
      { id: "offer", emoji: "💸", label: "יש לי הצעה", hue: 90 },
      { id: "thanks", emoji: "🙏", label: "תודה רבה!", hue: 265 },
    ],
  },
];

const BY_ID = new Map(STICKER_CATEGORIES.flatMap(category => category.stickers).map(sticker => [sticker.id, sticker]));

export function findSticker(id: string) {
  return BY_ID.get(id);
}
