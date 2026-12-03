import { DEMO_USERS, DEMO_PROFILES } from './data';

const DEMO_SESSION_KEY = 'demo_session';

function getStoredUserId(): string | null {
  const raw = typeof window !== 'undefined' ? localStorage.getItem(DEMO_SESSION_KEY) : null;
  return raw ? JSON.parse(raw).userId : null;
}

function setStoredSession(userId: string) {
  localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify({ userId }));
}

function clearStoredSession() {
  localStorage.removeItem(DEMO_SESSION_KEY);
}

function createDemoSession(userId: string) {
  const user = Object.values(DEMO_USERS).find(u => u.id === userId)!;
  const access_token = `demo_token_${userId}`;
  return {
    data: {
      session: {
        access_token,
        user: { id: userId, email: user.email, user_metadata: user.user_metadata },
      },
    },
    error: null,
  };
}

let authChangeCallbacks: Array<(event: string, session: any) => void> = [];

export const mockSupabase = {
  auth: {
    getSession: async () => {
      const userId = getStoredUserId();
      if (!userId) return { data: { session: null }, error: null };
      const user = Object.values(DEMO_USERS).find(u => u.id === userId);
      if (!user) return { data: { session: null }, error: null };
      return createDemoSession(userId);
    },
    onAuthStateChange: (callback: (event: string, session: any) => void) => {
      authChangeCallbacks.push(callback);
      const userId = getStoredUserId();
      if (userId) {
        const session = createDemoSession(userId).data.session;
        callback('SIGNED_IN', session);
      }
      return {
        data: {
          subscription: { unsubscribe: () => { authChangeCallbacks = []; } },
        },
      };
    },
    signInWithPassword: async ({ email }: { email: string; password: string }) => {
      const user = (DEMO_USERS as any)[email];
      if (!user) return { data: { user: null, session: null }, error: new Error('Invalid email or password') };
      setStoredSession(user.id);
      const result = createDemoSession(user.id);
      authChangeCallbacks.forEach(cb => cb('SIGNED_IN', result.data.session));
      return result;
    },
    signUp: async ({ email }: { email: string; password: string }) => {
      const existing = (DEMO_USERS as any)[email];
      if (existing) return { data: { user: existing, session: null }, error: null };
      const newUser = { id: `demo-${Date.now()}`, email, user_metadata: { full_name: email.split('@')[0] }, app_metadata: { provider: 'email' } };
      (DEMO_USERS as any)[email] = newUser;
      return { data: { user: newUser, session: null }, error: null };
    },
    signInWithOAuth: async () => {
      const userId = 'demo-student-1';
      setStoredSession(userId);
      const result = createDemoSession(userId);
      authChangeCallbacks.forEach(cb => cb('SIGNED_IN', result.data.session));
      return result;
    },
    signOut: async () => {
      clearStoredSession();
      authChangeCallbacks.forEach(cb => cb('SIGNED_OUT', null));
      return { error: null };
    },
  },
  from: (table: string) => ({
    select: () => ({
      eq: () => ({
        single: async () => {
          if (table === 'profiles') {
            const userId = getStoredUserId();
            const profile = DEMO_PROFILES.find(p => p.user_id === userId);
            return { data: profile || null, error: null };
          }
          return { data: null, error: null };
        },
      }),
    }),
  }),
};
