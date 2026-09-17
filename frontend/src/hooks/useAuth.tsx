import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import axios from "axios";
import { api, session, errorMessage } from "../services/api";
import type { AuthResponse, Profile } from "../models";
interface AuthState {
  auth: AuthResponse | null;
  profile: Profile | null;
  loading: boolean;
  error: string;
  signIn: (auth: AuthResponse) => void;
  signOut: () => void;
  setProfile: (profile: Profile) => void;
  reload: () => void;
}
const Context = createContext<AuthState | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState(() => {
    const stored = session();
    return stored && new Date(stored.expiresAt).getTime() > Date.now()
      ? stored
      : null;
  });
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(!!auth);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  function signOut() {
    sessionStorage.removeItem("fric.session");
    setAuth(null);
    setProfile(null);
    setError("");
    setLoading(false);
  }
  function signIn(value: AuthResponse) {
    sessionStorage.setItem("fric.session", JSON.stringify(value));
    setProfile(null);
    setLoading(true);
    setAuth(value);
  }
  useEffect(() => {
    window.addEventListener("fric:logout", signOut);
    return () => window.removeEventListener("fric:logout", signOut);
  }, []);
  useEffect(() => {
    if (!auth) return;
    const timeout = window.setTimeout(
      signOut,
      Math.max(0, new Date(auth.expiresAt).getTime() - Date.now()),
    );
    let active = true;
    setLoading(true);
    setError("");
    api
      .get<Profile>("/profile")
      .then((r) => {
        if (active) setProfile(r.data);
      })
      .catch((e) => {
        if (active && !(axios.isAxiosError(e) && e.response?.status === 404))
          setError(errorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [auth, revision]);
  return (
    <Context.Provider
      value={{
        auth,
        profile,
        loading,
        error,
        signIn,
        signOut,
        setProfile,
        reload: () => setRevision((x) => x + 1),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useAuth() {
  const context = useContext(Context);
  if (!context) throw new Error("AuthProvider ausente");
  return context;
}
