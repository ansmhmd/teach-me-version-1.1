type LogLevel = 'info' | 'warn' | 'error' | 'debug';

const LEVEL_PREFIX: Record<LogLevel, string> = {
  info: '[INFO]',
  warn: '[WARN]',
  error: '[ERROR]',
  debug: '[DEBUG]',
};

function log(level: LogLevel, message: string, meta?: Record<string, unknown>) {
  const entry = { level, message, meta, timestamp: new Date().toISOString() };
  const prefix = LEVEL_PREFIX[level];
  if (level === 'error') {
    console.error(prefix, message, meta || '');
  } else if (level === 'warn') {
    console.warn(prefix, message, meta || '');
  } else {
    console.log(prefix, message, meta || '');
  }

  try {
    const entries = JSON.parse(localStorage.getItem('tm_logs') || '[]');
    entries.push(entry);
    if (entries.length > 100) entries.splice(0, entries.length - 100);
    localStorage.setItem('tm_logs', JSON.stringify(entries));
  } catch {}
}

export const logger = {
  info: (message: string, meta?: Record<string, unknown>) => log('info', message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => log('warn', message, meta),
  error: (message: string, meta?: Record<string, unknown>) => log('error', message, meta),
  debug: (message: string, meta?: Record<string, unknown>) => log('debug', message, meta),
};
