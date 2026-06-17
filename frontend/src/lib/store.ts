import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  privateKey: string | null;
  publicKey: string | null;
  setAuth: (user: User | null, accessToken: string | null, refreshToken: string | null) => void;
  setLocalKeys: (privateKey: string | null, publicKey: string | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      privateKey: null,
      publicKey: null,
      setAuth: (user, accessToken, refreshToken) =>
        set({ user, accessToken, refreshToken }),
      setLocalKeys: (privateKey, publicKey) =>
        set({ privateKey, publicKey }),
      logout: () =>
        set({ user: null, accessToken: null, refreshToken: null }),
    }),
    {
      name: 'zkauth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        privateKey: state.privateKey,
        publicKey: state.publicKey,
      }),
    }
  )
);
