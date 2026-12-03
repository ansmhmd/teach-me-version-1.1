import { createClient } from '@supabase/supabase-js';
import { mockSupabase } from './demo/supabase';

const isDemo = import.meta.env.VITE_DEMO_MODE === 'true';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://qeqgzslkgskgwtmfigmi.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = isDemo ? (mockSupabase as any) : createClient(supabaseUrl, supabaseAnonKey);
