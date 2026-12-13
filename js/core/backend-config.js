// Supabase connection. Leave empty to keep scores on this device only (local mode).
// The anon key is public by design; table access is locked down by RLS + RPC functions
// in docs/supabase.sql. Never put the service_role key here.
export const BACKEND = {
  supabaseUrl: '',
  supabaseAnonKey: '',
};
