import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api, HttpError, message } from "../services/api";
import {
  type MobileRelease,
  type Route,
  type Settings,
  type Stats,
  type User,
} from "../types/model";
import { type Palette } from "./theme";

export type AppState = {
  p: Palette;
  user: User | null;
  settings?: Settings;
  stats?: Stats;
  latestRelease: MobileRelease | null;
  checkUpdate: () => Promise<MobileRelease | null>;
  saved: string[];
  offline: boolean;
  route: Route;
  roadTrack: string | null;
  selectRoadTrack: (track: string) => void;
  go: (to: Route, reset?: boolean) => void;
  back: () => void;
  leaveWeb: () => void;
  registerWebBack: (fn: (() => boolean) | null) => void;
  refresh: () => Promise<void>;
  pullRefresh: () => Promise<void>;
  refreshing: boolean;
  login: (u: User | null, offline?: boolean) => void;
  theme: () => void;
  favorite: (id: string) => Promise<void>;
  busy: boolean;
  run: (fn: () => Promise<void>) => Promise<void>;
  error: string;
  setError: (s: string) => void;
};

export const AppContext = createContext<AppState | null>(null);

export const useApp = () => useContext(AppContext)!;

export function useLoad<A>(path: string) {
  const { login } = useApp();
  const [state, set] = useState<{
    path: string;
    data?: A;
    error?: string;
    loading: boolean;
  }>({
    path: "",
    loading: Boolean(path),
  });
  const [epoch, tick] = useState(0);

  useEffect(() => {
    if (!path) return;
    let live = true;
    // Keep existing data while reloading the same path to prevent full-screen flicker.
    set((prev) =>
      prev.path === path
        ? { ...prev, error: undefined, loading: true }
        : { path, loading: true },
    );
    api<A>(path)
      .then((data) => {
        if (live) set({ path, data, loading: false });
      })
      .catch((e) => {
        if (!live) return;
        if (e instanceof HttpError && e.status === 401) login(null);
        else
          set((prev) => ({
            path,
            data: prev.path === path ? prev.data : undefined,
            error: message(e),
            loading: false,
          }));
      });
    return () => {
      live = false;
    };
  }, [path, epoch, login]);

  const reload = useCallback(() => tick((n) => n + 1), []);
  const matched = state.path === path;
  return {
    data: matched ? state.data : undefined,
    error: matched ? state.error : undefined,
    loading: matched ? state.loading : Boolean(path),
    reload,
  };
}
