import { describe, expect, it } from 'vitest';
import { formatDate, formatDzd } from './format';

describe('formatDzd', () => {
  it('formats minor units as Algerian dinars in French', () => {
    const result = formatDzd(250000, 'fr');
    expect(result).toMatch(/DA$/);
    expect(result.replace(/[\s\u00a0\u202f]/g, '')).toContain('2500');
  });

  it('uses the Arabic dinar unit for Arabic', () => {
    expect(formatDzd(150000, 'ar')).toContain('د.ج');
  });
});

describe('formatDate', () => {
  it('renders an ISO date without throwing in any supported locale', () => {
    for (const lang of ['ar', 'fr', 'en'] as const) {
      expect(formatDate('2026-09-18', lang).length).toBeGreaterThan(0);
    }
  });
});
