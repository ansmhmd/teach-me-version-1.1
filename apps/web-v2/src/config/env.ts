import { z } from 'zod';

const bool = z.enum(['true', 'false']).default('true').transform((value) => value === 'true');

const schema = z.object({
  VITE_DEMO_MODE: bool,
  VITE_API_URL: z.url().default('http://localhost:3001'),
  VITE_SUPABASE_URL: z.url().optional().or(z.literal('')),
  VITE_SUPABASE_ANON_KEY: z.string().optional(),
});

export const env = schema.parse(import.meta.env);

export type Env = typeof env;
