import { z } from 'zod';

export const tutorTiers = ['professional', 'community'] as const;
export const tutorLevels = ['secondary', 'l3', 'master'] as const;
export const verificationStatuses = ['verified', 'pending', 'unverified'] as const;

export type TutorTier = (typeof tutorTiers)[number];
export type TutorLevel = (typeof tutorLevels)[number];
export type VerificationStatus = (typeof verificationStatuses)[number];

export type TutorFilters = {
  q: string;
  subject: string;
  level: TutorLevel | '';
  tier: TutorTier | '';
};

export const emptyFilters: TutorFilters = { q: '', subject: '', level: '', tier: '' };

const tutorSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  tier: z.enum(tutorTiers),
  verification: z.enum(verificationStatuses),
  subjects: z.array(z.string()),
  levels: z.array(z.enum(tutorLevels)),
  rating: z.number().min(0).max(5),
  lessonCount: z.number().int().nonnegative(),
  priceMinor: z.number().int().positive(),
  city: z.string(),
  languages: z.array(z.string()),
  initials: z.string(),
});

export const tutorSearchSchema = z.object({
  items: z.array(tutorSummarySchema),
  total: z.number().int().nonnegative(),
});

export type TutorSummary = z.infer<typeof tutorSummarySchema>;

export const reviewSchema = z.object({
  id: z.string(),
  author: z.string(),
  subject: z.string(),
  lessonCount: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  outcomeKey: z.string(),
  date: z.string(),
  comment: z.string(),
});

export type TutorReview = z.infer<typeof reviewSchema>;

export const tutorProfileSchema = tutorSummarySchema.extend({
  bio: z.string(),
  criteria: z.array(z.string()),
  reviews: z.array(reviewSchema),
});

export type TutorProfile = z.infer<typeof tutorProfileSchema>;

export const subjects = [
  { slug: 'math', labelKey: 'subject.math' },
  { slug: 'cs', labelKey: 'subject.cs' },
  { slug: 'physics', labelKey: 'subject.physics' },
  { slug: 'french', labelKey: 'subject.french' },
  { slug: 'english', labelKey: 'subject.english' },
  { slug: 'arabic', labelKey: 'subject.arabic' },
] as const;

export const levels = [
  { value: 'secondary', labelKey: 'level.secondary' },
  { value: 'l3', labelKey: 'level.l3' },
  { value: 'master', labelKey: 'level.master' },
] as const;
