import { useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Cloud, CloudOff, Loader2, LockKeyhole, LogOut, Mail, ShieldCheck } from "lucide-react";
import type { CloudLegacyStatus } from "@/lib/cryptoCloud";
import { withCryptoTimeout } from "@/lib/cryptoLoading";

export type CryptoCloudStatus = "local" | "loading" | "ready" | "pending" | "rejected" | "error";

interface CryptoAccountProps {
  session: Session | null;
  authError: string | null;
  cloudStatus: CryptoCloudStatus;
  legacyStatus: CloudLegacyStatus | null;
}

export const CryptoAccount = ({ session, authError, cloudStatus, legacyStatus }: CryptoAccountProps) => {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [showForm, setShowForm] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const submit = async () => {
    if (!email.trim() || password.length < 8) {
      toast({ title: "נא להזין אימייל תקין וסיסמה בת 8 תווים לפחות", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      if (mode === "sign-up") {
        const { data, error } = await withCryptoTimeout(() => supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        }));
        if (error) throw error;
        if (!data.session) {
          toast({ title: "נשלח קישור אימות", description: "אשר את האימייל כדי להפעיל שמירת ענן מאובטחת." });
        }
      } else {
        const { error } = await withCryptoTimeout(() => supabase.auth.signInWithPassword({ email: email.trim(), password }));
        if (error) throw error;
        toast({ title: "חשבון הקריפטו חובר", description: "ההתקדמות תיטען ותישמר בחשבון שלך." });
      }
      setPassword("");
    } catch (error) {
      toast({
        title: "החיבור לא הושלם",
        description: error instanceof Error ? error.message : "נסה שוב",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    try {
      const { error } = await withCryptoTimeout(() => supabase.auth.signOut());
      if (error) throw error;
    } catch (error) {
      toast({ title: "ההתנתקות לא הושלמה", description: error instanceof Error ? error.message : "נסה שוב", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  if (session) {
    return (
      <Card className="relative z-10 flex flex-col gap-3 border-primary/25 bg-card/70 p-4 sm:flex-row sm:items-center sm:justify-between" dir="rtl">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            {cloudStatus === "loading" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Cloud className="h-5 w-5" />}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="truncate text-sm">{session.user.email}</strong>
              {cloudStatus === "ready" && <Badge variant="outline" className="border-primary/40 text-primary">שמירת ענן פעילה</Badge>}
              {cloudStatus === "loading" && <Badge variant="secondary">טוען התקדמות</Badge>}
              {cloudStatus === "pending" && <Badge variant="secondary">ממתין לאישור ייבוא</Badge>}
              {cloudStatus === "rejected" && <Badge variant="destructive">הייבוא נדחה</Badge>}
              {cloudStatus === "error" && <Badge variant="destructive">שגיאת סנכרון</Badge>}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {cloudStatus === "pending"
                ? "השמירה המקומית נשמרה לבדיקת מנהל ולא שולבה בתגמולים עדיין."
                : legacyStatus === "approved"
                  ? "הייבוא אושר; הענן הוא מקור ההתקדמות היחיד."
                  : "אותה יתרה תופיע בכל מכשיר שתתחבר אליו."}
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" className="shrink-0 gap-2" disabled={busy} onClick={() => void signOut()}>
          <LogOut className="h-4 w-4" /> התנתק מחשבון הקריפטו
        </Button>
      </Card>
    );
  }

  return (
    <Card className="relative z-10 border-primary/20 bg-card/65 p-4" dir="rtl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CloudOff className="h-5 w-5" />
          </span>
          <div>
            <strong className="text-sm">התקדמות מקומית בלבד</strong>
            <p className="mt-1 text-xs text-muted-foreground">התחבר לחשבון קריפטו מאובטח כדי לשמור ולסנכרן בין מכשירים.</p>
          {authError && <p className="mt-1 text-xs text-destructive" role="alert">{authError} המשחק נפתח עם השמירה המקומית.</p>}
          </div>
        </div>
        <Button variant="outline" size="sm" className="gap-2" onClick={() => setShowForm((value) => !value)}>
          <ShieldCheck className="h-4 w-4" /> {showForm ? "סגור" : "הפעל שמירת ענן"}
        </Button>
      </div>

      {showForm && (
        <div className="mt-4 space-y-3 border-t border-border pt-4">
          <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/60 p-1">
            <Button type="button" size="sm" variant={mode === "sign-in" ? "default" : "ghost"} onClick={() => setMode("sign-in")}>התחברות</Button>
            <Button type="button" size="sm" variant={mode === "sign-up" ? "default" : "ghost"} onClick={() => setMode("sign-up")}>חשבון חדש</Button>
          </div>
          <label className="block space-y-1.5 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4" /> אימייל</span>
            <Input type="email" dir="ltr" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground"><LockKeyhole className="h-4 w-4" /> סיסמה</span>
            <Input type="password" dir="ltr" autoComplete={mode === "sign-up" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="לפחות 8 תווים" />
          </label>
          <Button className="w-full gap-2" disabled={busy} onClick={() => void submit()}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "sign-in" ? "התחבר וסנכרן" : "צור חשבון מאובטח"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">אפשר להשתמש בכל אימייל; אין צורך באימייל של בית הספר.</p>
        </div>
      )}
    </Card>
  );
};
