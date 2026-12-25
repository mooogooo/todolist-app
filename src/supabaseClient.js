import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Read the callback before Supabase consumes its fragment. Keep recovery
// credentials separate from any normal session already open in this browser.
function isRecoveryCallback() {
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const query = new URLSearchParams(window.location.search);
  return fragment.get('type') === 'recovery' || fragment.has('error') ||
    query.get('error_code') === 'otp_expired';
}

export const recovering = isRecoveryCallback();
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: recovering
    ? { persistSession: false, autoRefreshToken: false, storageKey: 'skilltree-recovery' }
    : { detectSessionInUrl: false },
});
