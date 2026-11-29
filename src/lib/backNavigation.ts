import { useEffect, useRef } from 'react';
import { isAndroidNative } from './androidAuth';

type BackHandler = () => boolean;

const handlers: Array<{ id: number; fn: BackHandler }> = [];
let nextId = 1;

/**
 * Registers a LIFO back-navigation handler.
 * Return `true` when the handler consumed the back event (e.g. closed a modal or navigated up).
 */
export function registerBackHandler(fn: BackHandler): () => void {
  const id = nextId++;
  handlers.push({ id, fn });
  return () => {
    const idx = handlers.findIndex((h) => h.id === id);
    if (idx !== -1) handlers.splice(idx, 1);
  };
}

/**
 * Invokes registered handlers from top of stack to bottom until one consumes the back action.
 */
export function runBackNavigation(): boolean {
  for (let i = handlers.length - 1; i >= 0; i--) {
    try {
      if (handlers[i].fn()) return true;
    } catch {
      // Ignore individual handler failures and fall through
    }
  }
  return false;
}

/**
 * Pushes a lightweight browser history entry on non-native web so browser swipe-back / Back button
 * fires `popstate` instead of leaving the SPA.
 */
export function pushBackHistoryState(tag: string): void {
  if (typeof window === 'undefined' || isAndroidNative()) return;
  if (window.location.protocol === 'file:') return;
  try {
    window.history.pushState({ tmBack: tag }, '');
  } catch {
    // Ignore restricted history contexts
  }
}

/**
 * React hook that registers a back handler while `enabled` is true.
 */
export function useBackHandler(handler: BackHandler, enabled = true): void {
  const ref = useRef(handler);
  ref.current = handler;

  useEffect(() => {
    if (!enabled) return;
    return registerBackHandler(() => ref.current());
  }, [enabled]);
}
