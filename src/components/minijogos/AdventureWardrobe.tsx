import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SHOP_ITEMS } from "@/lib/playerEconomy";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { equippedId } from "@/lib/adventureOutfits";

export default function AdventureWardrobe({ admin, coins, unlocked, equipped, onChange }: { admin: boolean; coins: number; unlocked: string[]; equipped: Record<string, unknown>; onChange: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  async function equip(item: string) {
    setBusy(true);
    const { error } = await supabase.rpc("adventure_equip_item", { _item: item });
    if (error) toast.error(error.message);
    else { await onChange(); toast.success("Personalização salva para todas as eras"); }
    setBusy(false);
  }
  return <section aria-label="Personalizar personagem" className="space-y-3 border-y border-border py-4"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">Personalizar personagem</h3><span className="font-bold text-primary">{admin ? "∞" : coins}⚛</span></div><div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{SHOP_ITEMS.filter(i => i.slot === "outfit" || ["acc_oculos", "acc_mochila", "acc_luvas"].includes(i.id)).map(item => {
    const owned = unlocked.includes(item.id) || item.price === 0;
    const selected = equippedId(equipped[item.slot]) === item.id;
    return <Button key={item.id} variant={selected ? "secondary" : "outline"} className="h-auto flex-col whitespace-normal py-3" disabled={busy || selected || (!admin && !owned && coins < item.price)} onClick={() => void equip(item.id)}><span>{item.emoji} {item.name}</span><span className="text-xs">{selected ? "Equipado" : owned ? "Equipar" : admin ? "Grátis · equipar" : `${item.price}⚛ · comprar`}</span></Button>;
  })}</div></section>;
}