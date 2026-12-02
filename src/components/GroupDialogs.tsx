import { useEffect, useState } from "react";
import { Crown, Loader2, LogOut, UserMinus, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export const GROUP_EMOJIS = ["👥", "📚", "⚽", "🎮", "🎨", "🎵", "🧪", "🍕", "🚀", "🌟", "🏀", "💬"];

export interface PickUser { code: string; name: string }
export interface GroupMember { member_id: string; user_name: string; is_admin: boolean; is_me: boolean }

function UserPicker({ users, selected, onToggle }: { users: PickUser[]; selected: Set<string>; onToggle: (code: string) => void }) {
  const [query, setQuery] = useState("");
  const shown = users.filter(u => u.name.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="space-y-2">
    <Input aria-label="חיפוש משתמשים" placeholder="חיפוש לפי שם" value={query} onChange={e => setQuery(e.target.value)} />
    <ScrollArea className="h-56 rounded-md border border-border">
      {shown.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">לא נמצאו משתמשים</p> : shown.map(u =>
        <label key={u.code} className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-secondary">
          <Checkbox checked={selected.has(u.code)} onCheckedChange={() => onToggle(u.code)} aria-label={`בחירת ${u.name}`} />
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 text-sm font-semibold text-primary">{u.name.slice(0, 1)}</span>
          <span className="truncate">{u.name}</span>
        </label>)}
    </ScrollArea>
  </div>;
}

function EmojiPicker({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  return <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="תמונת קבוצה">
    {GROUP_EMOJIS.map(e => <button key={e} type="button" role="radio" aria-checked={value === e} aria-label={`תמונה ${e}`} onClick={() => onChange(e)} className={`flex h-10 w-10 items-center justify-center rounded-full text-xl ${value === e ? "bg-primary/30 ring-2 ring-primary" : "bg-secondary"}`}>{e}</button>)}
  </div>;
}

export function CreateGroupDialog({ open, onOpenChange, users, onCreate }: {
  open: boolean; onOpenChange: (o: boolean) => void; users: PickUser[];
  onCreate: (name: string, emoji: string, members: string[]) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(GROUP_EMOJIS[0]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setName(""); setEmoji(GROUP_EMOJIS[0]); setSelected(new Set()); } }, [open]);
  const toggle = (code: string) => setSelected(prev => { const next = new Set(prev); if (next.has(code)) next.delete(code); else next.add(code); return next; });
  const create = async () => { setBusy(true); const ok = await onCreate(name, emoji, [...selected]); setBusy(false); if (ok) onOpenChange(false); };
  return <Dialog open={open} onOpenChange={o => !busy && onOpenChange(o)}>
    <DialogContent dir="rtl" className="w-[calc(100%-2rem)] max-w-md">
      <DialogHeader><DialogTitle className="text-right">קבוצה חדשה</DialogTitle><DialogDescription className="text-right">בחרו שם, תמונה ומשתתפים</DialogDescription></DialogHeader>
      <Input aria-label="שם הקבוצה" placeholder="שם הקבוצה" maxLength={60} value={name} onChange={e => setName(e.target.value)} />
      <EmojiPicker value={emoji} onChange={setEmoji} />
      <UserPicker users={users} selected={selected} onToggle={toggle} />
      <Button onClick={create} disabled={busy || !name.trim() || selected.size === 0} className="bg-chat-accent hover:opacity-90">
        {busy && <Loader2 className="animate-spin" />}יצירת קבוצה ({selected.size} משתתפים)
      </Button>
    </DialogContent>
  </Dialog>;
}

export function GroupInfoDialog({ open, onOpenChange, title, emoji, amAdmin, members, users, onRename, onAdd, onRemove, onSetAdmin, onLeave }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; emoji: string; amAdmin: boolean;
  members: GroupMember[]; users: PickUser[];
  onRename: (name: string, emoji: string) => Promise<boolean>; onAdd: (codes: string[]) => Promise<boolean>;
  onRemove: (memberId: string) => Promise<void>; onSetAdmin: (memberId: string, admin: boolean) => Promise<void>; onLeave: () => Promise<void>;
}) {
  const [name, setName] = useState(title);
  const [icon, setIcon] = useState(emoji);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setName(title); setIcon(emoji); setAdding(false); setSelected(new Set()); } }, [open, title, emoji]);
  const memberNames = new Set(members.map(m => m.user_name));
  const toggle = (code: string) => setSelected(prev => { const next = new Set(prev); if (next.has(code)) next.delete(code); else next.add(code); return next; });
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };
  return <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto">
        <DialogHeader className="items-center text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-secondary text-4xl">{icon}</span>
          <DialogTitle className="text-center">{title}</DialogTitle>
          <DialogDescription className="text-center">קבוצה · {members.length} משתתפים</DialogDescription>
        </DialogHeader>
        {amAdmin && <section className="space-y-2">
          <h4 className="text-sm font-semibold text-muted-foreground">עריכת הקבוצה</h4>
          <Input aria-label="שם הקבוצה" maxLength={60} value={name} onChange={e => setName(e.target.value)} />
          <EmojiPicker value={icon} onChange={setIcon} />
          <Button variant="secondary" disabled={busy || !name.trim() || (name === title && icon === emoji)} onClick={() => run(() => onRename(name, icon))}>שמירת שינויים</Button>
        </section>}
        <section className="space-y-1">
          <div className="flex items-center justify-between"><h4 className="text-sm font-semibold text-muted-foreground">משתתפים</h4>
            {amAdmin && !adding && <Button size="sm" variant="ghost" onClick={() => setAdding(true)}><UserPlus />הוספה</Button>}</div>
          {adding && <div className="space-y-2 rounded-md bg-secondary/40 p-2">
            <UserPicker users={users.filter(u => !memberNames.has(u.name))} selected={selected} onToggle={toggle} />
            <div className="flex gap-2"><Button size="sm" disabled={busy || selected.size === 0} onClick={() => run(async () => { if (await onAdd([...selected])) { setAdding(false); setSelected(new Set()); } })}>הוספת {selected.size}</Button><Button size="sm" variant="ghost" onClick={() => setAdding(false)}>ביטול</Button></div>
          </div>}
          {members.map(m => <div key={m.member_id} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-secondary/50">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/20 font-semibold text-primary">{m.user_name.slice(0, 1)}</span>
            <span className="min-w-0 flex-1 truncate">{m.is_me ? "את/ה" : m.user_name}</span>
            {m.is_admin && <span className="rounded bg-chat-accent px-1.5 py-0.5 text-[11px] font-semibold">מנהל/ת</span>}
            {amAdmin && !m.is_me && <>
              <Button size="icon" variant="ghost" aria-label={m.is_admin ? `הסרת ניהול מ${m.user_name}` : `מינוי ${m.user_name} למנהל`} title={m.is_admin ? "הסרת ניהול" : "מינוי למנהל"} disabled={busy} onClick={() => run(() => onSetAdmin(m.member_id, !m.is_admin))}><Crown /></Button>
              <Button size="icon" variant="ghost" aria-label={`הסרת ${m.user_name} מהקבוצה`} title="הסרה מהקבוצה" disabled={busy} onClick={() => run(() => onRemove(m.member_id))}><UserMinus /></Button>
            </>}
          </div>)}
        </section>
        <Button variant="ghost" className="justify-start text-destructive hover:text-destructive" onClick={() => setConfirmLeave(true)}><LogOut />יציאה מהקבוצה</Button>
      </DialogContent>
    </Dialog>
    <AlertDialog open={confirmLeave} onOpenChange={setConfirmLeave}>
      <AlertDialogContent dir="rtl">
        <AlertDialogHeader><AlertDialogTitle className="text-right">לצאת מ"{title}"?</AlertDialogTitle>
          <AlertDialogDescription className="text-right">הקבוצה תיעלם מהרשימה שלך ולא תקבל/י ממנה הודעות. ההודעות של שאר המשתתפים יישארו אצלם. אפשר לחזור רק אם מנהל יוסיף אותך שוב.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:justify-start"><AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => run(onLeave)}>יציאה</AlertDialogAction><AlertDialogCancel>ביטול</AlertDialogCancel></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}
