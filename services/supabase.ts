import { createClient } from '@supabase/supabase-js';

// Helper to safely get env vars in both Vite (import.meta.env) and standard (process.env) environments
const getEnv = (key: string) => {
  // @ts-ignore
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
    // @ts-ignore
    return import.meta.env[key];
  }
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  return '';
};

// Access variables safely
const supabaseUrl = getEnv('NEXT_PUBLIC_SUPABASE_URL') || getEnv('VITE_SUPABASE_URL') || 'https://mmbooyehksiaomfsuczt.supabase.co';
const supabaseKey = getEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY') || getEnv('VITE_SUPABASE_ANON_KEY') || 'sb_publishable_j4PGjDhp-JMAzYjFN_MrVw_zFLLjtIv';

export const isSupabaseConfigured = supabaseUrl && supabaseKey && supabaseUrl !== 'undefined';

export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseKey) 
  : null;

export const getFileUrl = (path: string) => {
  if (!supabase) return '';
  const { data } = supabase.storage.from('designs').getPublicUrl(path);
  return data.publicUrl;
};