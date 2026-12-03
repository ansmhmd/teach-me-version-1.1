type LogLevel = 'info' | 'warn' | 'error' | 'debug' | 'security';

interface LogEntry {
  level: LogLevel;
  message: string;
  meta?: Record<string, unknown>;
  timestamp: string;
}

const queue: LogEntry[] = [];
const MAX_BATCH = 10;
const FLUSH_INTERVAL = 5000;

function enqueue(level: LogLevel, message: string, meta?: Record<string, unknown>) {
  queue.push({ level, message, meta, timestamp: new Date().toISOString() });
  if (queue.length >= MAX_BATCH) flush();
  if (level === 'security') console.warn(`[SECURITY] ${message}`, meta || '');
  if (level === 'error') console.error(`[ERROR] ${message}`, meta || '');
}

async function flush() {
  if (queue.length === 0) return;
  const batch = queue.splice(0);
  try {
    const { supabase } = await import('../config/supabase');
    await supabase.from('logs').insert(batch.map(({ level, message, meta, timestamp }) => ({
      level, message, meta: meta || {}, created_at: timestamp,
    })));
  } catch {
    batch.forEach(e => {
      const consoleMethod = e.level === 'error' ? 'error' : e.level === 'security' ? 'warn' : 'log';
      console[consoleMethod](`[${e.level}] ${e.message}`, e.meta || '');
    });
  }
}

setInterval(flush, FLUSH_INTERVAL);

export const logger = {
  info: (message: string, meta?: Record<string, unknown>) => enqueue('info', message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => enqueue('warn', message, meta),
  error: (message: string, meta?: Record<string, unknown>) => enqueue('error', message, meta),
  debug: (message: string, meta?: Record<string, unknown>) => enqueue('debug', message, meta),
  security: (message: string, meta?: Record<string, unknown>) => enqueue('security', message, meta),
  audit: (event: string, userId: string, meta?: Record<string, unknown>) =>
    enqueue('security', event, { userId, ...meta, auditEvent: true }),
};
