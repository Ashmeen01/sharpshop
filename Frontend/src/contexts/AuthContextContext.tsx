import { createContext } from 'react';

export interface User {
  id: number;
  email: string;
  full_name: string;
  is_staff: boolean;
  is_vendor: boolean;
  role?: string;
  vendor_logo?: string;
  ecommerce_enabled?: boolean;
  inventory_enabled?: boolean;
}

export interface AuthContextType {
  user: User | null;
  isStaff: boolean;
  loading: boolean;
  signOut: () => void;
  refreshUser: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
