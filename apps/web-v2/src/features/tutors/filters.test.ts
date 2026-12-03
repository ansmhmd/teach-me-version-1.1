import { describe, expect, it } from 'vitest';
import { filterTutors } from './api';
import { demoTutors, toSummary } from './demo-data';
import { emptyFilters, type TutorFilters } from './types';

const all = demoTutors.map(toSummary);

describe('filterTutors', () => {
  const filters = (overrides: Partial<TutorFilters>): TutorFilters => ({ ...emptyFilters, ...overrides });

  it('returns every tutor with no filters', () => {
    expect(filterTutors(all, filters({}))).toHaveLength(all.length);
  });

  it('filters by subject slug', () => {
    const result = filterTutors(all, filters({ subject: 'math' }));
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((tutor) => tutor.subjects.includes('math'))).toBe(true);
  });

  it('filters by level and tier together', () => {
    const result = filterTutors(all, filters({ level: 'master', tier: 'professional' }));
    expect(result.every((tutor) => tutor.levels.includes('master') && tutor.tier === 'professional')).toBe(true);
  });

  it('searches name and city case-insensitively', () => {
    const result = filterTutors(all, filters({ q: 'ORAN' }));
    expect(result.map((tutor) => tutor.id)).toEqual(['karim-haddad']);
  });
});
