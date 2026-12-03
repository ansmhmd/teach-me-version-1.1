import { env } from '@/config/env';
import { ApiError, apiFetch } from '@/shared/lib/http';
import { demoTutors, toSummary } from './demo-data';
import {
  tutorProfileSchema,
  tutorSearchSchema,
  type TutorFilters,
  type TutorProfile,
  type TutorSummary,
} from './types';

/** Pure filter function so search behaviour can be unit tested without the network. */
export function filterTutors(tutors: TutorSummary[], filters: TutorFilters): TutorSummary[] {
  const query = filters.q.trim().toLocaleLowerCase();
  return tutors.filter((tutor) => {
    if (filters.subject && !tutor.subjects.includes(filters.subject)) return false;
    if (filters.level && !tutor.levels.includes(filters.level)) return false;
    if (filters.tier && tutor.tier !== filters.tier) return false;
    if (query) {
      const haystack = `${tutor.name} ${tutor.city} ${tutor.subjects.join(' ')}`.toLocaleLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export async function searchTutors(filters: TutorFilters, signal?: AbortSignal): Promise<TutorSummary[]> {
  if (env.VITE_DEMO_MODE) {
    return filterTutors(demoTutors.map(toSummary), filters);
  }

  const params = new URLSearchParams();
  if (filters.q.trim()) params.set('q', filters.q.trim());
  if (filters.subject) params.set('subject', filters.subject);
  if (filters.level) params.set('level', filters.level);
  if (filters.tier) params.set('tier', filters.tier);
  const query = params.size ? `?${params.toString()}` : '';

  const result = await apiFetch(`/api/v2/tutors${query}`, { schema: tutorSearchSchema, signal });
  return result.items;
}

export async function getTutorProfile(id: string, signal?: AbortSignal): Promise<TutorProfile | null> {
  if (env.VITE_DEMO_MODE) {
    return demoTutors.find((tutor) => tutor.id === id) ?? null;
  }

  try {
    return await apiFetch(`/api/v2/tutors/${encodeURIComponent(id)}`, {
      schema: tutorProfileSchema,
      signal,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
