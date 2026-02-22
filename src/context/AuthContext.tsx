import { createContext, useContext, useState, ReactNode } from 'react';

interface AuthContextType {
  authenticatedClinicId: string | null;
  isSuperAdmin: boolean;
  login: (password: string, clinicId?: string) => Promise<'admin' | 'superadmin' | null>;
  logout: () => void;
  changePassword: (newPassword: string) => void;
  changeSuperAdminPassword: (newPassword: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authenticatedClinicId, setAuthenticatedClinicId] = useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [adminPassword, setAdminPassword] = useState('admin');
  const [superAdminPassword, setSuperAdminPassword] = useState('superadmin');

  const login = async (password: string, clinicId?: string) => {
    // Check Super Admin first
    if (password === superAdminPassword) {
      setAuthenticatedClinicId(null);
      setIsSuperAdmin(true);
      return 'superadmin';
    }

    // Check Clinic Admin
    if (clinicId) {
      try {
        const response = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clinicId, password }),
        });

        if (response.ok) {
          setAuthenticatedClinicId(clinicId);
          setIsSuperAdmin(false);
          return 'admin';
        }
      } catch (error) {
        console.error('Login error:', error);
      }
    }

    return null;
  };

  const logout = () => {
    setAuthenticatedClinicId(null);
    setIsSuperAdmin(false);
  };

  const changePassword = (newPassword: string) => {
    setAdminPassword(newPassword);
  };

  const changeSuperAdminPassword = (newPassword: string) => {
    setSuperAdminPassword(newPassword);
  };

  return (
    <AuthContext.Provider value={{ 
      authenticatedClinicId, 
      isSuperAdmin, 
      login, 
      logout, 
      changePassword,
      changeSuperAdminPassword
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
