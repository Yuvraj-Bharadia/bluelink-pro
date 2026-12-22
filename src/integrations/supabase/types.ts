export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          city: string | null
          created_at: string
          id: string
          is_default: boolean
          label: string | null
          lat: number | null
          line1: string
          line2: string | null
          lng: number | null
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string | null
          lat?: number | null
          line1: string
          line2?: string | null
          lng?: number | null
          owner_id: string
        }
        Update: {
          city?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string | null
          lat?: number | null
          line1?: string
          line2?: string | null
          lng?: number | null
          owner_id?: string
        }
        Relationships: []
      }
      admin_logs: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          id: string
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      api_rate_limits: {
        Row: {
          hits: number
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          hits?: number
          key: string
          window_start: string
        }
        Update: {
          hits?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      availability_exceptions: {
        Row: {
          date: string
          id: string
          is_blocked: boolean
          reason: string | null
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          date: string
          id?: string
          is_blocked?: boolean
          reason?: string | null
          worker_id: string
        }
        Update: {
          date?: string
          id?: string
          is_blocked?: boolean
          reason?: string | null
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_exceptions_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      availability_rules: {
        Row: {
          day_of_week: number
          end_time: string
          id: string
          is_recurring: boolean
          start_time: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          day_of_week: number
          end_time: string
          id?: string
          is_recurring?: boolean
          start_time: string
          worker_id: string
        }
        Update: {
          day_of_week?: number
          end_time?: string
          id?: string
          is_recurring?: boolean
          start_time?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_rules_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      booking_requests: {
        Row: {
          booking_id: string | null
          category_id: string | null
          client_id: string | null
          client_whatsapp_number: string | null
          created_at: string
          ends_at: string
          guest_name: string | null
          id: string
          location_text: string | null
          message: string | null
          service_label: string | null
          starts_at: string
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          category_id?: string | null
          client_id?: string | null
          client_whatsapp_number?: string | null
          created_at?: string
          ends_at: string
          guest_name?: string | null
          id?: string
          location_text?: string | null
          message?: string | null
          service_label?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
          worker_id: string
        }
        Update: {
          booking_id?: string | null
          category_id?: string | null
          client_id?: string | null
          client_whatsapp_number?: string | null
          created_at?: string
          ends_at?: string
          guest_name?: string | null
          id?: string
          location_text?: string | null
          message?: string | null
          service_label?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_requests_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_requests_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_requests_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      booking_status_history: {
        Row: {
          booking_id: string
          changed_at: string
          changed_by: string | null
          id: string
          note: string | null
          status: Database["public"]["Enums"]["booking_status"]
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          changed_at?: string
          changed_by?: string | null
          id?: string
          note?: string | null
          status: Database["public"]["Enums"]["booking_status"]
        }
        Update: {
          booking_id?: string
          changed_at?: string
          changed_by?: string | null
          id?: string
          note?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
        }
        Relationships: [
          {
            foreignKeyName: "booking_status_history_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          address_id: string | null
          category_id: string | null
          client_id: string | null
          created_at: string
          id: string
          is_emergency: boolean
          is_instant_booking: boolean
          is_reviewed: boolean
          notes: string | null
          photo_urls: string[]
          price_estimate: number | null
          price_final: number | null
          scheduled_end: string
          scheduled_start: string
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          address_id?: string | null
          category_id?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          is_emergency?: boolean
          is_instant_booking?: boolean
          is_reviewed?: boolean
          notes?: string | null
          photo_urls?: string[]
          price_estimate?: number | null
          price_final?: number | null
          scheduled_end: string
          scheduled_start: string
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
          worker_id: string
        }
        Update: {
          address_id?: string | null
          category_id?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          is_emergency?: boolean
          is_instant_booking?: boolean
          is_reviewed?: boolean
          notes?: string | null
          photo_urls?: string[]
          price_estimate?: number | null
          price_final?: number | null
          scheduled_end?: string
          scheduled_start?: string
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_entries: {
        Row: {
          booking_id: string | null
          created_at: string
          customer_name: string | null
          ends_at: string
          id: string
          kind: Database["public"]["Enums"]["calendar_entry_kind"]
          location_text: string | null
          notes: string | null
          service_label: string | null
          source: string
          starts_at: string
          title: string
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string
          customer_name?: string | null
          ends_at: string
          id?: string
          kind?: Database["public"]["Enums"]["calendar_entry_kind"]
          location_text?: string | null
          notes?: string | null
          service_label?: string | null
          source?: string
          starts_at: string
          title: string
          updated_at?: string
          worker_id: string
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          customer_name?: string | null
          ends_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["calendar_entry_kind"]
          location_text?: string | null
          notes?: string | null
          service_label?: string | null
          source?: string
          starts_at?: string
          title?: string
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_entries_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_entries_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      call_requests: {
        Row: {
          booking_id: string | null
          channel_token: string | null
          conversation_id: string | null
          created_at: string
          ended_at: string | null
          id: string
          requested_by: string
          started_at: string | null
          status: Database["public"]["Enums"]["call_status"]
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          channel_token?: string | null
          conversation_id?: string | null
          created_at?: string
          ended_at?: string | null
          id?: string
          requested_by: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["call_status"]
        }
        Update: {
          booking_id?: string | null
          channel_token?: string | null
          conversation_id?: string | null
          created_at?: string
          ended_at?: string | null
          id?: string
          requested_by?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["call_status"]
        }
        Relationships: [
          {
            foreignKeyName: "call_requests_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_requests_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          icon: string | null
          id: string
          is_active: boolean
          name: string
          parent_category_id: string | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          parent_category_id?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          parent_category_id?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_category_id_fkey"
            columns: ["parent_category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      client_reviews: {
        Row: {
          booking_id: string
          client_id: string
          comment: string | null
          created_at: string
          id: string
          rating_instructions: number | null
          rating_overall: number
          rating_punctuality: number | null
          rating_respect: number | null
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          client_id: string
          comment?: string | null
          created_at?: string
          id?: string
          rating_instructions?: number | null
          rating_overall: number
          rating_punctuality?: number | null
          rating_respect?: number | null
          worker_id: string
        }
        Update: {
          booking_id?: string
          client_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          rating_instructions?: number | null
          rating_overall?: number
          rating_punctuality?: number | null
          rating_respect?: number | null
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          created_at: string
          default_address_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_address_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          default_address_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_default_address_id_fkey"
            columns: ["default_address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
        ]
      }
      company_email_verifications: {
        Row: {
          attempts: number
          code_expires_at: string | null
          code_hash: string | null
          company_name: string
          created_at: string
          email: string
          last_sent_at: string | null
          sends: number
          sends_window_started_at: string
          updated_at: string
          user_id: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_expires_at?: string | null
          code_hash?: string | null
          company_name: string
          created_at?: string
          email: string
          last_sent_at?: string | null
          sends?: number
          sends_window_started_at?: string
          updated_at?: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          attempts?: number
          code_expires_at?: string | null
          code_hash?: string | null
          company_name?: string
          created_at?: string
          email?: string
          last_sent_at?: string | null
          sends?: number
          sends_window_started_at?: string
          updated_at?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_email_verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "account_directory"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "company_email_verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "display_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_email_verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          booking_id: string | null
          client_id: string
          created_at: string
          id: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          client_id: string
          created_at?: string
          id?: string
          worker_id: string
        }
        Update: {
          booking_id?: string | null
          client_id?: string
          created_at?: string
          id?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          discount_type: Database["public"]["Enums"]["discount_type"]
          discount_value: number
          expires_at: string | null
          id: string
          is_active: boolean
          usage_limit: number | null
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          discount_type: Database["public"]["Enums"]["discount_type"]
          discount_value: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          usage_limit?: number | null
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          discount_type?: Database["public"]["Enums"]["discount_type"]
          discount_value?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          usage_limit?: number | null
          used_count?: number
        }
        Relationships: []
      }
      favorites: {
        Row: {
          client_id: string
          created_at: string
          id: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          worker_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      guest_request_tokens: {
        Row: {
          created_at: string
          request_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          request_id: string
          token?: string
        }
        Update: {
          created_at?: string
          request_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "guest_request_tokens_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "booking_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          booking_id: string
          id: string
          issued_at: string
          payment_id: string | null
          pdf_url: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          id?: string
          issued_at?: string
          payment_id?: string | null
          pdf_url?: string | null
        }
        Update: {
          booking_id?: string
          id?: string
          issued_at?: string
          payment_id?: string | null
          pdf_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string | null
          conversation_id: string
          created_at: string
          file_url: string | null
          id: string
          read_at: string | null
          sender_id: string
          type: Database["public"]["Enums"]["message_type"]
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          conversation_id: string
          created_at?: string
          file_url?: string | null
          id?: string
          read_at?: string | null
          sender_id: string
          type?: Database["public"]["Enums"]["message_type"]
        }
        Update: {
          content?: string | null
          conversation_id?: string
          created_at?: string
          file_url?: string | null
          id?: string
          read_at?: string | null
          sender_id?: string
          type?: Database["public"]["Enums"]["message_type"]
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_read: boolean
          related_entity_id: string | null
          related_entity_type: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          related_entity_id?: string | null
          related_entity_type?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          related_entity_id?: string | null
          related_entity_type?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          booking_id: string
          client_id: string
          created_at: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          platform_fee: number
          status: Database["public"]["Enums"]["payment_status"]
          stripe_payment_intent_id: string | null
          updated_at: string
          worker_id: string
          worker_payout: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id: string
          client_id: string
          created_at?: string
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          platform_fee?: number
          status?: Database["public"]["Enums"]["payment_status"]
          stripe_payment_intent_id?: string | null
          updated_at?: string
          worker_id: string
          worker_payout?: number
        }
        Update: {
          amount?: number
          booking_id?: string
          client_id?: string
          created_at?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          platform_fee?: number
          status?: Database["public"]["Enums"]["payment_status"]
          stripe_payment_intent_id?: string | null
          updated_at?: string
          worker_id?: string
          worker_payout?: number
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_items: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          image_url: string
          sort_order: number
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url: string
          sort_order?: number
          worker_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url?: string
          sort_order?: number
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_items_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          dark_mode: boolean
          email: string | null
          full_name: string | null
          id: string
          is_active: boolean
          locale: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          dark_mode?: boolean
          email?: string | null
          full_name?: string | null
          id: string
          is_active?: boolean
          locale?: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          dark_mode?: boolean
          email?: string | null
          full_name?: string | null
          id?: string
          is_active?: boolean
          locale?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      raffle_entries: {
        Row: {
          created_at: string
          draw_name: string
          id: string
          reason: string
          referral_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          draw_name?: string
          id?: string
          reason?: string
          referral_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          draw_name?: string
          id?: string
          reason?: string
          referral_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "raffle_entries_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "referrals"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          code: string | null
          created_at: string
          id: string
          referee_id: string
          referrer_id: string
          reward_status: string
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          id?: string
          referee_id: string
          referrer_id: string
          reward_status?: string
        }
        Update: {
          code?: string | null
          created_at?: string
          id?: string
          referee_id?: string
          referrer_id?: string
          reward_status?: string
        }
        Relationships: []
      }
      reports_disputes: {
        Row: {
          booking_id: string | null
          created_at: string
          evidence_urls: string[]
          id: string
          raised_by: string
          reason: string
          resolution_notes: string | null
          status: Database["public"]["Enums"]["dispute_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string
          evidence_urls?: string[]
          id?: string
          raised_by: string
          reason: string
          resolution_notes?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          evidence_urls?: string[]
          id?: string
          raised_by?: string
          reason?: string
          resolution_notes?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_disputes_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          booking_id: string
          client_id: string
          comment: string | null
          created_at: string
          id: string
          rating_cleanliness: number | null
          rating_communication: number | null
          rating_overall: number
          rating_professionalism: number | null
          rating_punctuality: number | null
          worker_id: string
          worker_reply: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          client_id: string
          comment?: string | null
          created_at?: string
          id?: string
          rating_cleanliness?: number | null
          rating_communication?: number | null
          rating_overall: number
          rating_professionalism?: number | null
          rating_punctuality?: number | null
          worker_id: string
          worker_reply?: string | null
        }
        Update: {
          booking_id?: string
          client_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          rating_cleanliness?: number | null
          rating_communication?: number | null
          rating_overall?: number
          rating_professionalism?: number | null
          rating_punctuality?: number | null
          worker_id?: string
          worker_reply?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      service_areas: {
        Row: {
          created_at: string
          id: string
          is_home_base: boolean
          lat: number
          lng: number
          name: string
          radius_km: number
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_home_base?: boolean
          lat: number
          lng: number
          name: string
          radius_km?: number
          worker_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_home_base?: boolean
          lat?: number
          lng?: number
          name?: string
          radius_km?: number
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_areas_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      skills: {
        Row: {
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          is_primary: boolean
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_primary?: boolean
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_primary?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          related_booking_id: string | null
          type: Database["public"]["Enums"]["wallet_tx_type"]
          wallet_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          related_booking_id?: string | null
          type: Database["public"]["Enums"]["wallet_tx_type"]
          wallet_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          related_booking_id?: string | null
          type?: Database["public"]["Enums"]["wallet_tx_type"]
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_related_booking_id_fkey"
            columns: ["related_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallet_transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["user_id"]
          },
        ]
      }
      wallets: {
        Row: {
          balance: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      worker_categories: {
        Row: {
          category_id: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          worker_id: string
        }
        Update: {
          category_id?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_categories_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      worker_contacts: {
        Row: {
          updated_at: string
          whatsapp_number: string | null
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          updated_at?: string
          whatsapp_number?: string | null
          worker_id: string
        }
        Update: {
          updated_at?: string
          whatsapp_number?: string | null
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_contacts_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: true
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      worker_custom_skills: {
        Row: {
          created_at: string
          id: string
          name: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          worker_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_custom_skills_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      worker_documents: {
        Row: {
          created_at: string
          file_url: string
          id: string
          notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["document_status"]
          type: Database["public"]["Enums"]["document_type"]
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_url: string
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["document_status"]
          type: Database["public"]["Enums"]["document_type"]
          worker_id: string
        }
        Update: {
          created_at?: string
          file_url?: string
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["document_status"]
          type?: Database["public"]["Enums"]["document_type"]
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_documents_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      worker_skills: {
        Row: {
          skill_id: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          skill_id: string
          worker_id: string
        }
        Update: {
          skill_id?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "worker_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worker_skills_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      workers: {
        Row: {
          age: number | null
          bio: string | null
          business_email_verified_at: string | null
          company_name: string | null
          created_at: string
          current_lat: number | null
          current_lng: number | null
          daily_rate: number | null
          gender: string | null
          hourly_rate: number | null
          is_available_now: boolean
          is_listed: boolean
          languages: string[]
          nationality: string | null
          profile_completion_pct: number
          provider_type: string | null
          rating_avg: number
          rating_count: number
          requires_approval: boolean
          response_time_minutes_avg: number | null
          service_radius_km: number
          trust_score: number
          updated_at: string
          user_id: string
          verification_status: Database["public"]["Enums"]["verification_status"]
          whatsapp_public: boolean
          years_experience: number
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          bio?: string | null
          business_email_verified_at?: string | null
          company_name?: string | null
          created_at?: string
          current_lat?: number | null
          current_lng?: number | null
          daily_rate?: number | null
          gender?: string | null
          hourly_rate?: number | null
          is_available_now?: boolean
          is_listed?: boolean
          languages?: string[]
          nationality?: string | null
          profile_completion_pct?: number
          provider_type?: string | null
          rating_avg?: number
          rating_count?: number
          requires_approval?: boolean
          response_time_minutes_avg?: number | null
          service_radius_km?: number
          trust_score?: number
          updated_at?: string
          user_id: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          whatsapp_public?: boolean
          years_experience?: number
        }
        Update: {
          age?: number | null
          bio?: string | null
          business_email_verified_at?: string | null
          company_name?: string | null
          created_at?: string
          current_lat?: number | null
          current_lng?: number | null
          daily_rate?: number | null
          gender?: string | null
          hourly_rate?: number | null
          is_available_now?: boolean
          is_listed?: boolean
          languages?: string[]
          nationality?: string | null
          profile_completion_pct?: number
          provider_type?: string | null
          rating_avg?: number
          rating_count?: number
          requires_approval?: boolean
          response_time_minutes_avg?: number | null
          service_radius_km?: number
          trust_score?: number
          updated_at?: string
          user_id?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          whatsapp_public?: boolean
          years_experience?: number
        }
        Relationships: []
      }
    }
    Views: {
      account_directory: {
        Row: {
          account_type: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          internal_role: Database["public"]["Enums"]["app_role"] | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      display_profiles: {
        Row: {
          avatar_url: string | null
          full_name: string | null
          id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          full_name?: string | null
          id?: string | null
        }
        Update: {
          avatar_url?: string | null
          full_name?: string | null
          id?: string | null
        }
        Relationships: []
      }
      provider_busy_times: {
        Row: {
          ends_at: string | null
          starts_at: string | null
          worker_id: string | null
        }
        ComputedFields: never
        Insert: {
          ends_at?: string | null
          starts_at?: string | null
          worker_id?: string | null
        }
        Update: {
          ends_at?: string | null
          starts_at?: string | null
          worker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "calendar_entries_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "workers"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Functions: {
      api_rate_hit: {
        Args: { _key: string; _limit: number; _window_seconds: number }
        Returns: boolean
      }
      can_view_worker: { Args: { _wid: string }; Returns: boolean }
      cancel_guest_request: { Args: { _token: string }; Returns: boolean }
      claim_guest_requests: { Args: { _tokens: string[] }; Returns: number }
      client_trust: {
        Args: { _client_ids: string[] }
        Returns: {
          client_id: string
          completed_count: number
          rating_avg: number
          rating_count: number
        }[]
      }
      create_guest_request: {
        Args: {
          _category: string
          _ends: string
          _location: string
          _message?: string
          _name: string
          _starts: string
          _whatsapp: string
          _worker: string
        }
        Returns: string
      }
      ensure_referral_code: { Args: { _uid: string }; Returns: string }
      get_guest_request: {
        Args: { _token: string }
        Returns: {
          booking_status: string
          claimed: boolean
          ends_at: string
          guest_name: string
          location_text: string
          provider_name: string
          service_label: string
          starts_at: string
          status: string
          worker_id: string
        }[]
      }
      get_public_whatsapp: { Args: { _worker: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _uid: string }; Returns: boolean }
      my_referral_code: { Args: Record<PropertyKey, never>; Returns: string }
      my_referrals: {
        Args: Record<PropertyKey, never>
        Returns: {
          joined_at: string
          referee_name: string
          reward_status: string
        }[]
      }
      request_call: { Args: { _worker: string }; Returns: string }
      search_providers: {
        Args: {
          _category_ids?: string[]
          _lat?: number
          _limit?: number
          _lng?: number
          _offset?: number
          _provider_type?: string
          _q?: string
          _sort?: string
          _verified?: boolean
        }
        Returns: {
          area_name: string
          avatar_url: string
          bio: string
          company_name: string
          distance_km: number
          full_name: string
          hourly_rate: number
          lat: number
          lng: number
          provider_type: string
          radius_km: number
          rating_avg: number
          rating_count: number
          user_id: string
          verification_status: string
        }[]
      }
      select_account_type: {
        Args: { _referral_code?: string; _role: string }
        Returns: string
      }
      workers_within_radius: {
        Args: { _km: number; _lat: number; _lng: number }
        Returns: {
          age: number | null
          bio: string | null
          business_email_verified_at: string | null
          company_name: string | null
          created_at: string
          current_lat: number | null
          current_lng: number | null
          daily_rate: number | null
          gender: string | null
          hourly_rate: number | null
          is_available_now: boolean
          is_listed: boolean
          languages: string[]
          nationality: string | null
          profile_completion_pct: number
          provider_type: string | null
          rating_avg: number
          rating_count: number
          requires_approval: boolean
          response_time_minutes_avg: number | null
          service_radius_km: number
          trust_score: number
          updated_at: string
          user_id: string
          verification_status: Database["public"]["Enums"]["verification_status"]
          whatsapp_public: boolean
          years_experience: number
        }[]
        SetofOptions: {
          from: "*"
          to: "workers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
    }
    Enums: {
      app_role: "client" | "worker" | "admin"
      booking_status:
        | "pending"
        | "accepted"
        | "rejected"
        | "worker_on_the_way"
        | "arrived"
        | "in_progress"
        | "completed"
        | "cancelled"
        | "refunded"
      calendar_entry_kind: "booking" | "external" | "block"
      call_status: "pending" | "accepted" | "declined" | "ended"
      discount_type: "percent" | "fixed"
      dispute_status: "open" | "under_review" | "resolved"
      document_status: "pending" | "approved" | "rejected"
      document_type:
        | "id"
        | "police_clearance"
        | "certificate"
        | "license"
        | "resume"
      message_type:
        | "text"
        | "image"
        | "document"
        | "voice"
        | "location"
        | "booking_card"
      payment_method: "card" | "apple_pay" | "google_pay" | "wallet" | "cash"
      payment_status:
        | "pending"
        | "held_escrow"
        | "released"
        | "refunded"
        | "failed"
      request_status:
        | "pending"
        | "accepted"
        | "declined"
        | "cancelled"
        | "expired"
      verification_status: "unverified" | "pending" | "verified" | "rejected"
      wallet_tx_type: "credit" | "debit" | "withdrawal" | "referral_bonus"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["client", "worker", "admin"],
      booking_status: [
        "pending",
        "accepted",
        "rejected",
        "worker_on_the_way",
        "arrived",
        "in_progress",
        "completed",
        "cancelled",
        "refunded",
      ],
      calendar_entry_kind: ["booking", "external", "block"],
      call_status: ["pending", "accepted", "declined", "ended"],
      discount_type: ["percent", "fixed"],
      dispute_status: ["open", "under_review", "resolved"],
      document_status: ["pending", "approved", "rejected"],
      document_type: [
        "id",
        "police_clearance",
        "certificate",
        "license",
        "resume",
      ],
      message_type: [
        "text",
        "image",
        "document",
        "voice",
        "location",
        "booking_card",
      ],
      payment_method: ["card", "apple_pay", "google_pay", "wallet", "cash"],
      payment_status: [
        "pending",
        "held_escrow",
        "released",
        "refunded",
        "failed",
      ],
      request_status: [
        "pending",
        "accepted",
        "declined",
        "cancelled",
        "expired",
      ],
      verification_status: ["unverified", "pending", "verified", "rejected"],
      wallet_tx_type: ["credit", "debit", "withdrawal", "referral_bonus"],
    },
  },
} as const
