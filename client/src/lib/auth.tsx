import { createContext, useContext, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import type { AuthUser, UserRole } from '../types/api';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    name: string;
    orgName: string;
    email: string;
    password: string;
    role: UserRole;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function roleHomePath(role: UserRole): string {
  switch (role) {
    case 'lender':
      return '/dashboard';
    case 'warehouse':
      return '/warehouse';
    case 'auditor':
      return '/audit';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data: user = null, isLoading } = useQuery<AuthUser | null>({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        return await api.me();
      } catch {
        return null;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  const login = async (email: string, password: string) => {
    const loggedIn = await api.login(email, password);
    queryClient.setQueryData(['auth', 'me'], loggedIn);
    await queryClient.invalidateQueries();
    return loggedIn;
  };

  const register = async (payload: {
    name: string;
    orgName: string;
    email: string;
    password: string;
    role: UserRole;
  }) => {
    const registered = await api.register(payload);
    queryClient.setQueryData(['auth', 'me'], registered);
    await queryClient.invalidateQueries();
    return registered;
  };

  const logout = async () => {
    await api.logout();
    queryClient.setQueryData(['auth', 'me'], null);
    queryClient.clear();
  };

  const refreshUser = async () => {
    await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
