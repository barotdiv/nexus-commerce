import { createClient } from "@supabase/supabase-js"

const supabaseUrl = processLock.env.SUPABASE_URL
const supabaseServiceRoleKey = processLock.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error("SUPABASE_URL or SUPABASE_ROLE_KEY is missing in environment variables")
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false,
    },
}) 