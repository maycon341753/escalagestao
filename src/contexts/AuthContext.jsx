import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [carregandoSessao, setCarregandoSessao] = useState(true);
  const [admin, setAdmin] = useState({ userId: null, valor: false });

  useEffect(() => {
    let ativo = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!ativo) return;
      setSession(data.session);
      setCarregandoSessao(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_evento, novaSessao) => setSession(novaSessao));
    return () => {
      ativo = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id ?? null;

  // Verifica no banco (função is_admin) se o usuário pode alterar dados.
  useEffect(() => {
    if (!userId) return;
    let ativo = true;
    supabase.rpc('is_admin').then(({ data, error }) => {
      if (ativo) setAdmin({ userId, valor: !error && data === true });
    });
    return () => {
      ativo = false;
    };
  }, [userId]);

  const entrar = useCallback(async (email, senha) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) throw error;
  }, []);

  const sair = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const verificandoAdmin = Boolean(userId) && admin.userId !== userId;

  const valor = useMemo(
    () => ({
      session,
      usuario: session?.user ?? null,
      isAdmin: Boolean(userId) && admin.userId === userId && admin.valor,
      carregando: carregandoSessao || verificandoAdmin,
      entrar,
      sair,
    }),
    [session, userId, admin, carregandoSessao, verificandoAdmin, entrar, sair],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
