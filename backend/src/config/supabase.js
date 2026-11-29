
import { createClient } from "@supabase/supabase-js";
import env from "./env.js";

const authOptions = {
  autoRefreshToken: false,
  persistSession: false,
  detectSessionInUrl: false,
};

export const supabaseAdmin = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: authOptions,
  }
);

export const createAuthClient = () => {
  return createClient(
    env.SUPABASE_URL,
    env.SUPABASE_ANON_KEY,
    {
      auth: authOptions,
    }
  );
};

export default supabaseAdmin;
