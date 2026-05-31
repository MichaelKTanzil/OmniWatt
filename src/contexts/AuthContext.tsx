import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  logout: () => Promise<void>;
  userData: UserData | null;
  refreshUserData: (overrideUser?: User | null) => Promise<void>;
}

interface UserData {
  name: string;
  email: string;
  dailyRate?: number;
  timezone?: 'WIB' | 'WITA' | 'WIT';
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  logout: async () => {},
  userData: null,
  refreshUserData: async () => {}
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUserData = useCallback(async (overrideUser?: User | null) => {
    const targetUser = overrideUser ?? auth.currentUser;
    if (!targetUser) {
      setUserData(null);
      return;
    }

    try {
      const docRef = doc(db, 'users', targetUser.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setUserData(docSnap.data() as UserData);
      } else {
        setUserData({ name: targetUser.displayName || 'User', email: targetUser.email || '' });
      }
    } catch (error) {
      console.error("Failed to refresh user data:", error);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      await refreshUserData(user);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const logout = async () => {
    await signOut(auth);
  };

  const contextValue = useMemo(() => ({
    user, loading, logout, userData, refreshUserData
  }), [user, loading, userData, refreshUserData]);

  return (
    <AuthContext.Provider value={contextValue}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
