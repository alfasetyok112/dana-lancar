// All data access goes through server functions (src/lib/aidtrace.functions.ts);
// tables have RLS enabled with no browser policies.
export { supabase } from "@/integrations/supabase/client";
