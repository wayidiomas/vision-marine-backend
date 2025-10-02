import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from './environment';
import { Database } from '@/types/supabase';

// Client with anon key for public operations
export const supabaseClient: SupabaseClient<Database> = createClient<Database>(
  config.SUPABASE_URL,
  config.SUPABASE_ANON_KEY,
  {
    auth: {
      autoRefreshToken: true,
      persistSession: false, // Server doesn't need to persist sessions
    },
    db: {
      schema: 'public',
    },
  }
);

// Admin client with service role key for privileged operations
export const supabaseAdmin: SupabaseClient<Database> = createClient<Database>(
  config.SUPABASE_URL,
  config.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    db: {
      schema: 'public',
    },
  }
);

// Test database connection
export async function testDatabaseConnection(): Promise<boolean> {
  try {
    const { data, error } = await supabaseClient
      .from('usuarios')
      .select('count')
      .limit(1);

    if (error) {
      throw error;
    }

    return true;
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
}

// Get user by ID using admin client
export async function getUserById(id: string) {
  const { data, error } = await supabaseAdmin
    .from('usuarios')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

// Utility function to call Supabase stored procedures
export async function callFunction<T = any>(
  functionName: string,
  args: Record<string, any> = {}
): Promise<T> {
  const { data, error } = await supabaseAdmin.rpc(functionName, args);

  if (error) {
    throw error;
  }

  return data as T;
}