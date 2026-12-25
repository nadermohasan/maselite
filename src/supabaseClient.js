import { createClient } from "@supabase/supabase-js";
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
// ============================================================
// Hybrid Storage (sync + async backup)
// ============================================================
// - getItem/setItem/removeItem: sync (Supabase v2 بيتوقع sync)
// - Preferences: async backup (non-blocking) عشان الـsession تفضل
//   محفوظة حتى لو المستخدم مسح كاش الـWebView
// ============================================================

const memoryCache = {};

const hybridStorage = {
  getItem: (key) => {
    // 1) من الـmemory أولاً (أسرع، sync)
    if (key in memoryCache) return memoryCache[key];

    // 2) من localStorage (sync)
    try {
      const val = window.localStorage.getItem(key);
      if (val !== null) {
        memoryCache[key] = val;
        return val;
      }
    } catch (e) {
      console.warn("[hybridStorage] localStorage getItem failed:", e);
    }

    return null;
  },

  setItem: (key, value) => {
    // 1) sync: memory + localStorage
    memoryCache[key] = value;
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      console.warn("[hybridStorage] localStorage setItem failed:", e);
    }
    // 2) async backup: Preferences (fire-and-forget)
    Preferences.set({ key, value }).catch(() => {});
  },

  removeItem: (key) => {
    // 1) sync
    delete memoryCache[key];
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      console.warn("[hybridStorage] localStorage removeItem failed:", e);
    }
    // 2) async
    Preferences.remove({ key }).catch(() => {});
  },
};

// ============================================================
// Init: نقرأ من Preferences ونملأ memoryCache + localStorage
// (non-blocking — ما بنستناش، بس بنملأ cache في الخلفية)
// ============================================================

if (Capacitor.isNativePlatform()) {
  (async () => {
    try {
      const { keys } = await Preferences.keys();
      for (const key of keys) {
        const { value } = await Preferences.get({ key });
        if (value !== null) {
          // نملأ الـmemory cache
          if (!(key in memoryCache)) {
            memoryCache[key] = value;
          }
          // نملأ localStorage كـfallback
          try {
            if (window.localStorage.getItem(key) === null) {
              window.localStorage.setItem(key, value);
            }
          } catch {}
        }
      }
    } catch (e) {
      console.warn("[hybridStorage] init failed:", e);
    }
  })();
}

// ============================================================
// Supabase Client
// ============================================================

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storage: window.localStorage,
  },
});