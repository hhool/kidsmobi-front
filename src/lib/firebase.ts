/**
 * Auth-only Firebase setup, loaded ON DEMAND.
 *
 * WHY IT IS LAZY (audit H2, 2026-12-31)
 * -------------------------------------
 * This module used to `initializeApp()` + `getAuth()` at module scope and
 * export a ready `auth` singleton. App.tsx imported that singleton, so the
 * Firebase auth SDK — and the hidden `__/auth/iframe.js` frame it fetches
 * (~96 KB transfer, 59 KB reported unused by Lighthouse) — was pulled into the
 * entry chunk and its `firebase-vendor` modulepreload was emitted into EVERY
 * prerendered page. A reader on a guide page who never signs in paid for the
 * sign-in runtime on every visit.
 *
 * The only pages that can actually use auth are `/auth` (and `/search`, which
 * shares the noindex treatment) and the admin panel. So:
 *
 *   - `getFirebaseAuth()` dynamically imports `firebase/app` + `firebase/auth`
 *     and memoises the instance. It is what event handlers call.
 *   - `getCachedAuth()` returns the instance ONLY if it was already loaded, for
 *     synchronous read sites (`auth.currentUser`). Before load it answers null,
 *     which is the truth: nobody is signed in until the SDK has read storage.
 *   - `getCurrentFirebaseUser()` is a thin `getCachedAuth()?.currentUser`.
 *
 * App.tsx calls `ensureAuth` from an effect that runs only on the auth/admin
 * surfaces (or when this tab already has a Firebase session hint in
 * localStorage), and skips the subscription elsewhere. Public pages therefore
 * never load the chunk until the reader clicks Sign In.
 *
 * Firestore metadata (CMS content, asset catalog) lives in Cloudflare D1 behind
 * the Worker API — see cmsD1Service.ts — so auth is the only Firebase surface.
 */
import type { Auth, User } from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";

let loading: Promise<Auth> | null = null;
let cached: Auth | null = null;

/** True once the auth SDK is in memory (so sync readers can trust it). */
export function isFirebaseLoaded(): boolean {
  return cached !== null;
}

/**
 * Loads the Firebase auth SDK once and configures local persistence.
 * Safe to call repeatedly; concurrent callers share one promise.
 */
export function getFirebaseAuth(): Promise<Auth> {
  if (!loading) {
    loading = (async () => {
      const [appModule, authModule] = await Promise.all([
        import("firebase/app"),
        import("firebase/auth"),
      ]);
      const app = appModule.getApps().length
        ? appModule.getApp()
        : appModule.initializeApp(firebaseConfig);
      const auth = authModule.getAuth(app);
      try {
        await authModule.setPersistence(auth, authModule.browserLocalPersistence);
      } catch (error) {
        console.warn("Failed to set Firebase auth persistence", error);
      }
      cached = auth;
      return auth;
    })().catch((error) => {
      // Let a later call retry instead of caching a rejected promise forever.
      loading = null;
      throw error;
    });
  }
  return loading;
}

/** The auth instance if it is already loaded; null before first use. */
export function getCachedAuth(): Auth | null {
  return cached;
}

/** Synchronous current user read — null until the SDK has been loaded. */
export function getCurrentFirebaseUser(): User | null {
  return cached?.currentUser ?? null;
}

/**
 * A minimal "this browser may have a session" hint.
 *
 * Firebase persists its session under a key starting with `firebase:authUser:`.
 * Reading that key does not load the SDK: it tells the app whether subscribing
 * to `onAuthStateChanged` on a public page can possibly fire with a user. If
 * the hint is absent and the route is not an auth/admin surface, the listener
 * is skipped and the SDK stays unloaded.
 */
export function hasFirebaseSessionHint(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i) || "";
      if (key.startsWith("firebase:authUser:")) return true;
    }
  } catch {
    // Storage can be blocked (private mode / sandboxed iframe): no hint.
  }
  return false;
}