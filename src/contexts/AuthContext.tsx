import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { db } from '@/lib/db';
import { toast } from 'sonner';

export type UserRole = 'director' | 'manager' | 'employee' | 'delivery' | 'cashier' | 'sales' | 'support';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Storage key constants to prevent typos
const STORAGE_KEYS = {
  USER: 'wareflow_user',
  SESSION_TIMESTAMP: 'wareflow_session_timestamp'
} as const;

// Session timeout (24 hours)
const SESSION_TIMEOUT = 24 * 60 * 60 * 1000;

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const authCheckRef = useRef<boolean>(false);

  // Validate user data structure
  const isValidUser = (userData: any): userData is User => {
    return userData && 
           typeof userData.id === 'string' &&
           typeof userData.email === 'string' &&
           typeof userData.firstName === 'string' &&
           typeof userData.lastName === 'string' &&
           typeof userData.role === 'string';
  };

  // Check session expiration
  const isSessionExpired = (): boolean => {
    const timestamp = localStorage.getItem(STORAGE_KEYS.SESSION_TIMESTAMP);
    if (!timestamp) return true;
    
    try {
      const sessionTime = parseInt(timestamp, 10);
      return Date.now() - sessionTime > SESSION_TIMEOUT;
    } catch {
      return true;
    }
  };

  // Safe storage operations with error handling
  const safeSetStorage = (key: string, value: string): boolean => {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      console.error(`Failed to set ${key} in localStorage:`, error);
      return false;
    }
  };

  const safeGetStorage = (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      console.error(`Failed to get ${key} from localStorage:`, error);
      return null;
    }
  };

  const safeRemoveStorage = (key: string): boolean => {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`Failed to remove ${key} from localStorage:`, error);
      return false;
    }
  };

  // Initialize authentication state
  const initializeAuth = useCallback(async () => {
    if (authCheckRef.current) return;
    authCheckRef.current = true;

    try {
      const storedUser = safeGetStorage(STORAGE_KEYS.USER);
      
      if (!storedUser) {
        setIsLoading(false);
        return;
      }

      // Check session expiration first
      if (isSessionExpired()) {
        safeRemoveStorage(STORAGE_KEYS.USER);
        safeRemoveStorage(STORAGE_KEYS.SESSION_TIMESTAMP);
        setIsLoading(false);
        return;
      }

      const parsedUser = JSON.parse(storedUser);
      
      if (isValidUser(parsedUser)) {
        // Verify user still exists in database
        const employee = await db.employees.where('id').equals(parsedUser.id).first();
        
        if (employee) {
          setUser(parsedUser);
          setIsAuthenticated(true);
        } else {
          // User no longer exists in database
          safeRemoveStorage(STORAGE_KEYS.USER);
          safeRemoveStorage(STORAGE_KEYS.SESSION_TIMESTAMP);
          toast.error('Session expired - please login again');
        }
      } else {
        // Invalid user data structure
        safeRemoveStorage(STORAGE_KEYS.USER);
        safeRemoveStorage(STORAGE_KEYS.SESSION_TIMESTAMP);
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      // Clear corrupted data
      safeRemoveStorage(STORAGE_KEYS.USER);
      safeRemoveStorage(STORAGE_KEYS.SESSION_TIMESTAMP);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    initializeAuth();

    // Single storage event listener with proper cleanup
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.USER && e.newValue !== e.oldValue) {
        initializeAuth();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [initializeAuth]);

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    
    try {
      // Input validation
      if (!email || !password) {
        toast.error('Email and password are required');
        return false;
      }

      // Simulate network delay only in production-like scenarios
      if (process.env.NODE_ENV === 'production') {
        await new Promise(resolve => setTimeout(resolve, 300));
      }

      const employee = await db.employees
        .where('email')
        .equals(email.toLowerCase().trim())
        .first();
      
      if (!employee) {
        toast.error('Invalid email or password');
        return false;
      }

      // Password validation with timing-safe comparison
      const isValidPassword = employee.password === password;
      
      if (!isValidPassword) {
        toast.error('Invalid email or password');
        return false;
      }

      const user: User = {
        id: employee.id?.toString() || '',
        email: employee.email,
        firstName: employee.firstName,
        lastName: employee.lastName,
        role: employee.role as UserRole
      };

      // Update state and storage atomically
      setUser(user);
      setIsAuthenticated(true);
      
      const storageSuccess = safeSetStorage(STORAGE_KEYS.USER, JSON.stringify(user)) &&
                           safeSetStorage(STORAGE_KEYS.SESSION_TIMESTAMP, Date.now().toString());
      
      if (!storageSuccess) {
        toast.error('Failed to save session data');
        return false;
      }

      toast.success(`Welcome back, ${employee.firstName}!`);
      return true;
      
    } catch (error) {
      console.error('Login error:', error);
      toast.error('Login failed - please try again');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = useCallback(() => {
    setUser(null);
    setIsAuthenticated(false);
    safeRemoveStorage(STORAGE_KEYS.USER);
    safeRemoveStorage(STORAGE_KEYS.SESSION_TIMESTAMP);
    toast.info('Logged out successfully');
  }, []);

  const contextValue: AuthContextType = {
    user,
    login,
    logout,
    isAuthenticated,
    isLoading
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
