import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { auth } from '../services/auth/index.js';
import { USE_API } from '../config/env.js';
import { subscribeStore, getMe, clearApiCache } from '../services/store.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // In AWS mode, "verified" and "active" come from the DynamoDB profile, not from the login token.
  const withProfile = (u) => {
    const me = USE_API ? getMe() : null;
    return u && me ? { ...u, verified: me.verified, active: me.active } : u;
  };
  const refreshUser = useCallback(() => auth.getCurrentUser().then((u) => setUser(withProfile(u))), []);

  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
    return subscribeStore(() => {
      auth.getCurrentUser().then((u) => setUser(withProfile(u)));
    });
  }, [refreshUser]);

  const signIn = useCallback(async (email, password) => {
    const u = await auth.signIn(email, password);
    setUser(u);
    return u;
  }, []);
  const signOut = useCallback(async () => { await auth.signOut(); clearApiCache(); setUser(null); }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, refreshUser, signUp: auth.signUp, confirm: auth.confirm, mode: auth.mode }}>
      {children}
    </AuthContext.Provider>
  );
}
