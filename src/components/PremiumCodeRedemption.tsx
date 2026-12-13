import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { getSchoolAccessToken } from "@/lib/schoolAccess";

interface PremiumCodeRedemptionProps {
  userCode: string;
  onPremiumActivated: () => void;
}

const PREMIUM_CODES: Record<string, number> = {
  "259406986": 14,
  "779973275": 7,
  "257313100": 7,
};

export const PremiumCodeRedemption = ({ userCode, onPremiumActivated }: PremiumCodeRedemptionProps) => {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleRedeem = async () => {
    if (!code.trim()) return;

    const duration = PREMIUM_CODES[code.trim()];
    if (!duration) {
      toast({ title: "קוד לא תקין", description: "הקוד שהזנת אינו קוד חבר מועדון תקף.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("school-access", {
        body: { action: "redeemPremium", userCode, premiumCode: code.trim(), schoolToken: getSchoolAccessToken() },
      });
      if (error || !data?.isPremium) throw new Error(data?.error || "לא ניתן להפעיל את הקוד");

      toast({
        title: `🌟 חבר מועדון ל-${duration} ימים!`,
        description: data.expiresAt ? `המנוי שלך יפוג בתאריך ${new Date(data.expiresAt).toLocaleDateString("he-IL")}` : "חבר המועדון הופעל",
      });

      setCode("");
      onPremiumActivated();
    } catch (err) {
      console.error("Premium code error:", err);
      toast({ title: "שגיאה", description: "לא ניתן להפעיל את הקוד. נסה שוב.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-card rounded-2xl border-2 border-[#00C853]/30 p-6 space-y-4">
      <h3 className="text-lg font-bold text-center text-[#00C853]">🌟 הפעלת קוד חבר מועדון</h3>
      <p className="text-sm text-muted-foreground text-center">הזן קוד מיוחד כדי לקבל גישה לחבר מועדון</p>
      <div className="flex gap-2">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="הזן קוד חבר מועדון..."
          className="text-left"
          dir="ltr"
        />
        <Button
          onClick={handleRedeem}
          disabled={loading || !code.trim()}
          className="bg-[#00C853] hover:bg-[#00C853]/80 text-white min-w-[80px]"
        >
          {loading ? "..." : "הפעל"}
        </Button>
      </div>
    </div>
  );
};
