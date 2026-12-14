import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
const cfg=window.ONEACCORD||{};
export const supabaseReady=Boolean(cfg.supabaseUrl&&cfg.supabaseAnonKey);
export const supabase=supabaseReady?createClient(cfg.supabaseUrl,cfg.supabaseAnonKey,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
export function requireSupabase(){if(!supabase)throw new Error('OneAccord services are not configured yet.');return supabase}
