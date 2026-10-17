import { useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { resolveAccountRole, type AccountRole } from './account-role';

export type AppRole = "client" | "worker" | "admin";

export interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
}

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ session: null, user: null, loading: true });

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({ session, user: session?.user ?? null, loading: false });
    });
    supabase.auth.getSession().then(({ data }) => {
      setState({ session: data.session, user: data.session?.user ?? null, loading: false });
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return state;
}

export async function fetchUserRole(userId: string): Promise<AccountRole | null> {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role, is_primary")
    .eq("user_id", userId);
  if (error) throw error;
  return resolveAccountRole(data ?? []);
}

export async function selectAccountType(role: AccountRole, referralCode = '') {
  const { error } = await supabase.rpc('select_account_type', { _role: role, _referral_code: referralCode || undefined });
  if (error) throw error;
}

export function useUserRole(userId: string | undefined) {
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!userId) { setRole(null); setLoading(false); return; }
    setLoading(true);
    fetchUserRole(userId).then((r) => { setRole(r); setLoading(false); });
  }, [userId]);
  return { role, loading };
}
