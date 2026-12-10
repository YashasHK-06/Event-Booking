import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { api } from "@/lib/api-client";

type Role = "admin" | "customer";
type AuthState = {
  ready: boolean;
  userId: string | null;
  email: string | null;
  role: Role | null;
  login: (email: string, password: string) => Promise<Role>;
  register: (email: string, password: string, name: string) => Promise<{ confirmationRequired: boolean }>;
  logout: () => Promise<void>;
};
type Session = { accessToken: string; refreshToken: string };

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [role, setRole] = useState<Role | null>(null);

  useEffect(() => {
    const load = async (uid: string | null, mail: string | null) => {
      setUserId(uid);
      setEmail(mail);
      if (!uid) {
        setRole(null);
        setReady(true);
        return;
      }
      try {
        const me = await api<{ role: Role }>("/api/auth/me", { auth: true });
        setRole(me.role);
      } catch {
        setRole("customer");
      }
      setReady(true);
    };
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setTimeout(() => void load(s?.user.id ?? null, s?.user.email ?? null), 0);
    });
    void supabase.auth.getSession().then(({ data }) => load(data.session?.user.id ?? null, data.session?.user.email ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const adopt = async (s: Session) => {
    await supabase.auth.setSession({ access_token: s.accessToken, refresh_token: s.refreshToken });
  };

  const value: AuthState = {
    ready, userId, email, role,
    login: async (mail, password) => {
      const res = await api<{ user: { role: Role }; session: Session }>("/api/auth/login", {
        method: "POST", body: JSON.stringify({ email: mail, password }),
      });
      await adopt(res.session);
      setRole(res.user.role);
      return res.user.role;
    },
    register: async (mail, password, name) => {
      const res = await api<{ session: Session | null; confirmationRequired: boolean }>("/api/auth/register", {
        method: "POST", body: JSON.stringify({ email: mail, password, name }),
      });
      if (res.session) await adopt(res.session);
      return { confirmationRequired: res.confirmationRequired };
    },
    logout: async () => {
      await supabase.auth.signOut();
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside AuthProvider");
  return v;
}