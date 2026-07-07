import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Booking {
  id: string;
  seat_number: number;
  seat_label: string;
  full_name: string;
  phone: string;
  transfer_datetime: string;
  slip_url: string | null;
  created_at: string;
}
