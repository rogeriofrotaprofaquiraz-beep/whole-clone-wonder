import { useEffect, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { rememberSchoolInvite, clearSchoolInvite } from "@/lib/schoolInvite";

type P = { full_name: string | null; birth_date: string | null; guardian_email: string | null; registration_completed: boolean; approved: boolean };

export function RegistrationGate({ children }: { children: ReactNode }) {
  const formUser = useRef<string | null>(null);
  const [uid, setUid] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [prof, setProf] = useState<P | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState({ full_name: "", birth_date: "", guardian_email: "" });
  const [saving, setSaving] = useState(false);
  const [schools, setSchools] = useState<{ id: string; name: string }[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string; school_id: string }[]>([]);
  const [schoolId, setSchoolId] = useState("");
  const [classId, setClassId] = useState("");
  const [inviteCode, setInviteCode] = useState(() => rememberSchoolInvite());
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState("");
  useEffect(() => {
    if (!uid || prof?.registration_completed !== false) return;
    setOptionsLoading(true);
    Promise.all([
      supabase.from("schools").select("id, name").order("name"),
      supabase.rpc("registration_classes"),
    ]).then(([s, c]) => {
      setSchools(s.data ?? []); setClasses(c.data ?? []);
      setOptionsError(s.error || c.error ? "Não foi possível carregar escolas e turmas. Tente novamente." : "");
      setOptionsLoading(false);
    });
  }, [uid, prof?.registration_completed]);

  const load = async (id: string | null, mail: string) => {
    setUid(id); setEmail(mail);
    if (!id) { setProf(null); setReady(true); return; }
    const [{ data: p }, { data: r }] = await Promise.all([
      supabase.from("profiles").select("full_name, birth_date, guardian_email, registration_completed, approved").eq("id", id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", id),
    ]);
    setIsAdmin(!!r?.some((x: any) => x.role === "admin"));
    setProf((p as any) ?? { full_name: null, birth_date: null, guardian_email: null, registration_completed: false, approved: false });
    if (formUser.current !== id) {
      formUser.current = id;
      setForm({ full_name: p?.full_name || "", birth_date: p?.birth_date || "", guardian_email: p?.guardian_email || "" });
    }
    setReady(true);
  };

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setTimeout(() => load(s?.user?.id ?? null, s?.user?.email ?? ""), 0);
    });
    supabase.auth.getUser().then(({ data }) => load(data.user?.id ?? null, data.user?.email ?? ""));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!ready) return <div className="min-h-screen flex items-center justify-center bg-background text-foreground">Carregando cadastro...</div>;
  if (!uid || !prof || isAdmin || prof.approved) return <>{children}</>;

  const sair = () => supabase.auth.signOut();

  if (!prof.registration_completed) {
    const salvar = async () => {
      if (!form.full_name.trim() || !form.birth_date || !form.guardian_email.trim()) { toast.error("Preencha todos os campos"); return; }
      if (!inviteCode.trim() && schools.length && (!schoolId || !classId)) { toast.error("Escolha sua escola e turma ou informe o código de convite"); return; }
      if (optionsError && !inviteCode.trim()) { toast.error(optionsError); return; }
      setSaving(true);
      const { error } = await supabase.rpc("submit_school_registration", {
        _name: form.full_name.trim(), _birth: form.birth_date, _guardian: form.guardian_email.trim(),
        _class: classId || null, _code: inviteCode.trim() || null,
      });
      setSaving(false);
      if (error) { toast.error(error.message); return; }
      clearSchoolInvite();
      toast.success("Cadastro enviado!");
      load(uid, email);
    };
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="w-full max-w-md space-y-4 rounded-xl border bg-card p-6 shadow">
          <h1 className="text-2xl font-black">Complete seu cadastro</h1>
          <p className="text-sm text-muted-foreground">Primeiro acesso: preencha seus dados. Depois, o administrador vai liberar sua conta.</p>
          <div><Label htmlFor="registration-name">Nome completo</Label><Input id="registration-name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
          <div><Label htmlFor="registration-email">E-mail</Label><Input id="registration-email" value={email} disabled /></div>
          <div><Label htmlFor="registration-birth">Data de nascimento</Label><Input id="registration-birth" type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} /></div>
          <div><Label htmlFor="school-invite">Código de convite da turma</Label><Input id="school-invite" value={inviteCode} onChange={e => setInviteCode(e.target.value.toUpperCase())} /></div>
          {optionsError && <p role="alert" className="text-sm text-destructive">{optionsError}</p>}
          <div><Label>Escola</Label>
            <select className="w-full h-10 rounded-md border bg-background px-3 text-sm" value={schoolId} onChange={(e) => { setSchoolId(e.target.value); setClassId(""); }}>
              <option value="">Selecione a escola</option>
              {schools.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select></div>
          <div><Label>Turma</Label>
            <select className="w-full h-10 rounded-md border bg-background px-3 text-sm" value={classId} disabled={!schoolId} onChange={(e) => setClassId(e.target.value)}>
              <option value="">Selecione a turma</option>
              {classes.filter((c) => c.school_id === schoolId).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select></div>
          <div><Label htmlFor="registration-guardian">E-mail do responsável</Label><Input id="registration-guardian" type="email" value={form.guardian_email} onChange={(e) => setForm({ ...form, guardian_email: e.target.value })} /></div>
          <Button className="w-full" onClick={salvar} disabled={saving || optionsLoading}>{saving ? "Enviando..." : "Enviar cadastro"}</Button>
          <Button variant="ghost" className="w-full" onClick={sair}>Sair</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-4 rounded-xl border bg-card p-6 text-center shadow">
        <div className="text-5xl">⏳</div>
        <h1 className="text-2xl font-black">Aguardando liberação</h1>
        <p className="text-sm text-muted-foreground">Seu cadastro foi recebido. Assim que o administrador liberar sua conta, você poderá entrar.</p>
        <Button variant="outline" onClick={() => load(uid, email)}>Verificar de novo</Button>
        <Button variant="ghost" onClick={sair}>Sair</Button>
      </div>
    </div>
  );
}
