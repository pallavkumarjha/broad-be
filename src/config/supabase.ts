import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

// Database types (will be generated from Supabase CLI later)
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          handle: string | null;
          display_name: string;
          bio: string | null;
          avatar_url: string | null;
          country_code: string | null;
          phone_number: string | null;
          expo_push_token: string | null;
          role: string;
          is_available: boolean;
          latitude: number | null;
          longitude: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          handle?: string | null;
          display_name: string;
          bio?: string | null;
          avatar_url?: string | null;
          country_code?: string | null;
          phone_number?: string | null;
          expo_push_token?: string | null;
          role?: string;
          is_available?: boolean;
          latitude?: number | null;
          longitude?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          handle?: string | null;
          display_name?: string;
          bio?: string | null;
          avatar_url?: string | null;
          country_code?: string | null;
          phone_number?: string | null;
          expo_push_token?: string | null;
          role?: string;
          is_available?: boolean;
          latitude?: number | null;
          longitude?: number | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      rides: {
        Row: {
          id: string;
          creator_id: string;
          title: string;
          tagline: string | null;
          route_summary: string | null;
          starts_at: string;
          meetup_location: any | null;
          pace: string | null;
          experience_level: string | null;
          max_riders: number | null;
          status: string;
          // New trip fields
          name: string | null;
          date_iso: string | null;
          meetup_iso: string | null;
          meet_location: string | null;
          distance: string | null;
          gear_callout: string | null;
          comm_signals: string[] | null;
          safety_checks: string[] | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          creator_id: string;
          title: string;
          tagline?: string | null;
          route_summary?: string | null;
          starts_at: string;
          meetup_location?: any | null;
          pace?: string | null;
          experience_level?: string | null;
          max_riders?: number | null;
          status?: string;
          // New trip fields
          name?: string | null;
          date_iso?: string | null;
          meetup_iso?: string | null;
          meet_location?: string | null;
          distance?: string | null;
          gear_callout?: string | null;
          comm_signals?: string[] | null;
          safety_checks?: string[] | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          creator_id?: string;
          title?: string;
          tagline?: string | null;
          route_summary?: string | null;
          starts_at?: string;
          meetup_location?: any | null;
          pace?: string | null;
          experience_level?: string | null;
          max_riders?: number | null;
          status?: string;
          // New trip fields
          name?: string | null;
          date_iso?: string | null;
          meetup_iso?: string | null;
          meet_location?: string | null;
          distance?: string | null;
          gear_callout?: string | null;
          comm_signals?: string[] | null;
          safety_checks?: string[] | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      garages: {
        Row: {
          id: string;
          owner_id: string;
          label: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          label?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          label?: string;
          created_at?: string;
        };
      };
      motorcycles: {
        Row: {
          id: string;
          garage_id: string;
          make: string;
          model: string;
          year: number;
          nickname: string | null;
          vin: string | null;
          odometer_km: number | null;
          last_serviced_at: string | null;
          deleted_at: string | null;
          created_at: string;
          is_primary: boolean;
          category: string | null;
          colorway: string | null;
          plate: string | null;
          mileage_km: number | null;
          service_last_iso: string | null;
          service_next_iso: string | null;
          service_odometer_km: number | null;
          service_focus: string[] | null;
          service_next_checklist: string[] | null;
          mods: string[] | null;
          highlights: string[] | null;
        };
        Insert: {
          id?: string;
          garage_id: string;
          make: string;
          model: string;
          year: number;
          nickname?: string | null;
          vin?: string | null;
          odometer_km?: number | null;
          last_serviced_at?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          is_primary?: boolean;
          category?: string | null;
          colorway?: string | null;
          plate?: string | null;
          mileage_km?: number | null;
          service_last_iso?: string | null;
          service_next_iso?: string | null;
          service_odometer_km?: number | null;
          service_focus?: string[] | null;
          service_next_checklist?: string[] | null;
          mods?: string[] | null;
          highlights?: string[] | null;
        };
        Update: {
          id?: string;
          garage_id?: string;
          make?: string;
          model?: string;
          year?: number;
          nickname?: string | null;
          vin?: string | null;
          odometer_km?: number | null;
          last_serviced_at?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          is_primary?: boolean;
          category?: string | null;
          colorway?: string | null;
          plate?: string | null;
          mileage_km?: number | null;
          service_last_iso?: string | null;
          service_next_iso?: string | null;
          service_odometer_km?: number | null;
          service_focus?: string[] | null;
          service_next_checklist?: string[] | null;
          mods?: string[] | null;
          highlights?: string[] | null;
        };
      };
      motorcycle_service_entries: {
        Row: {
          id: string;
          motorcycle_id: string;
          title: string;
          date_iso: string;
          summary: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          motorcycle_id: string;
          title: string;
          date_iso: string;
          summary?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          motorcycle_id?: string;
          title?: string;
          date_iso?: string;
          summary?: string | null;
          created_at?: string;
        };
      };
      motorcycle_tasks: {
        Row: {
          id: string;
          motorcycle_id: string;
          label: string;
          status: 'pending' | 'done';
          due_iso: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          motorcycle_id: string;
          label: string;
          status?: 'pending' | 'done';
          due_iso?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          motorcycle_id?: string;
          label?: string;
          status?: 'pending' | 'done';
          due_iso?: string | null;
          created_at?: string;
        };
      };
      motorcycle_documents: {
        Row: {
          id: string;
          motorcycle_id: string;
          title: string;
          status: 'valid' | 'expiring' | 'expired';
          updated_iso: string;
          expires_iso: string | null;
          storage: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          motorcycle_id: string;
          title: string;
          status: 'valid' | 'expiring' | 'expired';
          updated_iso: string;
          expires_iso?: string | null;
          storage?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          motorcycle_id?: string;
          title?: string;
          status?: 'valid' | 'expiring' | 'expired';
          updated_iso?: string;
          expires_iso?: string | null;
          storage?: string | null;
          created_at?: string;
        };
      };
      garage_workspace_notes: {
        Row: {
          garage_id: string;
          content: string;
          updated_at: string;
        };
        Insert: {
          garage_id: string;
          content?: string;
          updated_at?: string;
        };
        Update: {
          garage_id?: string;
          content?: string;
          updated_at?: string;
        };
      };
    };
  };
}

// Create untyped client to avoid TypeScript issues
export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
export const supabaseService = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
