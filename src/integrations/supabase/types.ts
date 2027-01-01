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
      account_bans: {
        Row: {
          banned_by: string
          banned_until: string | null
          created_at: string
          id: string
          is_active: boolean
          is_permanent: boolean
          reason: string
          unban_reason: string | null
          unbanned_at: string | null
          updated_at: string
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          banned_by?: string
          banned_until?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_permanent?: boolean
          reason?: string
          unban_reason?: string | null
          unbanned_at?: string | null
          updated_at?: string
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          banned_by?: string
          banned_until?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_permanent?: boolean
          reason?: string
          unban_reason?: string | null
          unbanned_at?: string | null
          updated_at?: string
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      account_security_events: {
        Row: {
          created_at: string
          device: string | null
          emailed: boolean
          event_type: string
          id: string
          ip_address: string | null
          status: string
          user_balance_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device?: string | null
          emailed?: boolean
          event_type: string
          id?: string
          ip_address?: string | null
          status?: string
          user_balance_id: string
        }
        Update: {
          created_at?: string
          device?: string | null
          emailed?: boolean
          event_type?: string
          id?: string
          ip_address?: string | null
          status?: string
          user_balance_id?: string
        }
        Relationships: []
      }
      account_slot_subscriptions: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          max_accounts: number
          plan: string
          price: number
          trx_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          max_accounts?: number
          plan: string
          price: number
          trx_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          max_accounts?: number
          plan?: string
          price?: number
          trx_id?: string
          visitor_id?: string
        }
        Relationships: []
      }
      admin_action_log: {
        Row: {
          action: string
          actor: string | null
          admin_user_id: string | null
          created_at: string
          id: string
          reason: string | null
          status_after: Json | null
          status_before: Json | null
          user_balance_id: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          admin_user_id?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          status_after?: Json | null
          status_before?: Json | null
          user_balance_id?: string | null
          visitor_id?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          admin_user_id?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          status_after?: Json | null
          status_before?: Json | null
          user_balance_id?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      admin_posts: {
        Row: {
          action_tab: string | null
          category: string
          content: string | null
          created_at: string
          cta_label: string | null
          facebook: string | null
          id: string
          image_position: string
          image_url: string | null
          instagram: string | null
          is_active: boolean
          is_featured: boolean
          like_count: number
          link_url: string | null
          tiktok: string | null
          title: string
          twitter: string | null
          updated_at: string
          whatsapp: string | null
          youtube: string | null
        }
        ComputedFields: never
        Insert: {
          action_tab?: string | null
          category?: string
          content?: string | null
          created_at?: string
          cta_label?: string | null
          facebook?: string | null
          id?: string
          image_position?: string
          image_url?: string | null
          instagram?: string | null
          is_active?: boolean
          is_featured?: boolean
          like_count?: number
          link_url?: string | null
          tiktok?: string | null
          title: string
          twitter?: string | null
          updated_at?: string
          whatsapp?: string | null
          youtube?: string | null
        }
        Update: {
          action_tab?: string | null
          category?: string
          content?: string | null
          created_at?: string
          cta_label?: string | null
          facebook?: string | null
          id?: string
          image_position?: string
          image_url?: string | null
          instagram?: string | null
          is_active?: boolean
          is_featured?: boolean
          like_count?: number
          link_url?: string | null
          tiktok?: string | null
          title?: string
          twitter?: string | null
          updated_at?: string
          whatsapp?: string | null
          youtube?: string | null
        }
        Relationships: []
      }
      admin_presence: {
        Row: {
          id: number
          last_seen_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          last_seen_at?: string | null
          updated_at?: string
        }
        Update: {
          id?: number
          last_seen_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      admin_settings: {
        Row: {
          created_at: string
          id: string
          setting_key: string
          setting_value: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          setting_key: string
          setting_value?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          setting_key?: string
          setting_value?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_message_feedback: {
        Row: {
          conversation_id: string | null
          created_at: string
          feedback: string
          id: string
          message_id: string
          reason: string | null
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id?: string | null
          created_at?: string
          feedback: string
          id?: string
          message_id: string
          reason?: string | null
          updated_at?: string
          visitor_id: string
        }
        Update: {
          conversation_id?: string | null
          created_at?: string
          feedback?: string
          id?: string
          message_id?: string
          reason?: string | null
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      ai_providers: {
        Row: {
          api_key: string | null
          auto_fallback: boolean
          base_url: string
          created_at: string
          id: string
          is_active: boolean
          is_selected: boolean
          label: string
          model: string
          models: string[]
          note: string | null
          provider_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_key?: string | null
          auto_fallback?: boolean
          base_url?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_selected?: boolean
          label: string
          model?: string
          models?: string[]
          note?: string | null
          provider_type?: string
          updated_at?: string
        }
        Update: {
          api_key?: string | null
          auto_fallback?: boolean
          base_url?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_selected?: boolean
          label?: string
          model?: string
          models?: string[]
          note?: string | null
          provider_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      anon_chat_account_devices: {
        Row: {
          account_id: string
          id: string
          last_login_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          id?: string
          last_login_at?: string
          visitor_id: string
        }
        Update: {
          account_id?: string
          id?: string
          last_login_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anon_chat_account_devices_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "anon_chat_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      anon_chat_accounts: {
        Row: {
          bio: string | null
          created_at: string
          email: string
          id: string
          password_hash: string
          primary_visitor_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string
          email: string
          id?: string
          password_hash: string
          primary_visitor_id?: string | null
          updated_at?: string
        }
        Update: {
          bio?: string | null
          created_at?: string
          email?: string
          id?: string
          password_hash?: string
          primary_visitor_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      anon_chat_blocked_matches: {
        Row: {
          blocked_visitor: string
          created_at: string
          id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_visitor: string
          created_at?: string
          id?: string
          visitor_id: string
        }
        Update: {
          blocked_visitor?: string
          created_at?: string
          id?: string
          visitor_id?: string
        }
        Relationships: []
      }
      anon_chat_call_logs: {
        Row: {
          answered_at: string | null
          created_at: string
          direction: string
          duration_seconds: number
          ended_at: string | null
          id: string
          partner_nickname: string | null
          partner_visitor: string
          session_id: string | null
          started_at: string
          status: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          created_at?: string
          direction?: string
          duration_seconds?: number
          ended_at?: string | null
          id?: string
          partner_nickname?: string | null
          partner_visitor: string
          session_id?: string | null
          started_at?: string
          status?: string
          visitor_id: string
        }
        Update: {
          answered_at?: string | null
          created_at?: string
          direction?: string
          duration_seconds?: number
          ended_at?: string | null
          id?: string
          partner_nickname?: string | null
          partner_visitor?: string
          session_id?: string | null
          started_at?: string
          status?: string
          visitor_id?: string
        }
        Relationships: []
      }
      anon_chat_friend_requests: {
        Row: {
          created_at: string
          from_nickname: string
          from_visitor: string
          id: string
          responded_at: string | null
          session_id: string | null
          status: string
          to_nickname: string | null
          to_visitor: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_nickname: string
          from_visitor: string
          id?: string
          responded_at?: string | null
          session_id?: string | null
          status?: string
          to_nickname?: string | null
          to_visitor: string
        }
        Update: {
          created_at?: string
          from_nickname?: string
          from_visitor?: string
          id?: string
          responded_at?: string | null
          session_id?: string | null
          status?: string
          to_nickname?: string | null
          to_visitor?: string
        }
        Relationships: [
          {
            foreignKeyName: "anon_chat_friend_requests_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "anon_chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      anon_chat_friends: {
        Row: {
          created_at: string
          friend_nickname: string
          friend_visitor: string
          id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          friend_nickname: string
          friend_visitor: string
          id?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          friend_nickname?: string
          friend_visitor?: string
          id?: string
          visitor_id?: string
        }
        Relationships: []
      }
      anon_chat_match_history: {
        Row: {
          created_at: string
          id: string
          last_session_at: string
          partner_nickname: string | null
          partner_visitor: string
          session_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_session_at?: string
          partner_nickname?: string | null
          partner_visitor: string
          session_id?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_session_at?: string
          partner_nickname?: string | null
          partner_visitor?: string
          session_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      anon_chat_messages: {
        Row: {
          audio_duration: number | null
          caption: string | null
          content: string | null
          created_at: string
          deleted_at: string | null
          deleted_for: string[]
          delivered_at: string | null
          id: string
          image_url: string | null
          is_deleted: boolean
          is_read: boolean
          media_name: string | null
          media_size: number | null
          media_type: string | null
          media_url: string | null
          read_at: string | null
          reply_to_id: string | null
          sender_visitor_id: string
          session_id: string
          view_once: boolean
          viewed_at: string | null
        }
        ComputedFields: never
        Insert: {
          audio_duration?: number | null
          caption?: string | null
          content?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_for?: string[]
          delivered_at?: string | null
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          is_read?: boolean
          media_name?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          read_at?: string | null
          reply_to_id?: string | null
          sender_visitor_id: string
          session_id: string
          view_once?: boolean
          viewed_at?: string | null
        }
        Update: {
          audio_duration?: number | null
          caption?: string | null
          content?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_for?: string[]
          delivered_at?: string | null
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          is_read?: boolean
          media_name?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          read_at?: string | null
          reply_to_id?: string | null
          sender_visitor_id?: string
          session_id?: string
          view_once?: boolean
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "anon_chat_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "anon_chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      anon_chat_profiles: {
        Row: {
          avatar_preset: string
          avatar_url: string | null
          bio: string | null
          last_seen_at: string
          nickname: string | null
          show_last_seen: boolean
          updated_at: string
          visitor_id: string
          who_can_call: string
        }
        ComputedFields: never
        Insert: {
          avatar_preset?: string
          avatar_url?: string | null
          bio?: string | null
          last_seen_at?: string
          nickname?: string | null
          show_last_seen?: boolean
          updated_at?: string
          visitor_id: string
          who_can_call?: string
        }
        Update: {
          avatar_preset?: string
          avatar_url?: string | null
          bio?: string | null
          last_seen_at?: string
          nickname?: string | null
          show_last_seen?: boolean
          updated_at?: string
          visitor_id?: string
          who_can_call?: string
        }
        Relationships: []
      }
      anon_chat_queue: {
        Row: {
          created_at: string
          id: string
          interest: string | null
          my_gender: string | null
          nickname: string | null
          pref_gender: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          interest?: string | null
          my_gender?: string | null
          nickname?: string | null
          pref_gender?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          interest?: string | null
          my_gender?: string | null
          nickname?: string | null
          pref_gender?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      anon_chat_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anon_chat_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "anon_chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      anon_chat_sessions: {
        Row: {
          created_at: string
          ended_at: string | null
          ended_by: string | null
          gender_a: string | null
          gender_b: string | null
          id: string
          interest: string | null
          nickname_a: string | null
          nickname_b: string | null
          status: string
          visitor_a: string
          visitor_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          ended_by?: string | null
          gender_a?: string | null
          gender_b?: string | null
          id?: string
          interest?: string | null
          nickname_a?: string | null
          nickname_b?: string | null
          status?: string
          visitor_a: string
          visitor_b: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          ended_by?: string | null
          gender_a?: string | null
          gender_b?: string | null
          id?: string
          interest?: string | null
          nickname_a?: string | null
          nickname_b?: string | null
          status?: string
          visitor_a?: string
          visitor_b?: string
        }
        Relationships: []
      }
      anon_chat_typing: {
        Row: {
          is_typing: boolean
          sender_visitor_id: string
          session_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          is_typing?: boolean
          sender_visitor_id: string
          session_id: string
          updated_at?: string
        }
        Update: {
          is_typing?: boolean
          sender_visitor_id?: string
          session_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      anon_premium_subscriptions: {
        Row: {
          created_at: string
          expires_at: string
          gems: number
          id: string
          is_active: boolean
          method: string
          plan_code: string
          plan_name: string
          price: number
          started_at: string
          trx_id: string | null
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          gems?: number
          id?: string
          is_active?: boolean
          method: string
          plan_code: string
          plan_name: string
          price?: number
          started_at?: string
          trx_id?: string | null
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          gems?: number
          id?: string
          is_active?: boolean
          method?: string
          plan_code?: string
          plan_name?: string
          price?: number
          started_at?: string
          trx_id?: string | null
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      anon_premium_voucher_redemptions: {
        Row: {
          code: string
          created_at: string
          days: number
          id: string
          visitor_id: string
          voucher_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          days?: number
          id?: string
          visitor_id: string
          voucher_id: string
        }
        Update: {
          code?: string
          created_at?: string
          days?: number
          id?: string
          visitor_id?: string
          voucher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anon_premium_voucher_redemptions_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "anon_premium_vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      anon_premium_vouchers: {
        Row: {
          code: string
          created_at: string
          days: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number
          note: string | null
          updated_at: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          days?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          note?: string | null
          updated_at?: string
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          days?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          note?: string | null
          updated_at?: string
          used_count?: number
        }
        Relationships: []
      }
      api_keys: {
        Row: {
          api_key: string
          created_at: string
          id: string
          is_active: boolean
          key_name: string
          last_used_at: string | null
          permissions: string
        }
        ComputedFields: never
        Insert: {
          api_key: string
          created_at?: string
          id?: string
          is_active?: boolean
          key_name?: string
          last_used_at?: string | null
          permissions?: string
        }
        Update: {
          api_key?: string
          created_at?: string
          id?: string
          is_active?: boolean
          key_name?: string
          last_used_at?: string | null
          permissions?: string
        }
        Relationships: []
      }
      apk_premium_category_settings: {
        Row: {
          category: string
          hidden: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          hidden?: boolean
          updated_at?: string
        }
        Update: {
          category?: string
          hidden?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      apk_premium_feature_settings: {
        Row: {
          enabled: boolean
          feature_id: string
          hidden: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          feature_id: string
          hidden?: boolean
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          feature_id?: string
          hidden?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      apk_premium_key_audit: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          detail: NonNullable<Json>
          id: number
          key_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: number
          key_id?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: number
          key_id?: string | null
        }
        Relationships: []
      }
      apk_premium_keys: {
        Row: {
          created_at: string
          created_by: string | null
          enabled: boolean
          exhausted_until: string | null
          id: string
          key_enc: string
          key_last4: string
          label: string
          last_error_at: string | null
          last_used_at: string | null
          priority: number
          provider_id: string
          quota_checked_at: string | null
          quota_limit: number | null
          quota_limit_source: string | null
          quota_remaining: number | null
          quota_remaining_source: string | null
          status: string
          status_message: string | null
          total_used: number
          updated_at: string
          used_day: string | null
          used_today: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          exhausted_until?: string | null
          id?: string
          key_enc: string
          key_last4: string
          label: string
          last_error_at?: string | null
          last_used_at?: string | null
          priority?: number
          provider_id?: string
          quota_checked_at?: string | null
          quota_limit?: number | null
          quota_limit_source?: string | null
          quota_remaining?: number | null
          quota_remaining_source?: string | null
          status?: string
          status_message?: string | null
          total_used?: number
          updated_at?: string
          used_day?: string | null
          used_today?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          exhausted_until?: string | null
          id?: string
          key_enc?: string
          key_last4?: string
          label?: string
          last_error_at?: string | null
          last_used_at?: string | null
          priority?: number
          provider_id?: string
          quota_checked_at?: string | null
          quota_limit?: number | null
          quota_limit_source?: string | null
          quota_remaining?: number | null
          quota_remaining_source?: string | null
          status?: string
          status_message?: string | null
          total_used?: number
          updated_at?: string
          used_day?: string | null
          used_today?: number
        }
        Relationships: []
      }
      apk_premium_provider: {
        Row: {
          api_key_enc: string | null
          base_url: string
          enabled: boolean
          id: string
          key_last4: string | null
          last_check_at: string | null
          last_check_message: string | null
          last_check_ok: boolean | null
          name: string
          rotation_mode: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          api_key_enc?: string | null
          base_url: string
          enabled?: boolean
          id: string
          key_last4?: string | null
          last_check_at?: string | null
          last_check_message?: string | null
          last_check_ok?: boolean | null
          name: string
          rotation_mode?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          api_key_enc?: string | null
          base_url?: string
          enabled?: boolean
          id?: string
          key_last4?: string | null
          last_check_at?: string | null
          last_check_message?: string | null
          last_check_ok?: boolean | null
          name?: string
          rotation_mode?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      apk_premium_usage: {
        Row: {
          attempts: number | null
          client_hash: string
          created_at: string
          error: string | null
          feature_id: string
          http_status: number | null
          id: number
          key_id: string | null
          latency_ms: number | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number | null
          client_hash: string
          created_at?: string
          error?: string | null
          feature_id: string
          http_status?: number | null
          id?: never
          key_id?: string | null
          latency_ms?: number | null
          status: string
        }
        Update: {
          attempts?: number | null
          client_hash?: string
          created_at?: string
          error?: string | null
          feature_id?: string
          http_status?: number | null
          id?: never
          key_id?: string | null
          latency_ms?: number | null
          status?: string
        }
        Relationships: []
      }
      apk_youtube_history: {
        Row: {
          at: string
          dedupe_key: string
          duration: string | null
          error: string | null
          id: string
          media_kind: string | null
          media_url: string | null
          quality: string | null
          status: string | null
          thumbnail: string | null
          title: string
          type: string
          url: string | null
          wallet_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          dedupe_key: string
          duration?: string | null
          error?: string | null
          id?: string
          media_kind?: string | null
          media_url?: string | null
          quality?: string | null
          status?: string | null
          thumbnail?: string | null
          title: string
          type: string
          url?: string | null
          wallet_id: string
        }
        Update: {
          at?: string
          dedupe_key?: string
          duration?: string | null
          error?: string | null
          id?: string
          media_kind?: string | null
          media_url?: string | null
          quality?: string | null
          status?: string | null
          thumbnail?: string | null
          title?: string
          type?: string
          url?: string | null
          wallet_id?: string
        }
        Relationships: []
      }
      artists: {
        Row: {
          bio: string | null
          created_at: string
          genre: string | null
          id: string
          name: string
          photo_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string
          genre?: string | null
          id?: string
          name: string
          photo_url?: string | null
          updated_at?: string
        }
        Update: {
          bio?: string | null
          created_at?: string
          genre?: string | null
          id?: string
          name?: string
          photo_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      auto_flash_sale_purchases: {
        Row: {
          cost_paid: number | null
          created_at: string
          id: string
          payment_method: string | null
          reward_type: string | null
          reward_value: number | null
          sale_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_paid?: number | null
          created_at?: string
          id?: string
          payment_method?: string | null
          reward_type?: string | null
          reward_value?: number | null
          sale_id: string
          visitor_id: string
        }
        Update: {
          cost_paid?: number | null
          created_at?: string
          id?: string
          payment_method?: string | null
          reward_type?: string | null
          reward_value?: number | null
          sale_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "auto_flash_sale_purchases_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "auto_flash_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_flash_sales: {
        Row: {
          content_type: string
          cost_coins: number | null
          cost_gems: number | null
          created_at: string
          description: string | null
          discount_percent: number
          ends_at: string
          flash_price: number | null
          icon: string | null
          id: string
          is_active: boolean
          original_price: number | null
          reward_type: string | null
          reward_value: number | null
          sale_date: string
          session_slot: string
          sold_count: number
          starts_at: string
          target_id: string | null
          target_kind: string | null
          title: string
          total_stock: number
        }
        ComputedFields: never
        Insert: {
          content_type: string
          cost_coins?: number | null
          cost_gems?: number | null
          created_at?: string
          description?: string | null
          discount_percent?: number
          ends_at: string
          flash_price?: number | null
          icon?: string | null
          id?: string
          is_active?: boolean
          original_price?: number | null
          reward_type?: string | null
          reward_value?: number | null
          sale_date: string
          session_slot: string
          sold_count?: number
          starts_at: string
          target_id?: string | null
          target_kind?: string | null
          title: string
          total_stock?: number
        }
        Update: {
          content_type?: string
          cost_coins?: number | null
          cost_gems?: number | null
          created_at?: string
          description?: string | null
          discount_percent?: number
          ends_at?: string
          flash_price?: number | null
          icon?: string | null
          id?: string
          is_active?: boolean
          original_price?: number | null
          reward_type?: string | null
          reward_value?: number | null
          sale_date?: string
          session_slot?: string
          sold_count?: number
          starts_at?: string
          target_id?: string | null
          target_kind?: string | null
          title?: string
          total_stock?: number
        }
        Relationships: []
      }
      balance_login_history: {
        Row: {
          browser: string | null
          browser_name: string | null
          browser_version: string | null
          device_brand: string | null
          device_info: string | null
          device_model: string | null
          device_visitor_id: string | null
          id: string
          ip_address: string | null
          ip_source: string | null
          is_new_device: boolean | null
          location: string | null
          logged_in_at: string
          login_method: string | null
          network_type: string | null
          os_name: string | null
          os_version: string | null
          status: string
          user_agent: string | null
          user_balance_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          browser?: string | null
          browser_name?: string | null
          browser_version?: string | null
          device_brand?: string | null
          device_info?: string | null
          device_model?: string | null
          device_visitor_id?: string | null
          id?: string
          ip_address?: string | null
          ip_source?: string | null
          is_new_device?: boolean | null
          location?: string | null
          logged_in_at?: string
          login_method?: string | null
          network_type?: string | null
          os_name?: string | null
          os_version?: string | null
          status?: string
          user_agent?: string | null
          user_balance_id: string
          visitor_id: string
        }
        Update: {
          browser?: string | null
          browser_name?: string | null
          browser_version?: string | null
          device_brand?: string | null
          device_info?: string | null
          device_model?: string | null
          device_visitor_id?: string | null
          id?: string
          ip_address?: string | null
          ip_source?: string | null
          is_new_device?: boolean | null
          location?: string | null
          logged_in_at?: string
          login_method?: string | null
          network_type?: string | null
          os_name?: string | null
          os_version?: string | null
          status?: string
          user_agent?: string | null
          user_balance_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "balance_login_history_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: false
            referencedRelation: "user_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "balance_login_history_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: false
            referencedRelation: "user_balances_public"
            referencedColumns: ["id"]
          },
        ]
      }
      balance_name_changes: {
        Row: {
          changed_at: string
          id: string
          new_username: string
          old_username: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: string
          new_username: string
          old_username?: string | null
          visitor_id: string
        }
        Update: {
          changed_at?: string
          id?: string
          new_username?: string
          old_username?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      balance_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          product_id: string | null
          purchase_ref: string | null
          token_id: string | null
          trx_id: string | null
          type: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          product_id?: string | null
          purchase_ref?: string | null
          token_id?: string | null
          trx_id?: string | null
          type?: string
          visitor_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          product_id?: string | null
          purchase_ref?: string | null
          token_id?: string | null
          trx_id?: string | null
          type?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "balance_transactions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "balance_transactions_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      balance_wa_reset_codes: {
        Row: {
          attempts: number
          code: string
          created_at: string
          expires_at: string
          id: string
          is_used: boolean
          max_attempts: number
          purpose: string
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code: string
          created_at?: string
          expires_at: string
          id?: string
          is_used?: boolean
          max_attempts?: number
          purpose: string
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          attempts?: number
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          is_used?: boolean
          max_attempts?: number
          purpose?: string
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "balance_wa_reset_codes_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: false
            referencedRelation: "user_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "balance_wa_reset_codes_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: false
            referencedRelation: "user_balances_public"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_ai_adapter_jobs: {
        Row: {
          bot_id: string
          cost: number | null
          error: string | null
          finished_at: string | null
          id: string
          input_tokens: number | null
          latency_ms: number | null
          model: string | null
          output_tokens: number | null
          provider: string
          result_version: number | null
          source_version: number
          started_at: string
          status: string
          total_tokens: number | null
          user_balance_id: string | null
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          cost?: number | null
          error?: string | null
          finished_at?: string | null
          id?: string
          input_tokens?: number | null
          latency_ms?: number | null
          model?: string | null
          output_tokens?: number | null
          provider?: string
          result_version?: number | null
          source_version: number
          started_at?: string
          status?: string
          total_tokens?: number | null
          user_balance_id?: string | null
        }
        Update: {
          bot_id?: string
          cost?: number | null
          error?: string | null
          finished_at?: string | null
          id?: string
          input_tokens?: number | null
          latency_ms?: number | null
          model?: string | null
          output_tokens?: number | null
          provider?: string
          result_version?: number | null
          source_version?: number
          started_at?: string
          status?: string
          total_tokens?: number | null
          user_balance_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bot_ai_adapter_jobs_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bot_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_audit_logs: {
        Row: {
          action: string
          actor: string
          admin_id: string | null
          bot_id: string | null
          created_at: string
          detail: Json | null
          id: number
          new_expiry: string | null
          old_expiry: string | null
          reason: string | null
          rental_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string
          admin_id?: string | null
          bot_id?: string | null
          created_at?: string
          detail?: Json | null
          id?: number
          new_expiry?: string | null
          old_expiry?: string | null
          reason?: string | null
          rental_id?: string | null
        }
        Update: {
          action?: string
          actor?: string
          admin_id?: string | null
          bot_id?: string | null
          created_at?: string
          detail?: Json | null
          id?: number
          new_expiry?: string | null
          old_expiry?: string | null
          reason?: string | null
          rental_id?: string | null
        }
        Relationships: []
      }
      bot_instances: {
        Row: {
          bot_token: string | null
          created_at: string
          current_version: number | null
          deleted_at: string | null
          id: string
          last_activity_at: string | null
          last_error: string | null
          name: string
          owner_telegram_id: string | null
          premium_emoji_ok: boolean
          rental_id: string
          runtime: string
          started_at: string | null
          status: string
          telegram_username: string | null
          total_commands: number | null
          total_messages: number | null
          total_users: number | null
          updated_at: string
          user_balance_id: string
          webhook_set: boolean
        }
        ComputedFields: never
        Insert: {
          bot_token?: string | null
          created_at?: string
          current_version?: number | null
          deleted_at?: string | null
          id?: string
          last_activity_at?: string | null
          last_error?: string | null
          name: string
          owner_telegram_id?: string | null
          premium_emoji_ok?: boolean
          rental_id: string
          runtime?: string
          started_at?: string | null
          status?: string
          telegram_username?: string | null
          total_commands?: number | null
          total_messages?: number | null
          total_users?: number | null
          updated_at?: string
          user_balance_id: string
          webhook_set?: boolean
        }
        Update: {
          bot_token?: string | null
          created_at?: string
          current_version?: number | null
          deleted_at?: string | null
          id?: string
          last_activity_at?: string | null
          last_error?: string | null
          name?: string
          owner_telegram_id?: string | null
          premium_emoji_ok?: boolean
          rental_id?: string
          runtime?: string
          started_at?: string | null
          status?: string
          telegram_username?: string | null
          total_commands?: number | null
          total_messages?: number | null
          total_users?: number | null
          updated_at?: string
          user_balance_id?: string
          webhook_set?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "bot_instances_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "bot_rentals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_instances_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: false
            referencedRelation: "user_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_instances_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: false
            referencedRelation: "user_balances_public"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_notifications: {
        Row: {
          bot_id: string | null
          channel: string
          created_at: string
          detail: string | null
          event_key: string
          id: number
          kind: string
          rental_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          bot_id?: string | null
          channel: string
          created_at?: string
          detail?: string | null
          event_key: string
          id?: number
          kind: string
          rental_id: string
          status?: string
        }
        Update: {
          bot_id?: string | null
          channel?: string
          created_at?: string
          detail?: string | null
          event_key?: string
          id?: number
          kind?: string
          rental_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_notifications_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bot_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_notifications_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "bot_rentals"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_rental_plans: {
        Row: {
          active: boolean
          code: string
          created_at: string
          duration_label: string
          duration_seconds: number
          id: string
          name: string
          popular: boolean
          price: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          duration_label: string
          duration_seconds: number
          id?: string
          name: string
          popular?: boolean
          price: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          duration_label?: string
          duration_seconds?: number
          id?: string
          name?: string
          popular?: boolean
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      bot_rental_settings: {
        Row: {
          id: number
          slot_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          slot_price?: number
          updated_at?: string
        }
        Update: {
          id?: number
          slot_price?: number
          updated_at?: string
        }
        Relationships: []
      }
      bot_rentals: {
        Row: {
          created_at: string
          expires_at: string
          expiry_period: number
          id: string
          last_transaction_id: string | null
          plan_id: string | null
          slots: number
          started_at: string
          status: string
          updated_at: string
          user_balance_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          expiry_period?: number
          id?: string
          last_transaction_id?: string | null
          plan_id?: string | null
          slots?: number
          started_at?: string
          status?: string
          updated_at?: string
          user_balance_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          expiry_period?: number
          id?: string
          last_transaction_id?: string | null
          plan_id?: string | null
          slots?: number
          started_at?: string
          status?: string
          updated_at?: string
          user_balance_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_rentals_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "bot_rental_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_rentals_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: true
            referencedRelation: "user_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_rentals_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: true
            referencedRelation: "user_balances_public"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_runtime_logs: {
        Row: {
          bot_id: string
          created_at: string
          id: number
          level: string
          message: string
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          created_at?: string
          id?: number
          level?: string
          message: string
        }
        Update: {
          bot_id?: string
          created_at?: string
          id?: number
          level?: string
          message?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_runtime_logs_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bot_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_transactions: {
        Row: {
          admin_id: string | null
          amount: number
          balance_after: number | null
          balance_before: number | null
          base_amount: number
          bot_id: string | null
          created_at: string
          discount: number
          duration_label: string | null
          duration_seconds: number | null
          id: string
          idempotency_key: string
          kind: string
          new_expires_at: string | null
          note: string | null
          payment_source: string | null
          plan_id: string | null
          previous_expires_at: string | null
          rental_id: string | null
          slots_added: number
          status: string
          transaction_id: string
          user_balance_id: string
          visitor_id: string
          voucher_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          amount?: number
          balance_after?: number | null
          balance_before?: number | null
          base_amount?: number
          bot_id?: string | null
          created_at?: string
          discount?: number
          duration_label?: string | null
          duration_seconds?: number | null
          id?: string
          idempotency_key: string
          kind: string
          new_expires_at?: string | null
          note?: string | null
          payment_source?: string | null
          plan_id?: string | null
          previous_expires_at?: string | null
          rental_id?: string | null
          slots_added?: number
          status?: string
          transaction_id: string
          user_balance_id: string
          visitor_id: string
          voucher_id?: string | null
        }
        Update: {
          admin_id?: string | null
          amount?: number
          balance_after?: number | null
          balance_before?: number | null
          base_amount?: number
          bot_id?: string | null
          created_at?: string
          discount?: number
          duration_label?: string | null
          duration_seconds?: number | null
          id?: string
          idempotency_key?: string
          kind?: string
          new_expires_at?: string | null
          note?: string | null
          payment_source?: string | null
          plan_id?: string | null
          previous_expires_at?: string | null
          rental_id?: string | null
          slots_added?: number
          status?: string
          transaction_id?: string
          user_balance_id?: string
          visitor_id?: string
          voucher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bot_transactions_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bot_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_transactions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "bot_rental_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_transactions_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "bot_rentals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_transactions_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: false
            referencedRelation: "user_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_transactions_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: false
            referencedRelation: "user_balances_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_transactions_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "bot_vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_updates_seen: {
        Row: {
          bot_id: string
          created_at: string
          update_id: number
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          created_at?: string
          update_id: number
        }
        Update: {
          bot_id?: string
          created_at?: string
          update_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "bot_updates_seen_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bot_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_users: {
        Row: {
          bot_id: string
          first_seen: string
          last_seen: string
          tg_user_id: number
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          first_seen?: string
          last_seen?: string
          tg_user_id: number
        }
        Update: {
          bot_id?: string
          first_seen?: string
          last_seen?: string
          tg_user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "bot_users_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bot_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_versions: {
        Row: {
          bot_id: string
          compat_report: Json | null
          compatible: boolean
          config: Json | null
          deleted_at: string | null
          deployment_status: string
          file_name: string
          file_size: number
          id: string
          status: string
          storage_path: string
          uploaded_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          compat_report?: Json | null
          compatible?: boolean
          config?: Json | null
          deleted_at?: string | null
          deployment_status?: string
          file_name: string
          file_size: number
          id?: string
          status?: string
          storage_path: string
          uploaded_at?: string
          version: number
        }
        Update: {
          bot_id?: string
          compat_report?: Json | null
          compatible?: boolean
          config?: Json | null
          deleted_at?: string | null
          deployment_status?: string
          file_name?: string
          file_size?: number
          id?: string
          status?: string
          storage_path?: string
          uploaded_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "bot_versions_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bot_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_voucher_redemptions: {
        Row: {
          created_at: string
          discount: number
          id: string
          transaction_id: string
          user_balance_id: string
          voucher_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount: number
          id?: string
          transaction_id: string
          user_balance_id: string
          voucher_id: string
        }
        Update: {
          created_at?: string
          discount?: number
          id?: string
          transaction_id?: string
          user_balance_id?: string
          voucher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_voucher_redemptions_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "bot_transactions"
            referencedColumns: ["transaction_id"]
          },
          {
            foreignKeyName: "bot_voucher_redemptions_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: false
            referencedRelation: "user_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_voucher_redemptions_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: false
            referencedRelation: "user_balances_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_voucher_redemptions_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "bot_vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_vouchers: {
        Row: {
          active: boolean
          applies_to: string
          code: string
          created_at: string
          created_by: string | null
          discount_type: string
          discount_value: number
          ends_at: string | null
          id: string
          max_uses: number | null
          min_purchase: number
          starts_at: string | null
          updated_at: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          applies_to?: string
          code: string
          created_at?: string
          created_by?: string | null
          discount_type: string
          discount_value: number
          ends_at?: string | null
          id?: string
          max_uses?: number | null
          min_purchase?: number
          starts_at?: string | null
          updated_at?: string
          used_count?: number
        }
        Update: {
          active?: boolean
          applies_to?: string
          code?: string
          created_at?: string
          created_by?: string | null
          discount_type?: string
          discount_value?: number
          ends_at?: string | null
          id?: string
          max_uses?: number | null
          min_purchase?: number
          starts_at?: string | null
          updated_at?: string
          used_count?: number
        }
        Relationships: []
      }
      bundle_packages: {
        Row: {
          created_at: string
          credits: number
          id: string
          is_active: boolean
          name: string
          price: number
          sort_order: number
          storage_mb: number
          streak_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits?: number
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          storage_mb?: number
          streak_days?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          credits?: number
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          storage_mb?: number
          streak_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      chat_violations: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          kind: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          kind: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          kind?: string
          visitor_id?: string
        }
        Relationships: []
      }
      comment_restrictions: {
        Row: {
          created_at: string
          id: string
          last_reason: string | null
          restricted_until: string | null
          updated_at: string
          violation_count: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_reason?: string | null
          restricted_until?: string | null
          updated_at?: string
          violation_count?: number
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_reason?: string | null
          restricted_until?: string | null
          updated_at?: string
          violation_count?: number
          visitor_id?: string
        }
        Relationships: []
      }
      confess_crush_picks: {
        Row: {
          created_at: string
          id: string
          matched_at: string | null
          picker_visitor_id: string
          target_visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          matched_at?: string | null
          picker_visitor_id: string
          target_visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          matched_at?: string | null
          picker_visitor_id?: string
          target_visitor_id?: string
        }
        Relationships: []
      }
      confess_free_sends: {
        Row: {
          expires_at: string | null
          granted_at: string
          id: string
          milestone: number
          used_at: string | null
          used_trx_id: string | null
          user_balance_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string | null
          granted_at?: string
          id?: string
          milestone: number
          used_at?: string | null
          used_trx_id?: string | null
          user_balance_id: string
        }
        Update: {
          expires_at?: string | null
          granted_at?: string
          id?: string
          milestone?: number
          used_at?: string | null
          used_trx_id?: string | null
          user_balance_id?: string
        }
        Relationships: []
      }
      confess_free_trial: {
        Row: {
          created_at: string
          device_fingerprint: string | null
          id: string
          ip_address: string | null
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_fingerprint?: string | null
          id?: string
          ip_address?: string | null
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          device_fingerprint?: string | null
          id?: string
          ip_address?: string | null
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      confess_mission_claims: {
        Row: {
          created_at: string
          gems: number
          id: string
          mission_key: string
          period_key: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gems: number
          id?: string
          mission_key: string
          period_key: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          gems?: number
          id?: string
          mission_key?: string
          period_key?: string
          visitor_id?: string
        }
        Relationships: []
      }
      confess_number_subscriptions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          max_numbers: number
          price: number
          trx_id: string | null
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          max_numbers?: number
          price?: number
          trx_id?: string | null
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          max_numbers?: number
          price?: number
          trx_id?: string | null
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      confess_poll_votes: {
        Row: {
          created_at: string
          id: string
          option_index: number
          poll_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          option_index: number
          poll_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          option_index?: number
          poll_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "confess_poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "confess_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      confess_polls: {
        Row: {
          created_at: string
          id: string
          is_hidden: boolean
          options: NonNullable<Json>
          wall_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_hidden?: boolean
          options?: NonNullable<Json>
          wall_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_hidden?: boolean
          options?: NonNullable<Json>
          wall_id?: string
        }
        Relationships: []
      }
      confess_public_wall: {
        Row: {
          confession_id: string | null
          created_at: string
          id: string
          is_hidden: boolean
          masked_phone: string
          message: string
          mood_tag: string | null
          reaction_counts: NonNullable<Json>
          report_count: number
          sender_name: string | null
          total_reactions: number
          view_count: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          confession_id?: string | null
          created_at?: string
          id?: string
          is_hidden?: boolean
          masked_phone: string
          message: string
          mood_tag?: string | null
          reaction_counts?: NonNullable<Json>
          report_count?: number
          sender_name?: string | null
          total_reactions?: number
          view_count?: number
          visitor_id: string
        }
        Update: {
          confession_id?: string | null
          created_at?: string
          id?: string
          is_hidden?: boolean
          masked_phone?: string
          message?: string
          mood_tag?: string | null
          reaction_counts?: NonNullable<Json>
          report_count?: number
          sender_name?: string | null
          total_reactions?: number
          view_count?: number
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "confess_public_wall_confession_id_fkey"
            columns: ["confession_id"]
            isOneToOne: false
            referencedRelation: "confessions"
            referencedColumns: ["id"]
          },
        ]
      }
      confess_reply_reactions: {
        Row: {
          created_at: string
          id: string
          reply_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reply_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reply_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "confess_reply_reactions_reply_id_fkey"
            columns: ["reply_id"]
            isOneToOne: false
            referencedRelation: "confess_wall_replies"
            referencedColumns: ["id"]
          },
        ]
      }
      confess_reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          reporter_visitor_id: string
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason?: string
          reporter_visitor_id: string
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          reporter_visitor_id?: string
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      confess_reveal_requests: {
        Row: {
          amount: number
          created_at: string
          id: string
          requester_phone: string
          requester_user_balance_id: string | null
          requester_visitor_id: string | null
          responded_at: string | null
          revealed_name: string | null
          revealed_visitor_id: string | null
          sender_user_balance_id: string | null
          sender_visitor_id: string
          status: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          requester_phone: string
          requester_user_balance_id?: string | null
          requester_visitor_id?: string | null
          responded_at?: string | null
          revealed_name?: string | null
          revealed_visitor_id?: string | null
          sender_user_balance_id?: string | null
          sender_visitor_id: string
          status?: string
          thread_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          requester_phone?: string
          requester_user_balance_id?: string | null
          requester_visitor_id?: string | null
          responded_at?: string | null
          revealed_name?: string | null
          revealed_visitor_id?: string | null
          sender_user_balance_id?: string | null
          sender_visitor_id?: string
          status?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "confess_reveal_requests_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "confess_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      confess_reward_claims: {
        Row: {
          created_at: string
          gems: number
          id: string
          milestone: number
          visitor_id: string
          wall_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gems: number
          id?: string
          milestone: number
          visitor_id: string
          wall_id: string
        }
        Update: {
          created_at?: string
          gems?: number
          id?: string
          milestone?: number
          visitor_id?: string
          wall_id?: string
        }
        Relationships: []
      }
      confess_roulette_daily: {
        Row: {
          id: string
          post_date: string
          posts_count: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          post_date: string
          posts_count?: number
          visitor_id: string
        }
        Update: {
          id?: string
          post_date?: string
          posts_count?: number
          visitor_id?: string
        }
        Relationships: []
      }
      confess_roulette_posts: {
        Row: {
          created_at: string
          id: string
          is_hidden: boolean
          like_count: number
          message: string
          mood_tag: string | null
          pass_count: number
          sender_name: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_hidden?: boolean
          like_count?: number
          message: string
          mood_tag?: string | null
          pass_count?: number
          sender_name?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_hidden?: boolean
          like_count?: number
          message?: string
          mood_tag?: string | null
          pass_count?: number
          sender_name?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      confess_roulette_seen: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reaction: string | null
          viewer_visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reaction?: string | null
          viewer_visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reaction?: string | null
          viewer_visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "confess_roulette_seen_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "confess_roulette_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      confess_scheduled: {
        Row: {
          created_at: string
          error_message: string | null
          executed_at: string | null
          id: string
          media_mime: string | null
          media_name: string | null
          media_size: number | null
          media_type: string | null
          media_url: string | null
          message: string
          mood_tag: string | null
          price_charged: number
          result_confession_id: string | null
          scheduled_at: string
          sender_name: string | null
          share_to_wall: boolean
          status: string
          target_phones: string[]
          trx_id: string | null
          user_balance_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          executed_at?: string | null
          id?: string
          media_mime?: string | null
          media_name?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          message: string
          mood_tag?: string | null
          price_charged?: number
          result_confession_id?: string | null
          scheduled_at: string
          sender_name?: string | null
          share_to_wall?: boolean
          status?: string
          target_phones: string[]
          trx_id?: string | null
          user_balance_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          executed_at?: string | null
          id?: string
          media_mime?: string | null
          media_name?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          message?: string
          mood_tag?: string | null
          price_charged?: number
          result_confession_id?: string | null
          scheduled_at?: string
          sender_name?: string | null
          share_to_wall?: boolean
          status?: string
          target_phones?: string[]
          trx_id?: string | null
          user_balance_id?: string
          visitor_id?: string
        }
        Relationships: []
      }
      confess_special_reactions: {
        Row: {
          created_at: string
          gems: number
          id: string
          kind: string
          visitor_id: string
          wall_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gems: number
          id?: string
          kind?: string
          visitor_id: string
          wall_id: string
        }
        Update: {
          created_at?: string
          gems?: number
          id?: string
          kind?: string
          visitor_id?: string
          wall_id?: string
        }
        Relationships: []
      }
      confess_thread_messages: {
        Row: {
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          direction: string
          edited_at: string | null
          error: string | null
          id: string
          is_free: boolean
          is_voice: boolean
          media_mime: string | null
          media_name: string | null
          media_size: number | null
          media_type: string | null
          media_url: string | null
          mood_tag: string | null
          reaction: string | null
          reaction_by: string | null
          reaction_updated_at: string | null
          reaction_wa_sent_at: string | null
          read_at: string | null
          sent_at: string | null
          status: string
          target_id: string | null
          text: string
          thread_id: string
          trx_id: string | null
          wa_display_name: string | null
          wa_edit_sent_at: string | null
          wa_message_id: string | null
          wa_profile_pic_url: string | null
          wa_reaction: string | null
          wa_revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          direction: string
          edited_at?: string | null
          error?: string | null
          id?: string
          is_free?: boolean
          is_voice?: boolean
          media_mime?: string | null
          media_name?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          mood_tag?: string | null
          reaction?: string | null
          reaction_by?: string | null
          reaction_updated_at?: string | null
          reaction_wa_sent_at?: string | null
          read_at?: string | null
          sent_at?: string | null
          status?: string
          target_id?: string | null
          text?: string
          thread_id: string
          trx_id?: string | null
          wa_display_name?: string | null
          wa_edit_sent_at?: string | null
          wa_message_id?: string | null
          wa_profile_pic_url?: string | null
          wa_reaction?: string | null
          wa_revoked_at?: string | null
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          direction?: string
          edited_at?: string | null
          error?: string | null
          id?: string
          is_free?: boolean
          is_voice?: boolean
          media_mime?: string | null
          media_name?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          mood_tag?: string | null
          reaction?: string | null
          reaction_by?: string | null
          reaction_updated_at?: string | null
          reaction_wa_sent_at?: string | null
          read_at?: string | null
          sent_at?: string | null
          status?: string
          target_id?: string | null
          text?: string
          thread_id?: string
          trx_id?: string | null
          wa_display_name?: string | null
          wa_edit_sent_at?: string | null
          wa_message_id?: string | null
          wa_profile_pic_url?: string | null
          wa_reaction?: string | null
          wa_revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "confess_thread_messages_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "confession_targets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "confess_thread_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "confess_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      confess_threads: {
        Row: {
          chat_stopped: boolean
          created_at: string
          free_until: string
          id: string
          last_message_at: string
          last_message_preview: string | null
          last_paid_at: string
          recipient_name: string | null
          sender_name: string | null
          target_avatar_updated_at: string | null
          target_avatar_url: string | null
          target_phone: string
          unread_count: number
          updated_at: string
          user_balance_id: string | null
          visitor_id: string
          wa_display_name: string | null
          wa_last_seen_at: string | null
          wa_presence: string | null
          wa_profile_pic_url: string | null
        }
        ComputedFields: never
        Insert: {
          chat_stopped?: boolean
          created_at?: string
          free_until?: string
          id?: string
          last_message_at?: string
          last_message_preview?: string | null
          last_paid_at?: string
          recipient_name?: string | null
          sender_name?: string | null
          target_avatar_updated_at?: string | null
          target_avatar_url?: string | null
          target_phone: string
          unread_count?: number
          updated_at?: string
          user_balance_id?: string | null
          visitor_id: string
          wa_display_name?: string | null
          wa_last_seen_at?: string | null
          wa_presence?: string | null
          wa_profile_pic_url?: string | null
        }
        Update: {
          chat_stopped?: boolean
          created_at?: string
          free_until?: string
          id?: string
          last_message_at?: string
          last_message_preview?: string | null
          last_paid_at?: string
          recipient_name?: string | null
          sender_name?: string | null
          target_avatar_updated_at?: string | null
          target_avatar_url?: string | null
          target_phone?: string
          unread_count?: number
          updated_at?: string
          user_balance_id?: string | null
          visitor_id?: string
          wa_display_name?: string | null
          wa_last_seen_at?: string | null
          wa_presence?: string | null
          wa_profile_pic_url?: string | null
        }
        Relationships: []
      }
      confess_voucher_redemptions: {
        Row: {
          discount_percent: number
          final_price: number
          id: string
          original_price: number
          redeemed_at: string
          user_balance_id: string | null
          visitor_id: string
          voucher_code: string
          voucher_id: string
        }
        ComputedFields: never
        Insert: {
          discount_percent: number
          final_price: number
          id?: string
          original_price: number
          redeemed_at?: string
          user_balance_id?: string | null
          visitor_id: string
          voucher_code: string
          voucher_id: string
        }
        Update: {
          discount_percent?: number
          final_price?: number
          id?: string
          original_price?: number
          redeemed_at?: string
          user_balance_id?: string | null
          visitor_id?: string
          voucher_code?: string
          voucher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "confess_voucher_redemptions_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "confess_vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      confess_vouchers: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          discount_percent: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number
          note: string | null
          updated_at: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          discount_percent: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          note?: string | null
          updated_at?: string
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          discount_percent?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          note?: string | null
          updated_at?: string
          used_count?: number
        }
        Relationships: []
      }
      confess_wall_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          visitor_id: string
          wall_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          visitor_id: string
          wall_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          visitor_id?: string
          wall_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "confess_wall_reactions_wall_id_fkey"
            columns: ["wall_id"]
            isOneToOne: false
            referencedRelation: "confess_public_wall"
            referencedColumns: ["id"]
          },
        ]
      }
      confess_wall_replies: {
        Row: {
          anon_no: number
          created_at: string
          id: string
          is_hidden: boolean
          message: string
          reaction_count: number
          report_count: number
          visitor_id: string
          wall_id: string
        }
        ComputedFields: never
        Insert: {
          anon_no: number
          created_at?: string
          id?: string
          is_hidden?: boolean
          message: string
          reaction_count?: number
          report_count?: number
          visitor_id: string
          wall_id: string
        }
        Update: {
          anon_no?: number
          created_at?: string
          id?: string
          is_hidden?: boolean
          message?: string
          reaction_count?: number
          report_count?: number
          visitor_id?: string
          wall_id?: string
        }
        Relationships: []
      }
      confess_wall_views: {
        Row: {
          created_at: string
          viewer_hash: string
          wall_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          viewer_hash: string
          wall_id: string
        }
        Update: {
          created_at?: string
          viewer_hash?: string
          wall_id?: string
        }
        Relationships: []
      }
      confession_replies: {
        Row: {
          confession_id: string
          created_at: string
          from_phone: string
          id: string
          reply_text: string
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          confession_id: string
          created_at?: string
          from_phone: string
          id?: string
          reply_text: string
          target_id?: string | null
        }
        Update: {
          confession_id?: string
          created_at?: string
          from_phone?: string
          id?: string
          reply_text?: string
          target_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "confession_replies_confession_id_fkey"
            columns: ["confession_id"]
            isOneToOne: false
            referencedRelation: "confessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "confession_replies_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "confession_targets"
            referencedColumns: ["id"]
          },
        ]
      }
      confession_targets: {
        Row: {
          confession_id: string
          created_at: string
          error: string | null
          id: string
          phone: string
          recipient_name: string | null
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          confession_id: string
          created_at?: string
          error?: string | null
          id?: string
          phone: string
          recipient_name?: string | null
          sent_at?: string | null
          status?: string
        }
        Update: {
          confession_id?: string
          created_at?: string
          error?: string | null
          id?: string
          phone?: string
          recipient_name?: string | null
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "confession_targets_confession_id_fkey"
            columns: ["confession_id"]
            isOneToOne: false
            referencedRelation: "confessions"
            referencedColumns: ["id"]
          },
        ]
      }
      confessions: {
        Row: {
          created_at: string
          free_count: number
          free_send_used: boolean
          id: string
          media_mime: string | null
          media_name: string | null
          media_size: number | null
          media_type: string | null
          media_url: string | null
          message: string
          num_targets: number
          paid_count: number
          price_normal: number
          sender_name: string | null
          sender_visitor_id: string
          status: string
          total_price: number
          trial_discount: number
          trx_id: string
          user_balance_id: string | null
          voucher_code: string | null
          voucher_discount: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          free_count?: number
          free_send_used?: boolean
          id?: string
          media_mime?: string | null
          media_name?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          message: string
          num_targets: number
          paid_count?: number
          price_normal?: number
          sender_name?: string | null
          sender_visitor_id: string
          status?: string
          total_price: number
          trial_discount?: number
          trx_id: string
          user_balance_id?: string | null
          voucher_code?: string | null
          voucher_discount?: number
        }
        Update: {
          created_at?: string
          free_count?: number
          free_send_used?: boolean
          id?: string
          media_mime?: string | null
          media_name?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          message?: string
          num_targets?: number
          paid_count?: number
          price_normal?: number
          sender_name?: string | null
          sender_visitor_id?: string
          status?: string
          total_price?: number
          trial_discount?: number
          trx_id?: string
          user_balance_id?: string | null
          voucher_code?: string | null
          voucher_discount?: number
        }
        Relationships: []
      }
      credit_packages: {
        Row: {
          created_at: string
          credits: number
          id: string
          is_active: boolean
          is_unlimited: boolean
          label: string
          price: number
          sort_order: number
          unlimited_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits?: number
          id?: string
          is_active?: boolean
          is_unlimited?: boolean
          label?: string
          price?: number
          sort_order?: number
          unlimited_days?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          credits?: number
          id?: string
          is_active?: boolean
          is_unlimited?: boolean
          label?: string
          price?: number
          sort_order?: number
          unlimited_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      daily_challenge_progress: {
        Row: {
          challenge_date: string
          challenge_id: string
          claimed_at: string | null
          created_at: string
          current_value: number
          id: string
          is_completed: boolean
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_date?: string
          challenge_id: string
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          is_completed?: boolean
          updated_at?: string
          visitor_id: string
        }
        Update: {
          challenge_date?: string
          challenge_id?: string
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          is_completed?: boolean
          updated_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_challenge_progress_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "daily_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_challenges: {
        Row: {
          challenge_type: string
          created_at: string
          description: string
          difficulty: string
          icon: string
          id: string
          is_active: boolean
          reward_coins: number
          reward_gems: number
          reward_saldo_in: number
          sort_order: number
          target_value: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          challenge_type: string
          created_at?: string
          description?: string
          difficulty?: string
          icon?: string
          id?: string
          is_active?: boolean
          reward_coins?: number
          reward_gems?: number
          reward_saldo_in?: number
          sort_order?: number
          target_value?: number
          title: string
          updated_at?: string
        }
        Update: {
          challenge_type?: string
          created_at?: string
          description?: string
          difficulty?: string
          icon?: string
          id?: string
          is_active?: boolean
          reward_coins?: number
          reward_gems?: number
          reward_saldo_in?: number
          sort_order?: number
          target_value?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_free_spin_claims: {
        Row: {
          created_at: string
          id: string
          reward_label: string | null
          reward_type: string | null
          reward_value: number | null
          segment_id: string | null
          spin_date: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reward_label?: string | null
          reward_type?: string | null
          reward_value?: number | null
          segment_id?: string | null
          spin_date: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reward_label?: string | null
          reward_type?: string | null
          reward_value?: number | null
          segment_id?: string | null
          spin_date?: string
          visitor_id?: string
        }
        Relationships: []
      }
      daily_free_spin_segments: {
        Row: {
          color: string | null
          created_at: string
          icon: string | null
          id: string
          is_active: boolean
          label: string
          reward_type: string
          reward_value: number
          sort_order: number
          weight: number
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_active?: boolean
          label: string
          reward_type: string
          reward_value?: number
          sort_order?: number
          weight?: number
        }
        Update: {
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_active?: boolean
          label?: string
          reward_type?: string
          reward_value?: number
          sort_order?: number
          weight?: number
        }
        Relationships: []
      }
      daily_gift_box_claims: {
        Row: {
          claimed_at: string
          day_number: number
          id: string
          reward_label: string
          reward_type: string
          reward_value: number
          streak_day: number
          visitor_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          day_number: number
          id?: string
          reward_label?: string
          reward_type: string
          reward_value?: number
          streak_day?: number
          visitor_id: string
          week_start: string
        }
        Update: {
          claimed_at?: string
          day_number?: number
          id?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          streak_day?: number
          visitor_id?: string
          week_start?: string
        }
        Relationships: []
      }
      daily_gift_box_rewards: {
        Row: {
          created_at: string
          day_number: number
          icon: string
          id: string
          is_premium: boolean
          reward_label: string
          reward_type: string
          reward_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_number: number
          icon?: string
          id?: string
          is_premium?: boolean
          reward_label?: string
          reward_type: string
          reward_value?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_number?: number
          icon?: string
          id?: string
          is_premium?: boolean
          reward_label?: string
          reward_type?: string
          reward_value?: number
          updated_at?: string
        }
        Relationships: []
      }
      daily_streaks: {
        Row: {
          achievements: string[]
          created_at: string
          current_multiplier: number
          current_streak: number
          free_scratch_date: string | null
          freeze_count: number
          freeze_used_at: string | null
          id: string
          last_claim_date: string
          longest_streak: number
          scratch_stats: NonNullable<Json>
          streak_coins: number
          total_bonus_points: number
          total_claims: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          achievements?: string[]
          created_at?: string
          current_multiplier?: number
          current_streak?: number
          free_scratch_date?: string | null
          freeze_count?: number
          freeze_used_at?: string | null
          id?: string
          last_claim_date?: string
          longest_streak?: number
          scratch_stats?: NonNullable<Json>
          streak_coins?: number
          total_bonus_points?: number
          total_claims?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          achievements?: string[]
          created_at?: string
          current_multiplier?: number
          current_streak?: number
          free_scratch_date?: string | null
          freeze_count?: number
          freeze_used_at?: string | null
          id?: string
          last_claim_date?: string
          longest_streak?: number
          scratch_stats?: NonNullable<Json>
          streak_coins?: number
          total_bonus_points?: number
          total_claims?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      deposits: {
        Row: {
          amount: number
          cancel_reason: string | null
          created_at: string
          id: string
          payment_method: string
          proof_path: string | null
          proof_uploaded_at: string | null
          status: string
          trx_id: string
          updated_at: string
          username: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          cancel_reason?: string | null
          created_at?: string
          id?: string
          payment_method?: string
          proof_path?: string | null
          proof_uploaded_at?: string | null
          status?: string
          trx_id?: string
          updated_at?: string
          username?: string
          visitor_id: string
        }
        Update: {
          amount?: number
          cancel_reason?: string | null
          created_at?: string
          id?: string
          payment_method?: string
          proof_path?: string | null
          proof_uploaded_at?: string | null
          status?: string
          trx_id?: string
          updated_at?: string
          username?: string
          visitor_id?: string
        }
        Relationships: []
      }
      diamond_royale_history: {
        Row: {
          cost_gems: number
          created_at: string
          id: string
          is_pity_break: boolean
          rarity: string
          reward_kind: string
          reward_label: string
          reward_value: number
          spin_type: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_gems?: number
          created_at?: string
          id?: string
          is_pity_break?: boolean
          rarity?: string
          reward_kind: string
          reward_label: string
          reward_value?: number
          spin_type?: string
          visitor_id: string
        }
        Update: {
          cost_gems?: number
          created_at?: string
          id?: string
          is_pity_break?: boolean
          rarity?: string
          reward_kind?: string
          reward_label?: string
          reward_value?: number
          spin_type?: string
          visitor_id?: string
        }
        Relationships: []
      }
      diamond_royale_state: {
        Row: {
          created_at: string
          id: string
          pity_counter: number
          rare_pity_counter: number
          total_legendary: number
          total_spins: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          pity_counter?: number
          rare_pity_counter?: number
          total_legendary?: number
          total_spins?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          pity_counter?: number
          rare_pity_counter?: number
          total_legendary?: number
          total_spins?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      discount_events: {
        Row: {
          enabled: boolean
          ends_at: string
          id: string
          max_cut: number | null
          max_tx_per_account: number | null
          percent: number
          starts_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          ends_at: string
          id: string
          max_cut?: number | null
          max_tx_per_account?: number | null
          percent: number
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          ends_at?: string
          id?: string
          max_cut?: number | null
          max_tx_per_account?: number | null
          percent?: number
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      discount_limit_upgrades: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          tier: string
          updated_at: string
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          tier: string
          updated_at?: string
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          tier?: string
          updated_at?: string
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      discount_spin_state: {
        Row: {
          bought_since_spin: boolean
          claimed_milestones: number[]
          claims: NonNullable<Json>
          created_at: string
          current_discount: number
          id: string
          purchased_items: string[]
          refresh_count: number
          side_seed: number
          spin_date: string
          spins_used: number
          total_bought: number
          total_saved: number
          updated_at: string
          visitor_id: string
          won_discounts: number[]
        }
        ComputedFields: never
        Insert: {
          bought_since_spin?: boolean
          claimed_milestones?: number[]
          claims?: NonNullable<Json>
          created_at?: string
          current_discount?: number
          id?: string
          purchased_items?: string[]
          refresh_count?: number
          side_seed?: number
          spin_date?: string
          spins_used?: number
          total_bought?: number
          total_saved?: number
          updated_at?: string
          visitor_id: string
          won_discounts?: number[]
        }
        Update: {
          bought_since_spin?: boolean
          claimed_milestones?: number[]
          claims?: NonNullable<Json>
          created_at?: string
          current_discount?: number
          id?: string
          purchased_items?: string[]
          refresh_count?: number
          side_seed?: number
          spin_date?: string
          spins_used?: number
          total_bought?: number
          total_saved?: number
          updated_at?: string
          visitor_id?: string
          won_discounts?: number[]
        }
        Relationships: []
      }
      discount_vouchers: {
        Row: {
          activated_at: string | null
          active_expires_at: string | null
          code: string
          created_at: string
          discount_amount: number
          duration_hours: number | null
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number
          min_purchase: number
          source: string | null
          used_count: number
          user_balance_id: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          active_expires_at?: string | null
          code: string
          created_at?: string
          discount_amount?: number
          duration_hours?: number | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          min_purchase?: number
          source?: string | null
          used_count?: number
          user_balance_id?: string | null
          visitor_id?: string | null
        }
        Update: {
          activated_at?: string | null
          active_expires_at?: string | null
          code?: string
          created_at?: string
          discount_amount?: number
          duration_hours?: number | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          min_purchase?: number
          source?: string | null
          used_count?: number
          user_balance_id?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      discount_wheel_limit_upgrade: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          is_permanent: boolean
          updated_at: string
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          is_permanent?: boolean
          updated_at?: string
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          is_permanent?: boolean
          updated_at?: string
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      email_change_requests: {
        Row: {
          auth_user_id: string | null
          cancelled_at: string | null
          completed_at: string | null
          created_at: string
          device: string | null
          device_trusted: boolean
          effective_at: string | null
          id: string
          ip_address: string | null
          new_email: string
          old_email: string | null
          status: string
          updated_at: string
          user_balance_id: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          cancelled_at?: string | null
          completed_at?: string | null
          created_at?: string
          device?: string | null
          device_trusted?: boolean
          effective_at?: string | null
          id?: string
          ip_address?: string | null
          new_email: string
          old_email?: string | null
          status?: string
          updated_at?: string
          user_balance_id: string
        }
        Update: {
          auth_user_id?: string | null
          cancelled_at?: string | null
          completed_at?: string | null
          created_at?: string
          device?: string | null
          device_trusted?: boolean
          effective_at?: string | null
          id?: string
          ip_address?: string | null
          new_email?: string
          old_email?: string | null
          status?: string
          updated_at?: string
          user_balance_id?: string
        }
        Relationships: []
      }
      email_delivery_log: {
        Row: {
          checked_at: string | null
          created_at: string
          gmail_message_id: string | null
          gmail_thread_id: string | null
          id: string
          kind: string
          reason: string | null
          recipient: string
          status: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          created_at?: string
          gmail_message_id?: string | null
          gmail_thread_id?: string | null
          id?: string
          kind: string
          reason?: string | null
          recipient: string
          status: string
        }
        Update: {
          checked_at?: string | null
          created_at?: string
          gmail_message_id?: string | null
          gmail_thread_id?: string | null
          id?: string
          kind?: string
          reason?: string | null
          recipient?: string
          status?: string
        }
        Relationships: []
      }
      email_notification_prefs: {
        Row: {
          prefs: NonNullable<Json>
          updated_at: string
          user_balance_id: string
        }
        ComputedFields: never
        Insert: {
          prefs?: NonNullable<Json>
          updated_at?: string
          user_balance_id: string
        }
        Update: {
          prefs?: NonNullable<Json>
          updated_at?: string
          user_balance_id?: string
        }
        Relationships: []
      }
      email_otp_codes: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          purpose: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          purpose?: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          purpose?: string
        }
        Relationships: []
      }
      email_reset_links: {
        Row: {
          auth_user_id: string
          created_at: string
          email: string
          expires_at: string
          id: string
          token_hash: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          auth_user_id: string
          created_at?: string
          email: string
          expires_at: string
          id?: string
          token_hash: string
          used_at?: string | null
        }
        Update: {
          auth_user_id?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          token_hash?: string
          used_at?: string | null
        }
        Relationships: []
      }
      event_shop_achievement_items: {
        Row: {
          created_at: string
          description: string
          icon: string
          id: string
          is_active: boolean
          name: string
          price_coins: number
          reward_label: string
          reward_type: string
          reward_value: number
          sort_order: number
          unlock_requirement: string
          unlock_threshold: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          price_coins?: number
          reward_label?: string
          reward_type: string
          reward_value?: number
          sort_order?: number
          unlock_requirement?: string
          unlock_threshold?: number
        }
        Update: {
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          price_coins?: number
          reward_label?: string
          reward_type?: string
          reward_value?: number
          sort_order?: number
          unlock_requirement?: string
          unlock_threshold?: number
        }
        Relationships: []
      }
      event_shop_achievement_purchases: {
        Row: {
          cost_paid: number
          created_at: string
          id: string
          item_id: string
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_paid: number
          created_at?: string
          id?: string
          item_id: string
          reward_type: string
          reward_value?: number
          visitor_id: string
        }
        Update: {
          cost_paid?: number
          created_at?: string
          id?: string
          item_id?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_shop_achievement_purchases_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "event_shop_achievement_items"
            referencedColumns: ["id"]
          },
        ]
      }
      event_shop_activity_feed: {
        Row: {
          action_type: string
          created_at: string
          display_name: string
          id: string
          item_icon: string
          item_name: string
          rarity: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          display_name?: string
          id?: string
          item_icon?: string
          item_name?: string
          rarity?: string
          visitor_id: string
        }
        Update: {
          action_type?: string
          created_at?: string
          display_name?: string
          id?: string
          item_icon?: string
          item_name?: string
          rarity?: string
          visitor_id?: string
        }
        Relationships: []
      }
      event_shop_bundle_purchases: {
        Row: {
          bundle_id: string
          contents_snapshot: NonNullable<Json>
          cost_paid: number
          created_at: string
          id: string
          payment_method: string
          visitor_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          bundle_id: string
          contents_snapshot?: NonNullable<Json>
          cost_paid: number
          created_at?: string
          id?: string
          payment_method?: string
          visitor_id: string
          week_start: string
        }
        Update: {
          bundle_id?: string
          contents_snapshot?: NonNullable<Json>
          cost_paid?: number
          created_at?: string
          id?: string
          payment_method?: string
          visitor_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_shop_bundle_purchases_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "event_shop_bundles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_shop_bundles: {
        Row: {
          contents: NonNullable<Json>
          cost_gems: number
          created_at: string
          description: string
          icon: string
          id: string
          is_active: boolean
          name: string
          original_price: number
          price_coins: number
          sort_order: number
          updated_at: string
          weekly_limit: number
        }
        ComputedFields: never
        Insert: {
          contents?: NonNullable<Json>
          cost_gems?: number
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          original_price?: number
          price_coins?: number
          sort_order?: number
          updated_at?: string
          weekly_limit?: number
        }
        Update: {
          contents?: NonNullable<Json>
          cost_gems?: number
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          original_price?: number
          price_coins?: number
          sort_order?: number
          updated_at?: string
          weekly_limit?: number
        }
        Relationships: []
      }
      event_shop_daily_active: {
        Row: {
          created_at: string
          discount_pct: number
          id: string
          item_id: string
          rotation_date: string
          slot_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_pct?: number
          id?: string
          item_id: string
          rotation_date: string
          slot_order?: number
        }
        Update: {
          created_at?: string
          discount_pct?: number
          id?: string
          item_id?: string
          rotation_date?: string
          slot_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "event_shop_daily_active_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "event_shop_daily_rotation"
            referencedColumns: ["id"]
          },
        ]
      }
      event_shop_daily_purchases: {
        Row: {
          cost_paid: number
          created_at: string
          id: string
          item_id: string
          payment_method: string
          purchase_date: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_paid: number
          created_at?: string
          id?: string
          item_id: string
          payment_method?: string
          purchase_date: string
          visitor_id: string
        }
        Update: {
          cost_paid?: number
          created_at?: string
          id?: string
          item_id?: string
          payment_method?: string
          purchase_date?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_shop_daily_purchases_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "event_shop_daily_rotation"
            referencedColumns: ["id"]
          },
        ]
      }
      event_shop_daily_rotation: {
        Row: {
          base_price_coins: number
          cost_gems: number
          created_at: string
          icon: string
          id: string
          is_active: boolean
          name: string
          rarity_weight: number
          reward_label: string
          reward_type: string
          reward_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_price_coins?: number
          cost_gems?: number
          created_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          rarity_weight?: number
          reward_label?: string
          reward_type: string
          reward_value?: number
          updated_at?: string
        }
        Update: {
          base_price_coins?: number
          cost_gems?: number
          created_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          rarity_weight?: number
          reward_label?: string
          reward_type?: string
          reward_value?: number
          updated_at?: string
        }
        Relationships: []
      }
      event_shop_flash_deals: {
        Row: {
          created_at: string
          description: string
          ends_at: string
          flash_price: number
          icon: string
          id: string
          is_active: boolean
          name: string
          original_price: number
          reward_label: string
          reward_type: string
          reward_value: number
          sold_count: number
          sort_order: number
          starts_at: string
          total_stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          ends_at?: string
          flash_price?: number
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          original_price?: number
          reward_label?: string
          reward_type: string
          reward_value?: number
          sold_count?: number
          sort_order?: number
          starts_at?: string
          total_stock?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          ends_at?: string
          flash_price?: number
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          original_price?: number
          reward_label?: string
          reward_type?: string
          reward_value?: number
          sold_count?: number
          sort_order?: number
          starts_at?: string
          total_stock?: number
          updated_at?: string
        }
        Relationships: []
      }
      event_shop_flash_purchases: {
        Row: {
          cost_paid: number
          created_at: string
          deal_id: string
          id: string
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_paid: number
          created_at?: string
          deal_id: string
          id?: string
          reward_type: string
          reward_value?: number
          visitor_id: string
        }
        Update: {
          cost_paid?: number
          created_at?: string
          deal_id?: string
          id?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_shop_flash_purchases_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "event_shop_flash_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      event_shop_gacha_history: {
        Row: {
          cost_paid: number
          created_at: string
          id: string
          item_id: string
          rarity: string
          reward_label: string
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_paid: number
          created_at?: string
          id?: string
          item_id: string
          rarity: string
          reward_label: string
          reward_type: string
          reward_value?: number
          visitor_id: string
        }
        Update: {
          cost_paid?: number
          created_at?: string
          id?: string
          item_id?: string
          rarity?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_shop_gacha_history_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "event_shop_gacha_items"
            referencedColumns: ["id"]
          },
        ]
      }
      event_shop_gacha_items: {
        Row: {
          created_at: string
          icon: string
          id: string
          is_active: boolean
          name: string
          rarity: string
          reward_label: string
          reward_type: string
          reward_value: number
          weight: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          rarity?: string
          reward_label?: string
          reward_type: string
          reward_value?: number
          weight?: number
        }
        Update: {
          created_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          rarity?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          weight?: number
        }
        Relationships: []
      }
      event_shop_login_calendar: {
        Row: {
          claimed_at: string
          cycle_start: string
          day_number: number
          id: string
          reward_label: string
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          cycle_start: string
          day_number: number
          id?: string
          reward_label: string
          reward_type: string
          reward_value?: number
          visitor_id: string
        }
        Update: {
          claimed_at?: string
          cycle_start?: string
          day_number?: number
          id?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
        }
        Relationships: []
      }
      event_shop_mystery_boxes: {
        Row: {
          cost_gems: number
          created_at: string
          description: string
          icon: string
          id: string
          is_active: boolean
          name: string
          price_coins: number
          rarity_pool: NonNullable<Json>
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_gems?: number
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          price_coins?: number
          rarity_pool?: NonNullable<Json>
          sort_order?: number
          updated_at?: string
        }
        Update: {
          cost_gems?: number
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          price_coins?: number
          rarity_pool?: NonNullable<Json>
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      event_shop_mystery_openings: {
        Row: {
          box_id: string
          cost_paid: number
          created_at: string
          id: string
          payment_method: string
          rarity: string
          reward_label: string
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          box_id: string
          cost_paid: number
          created_at?: string
          id?: string
          payment_method?: string
          rarity: string
          reward_label?: string
          reward_type: string
          reward_value?: number
          visitor_id: string
        }
        Update: {
          box_id?: string
          cost_paid?: number
          created_at?: string
          id?: string
          payment_method?: string
          rarity?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_shop_mystery_openings_box_id_fkey"
            columns: ["box_id"]
            isOneToOne: false
            referencedRelation: "event_shop_mystery_boxes"
            referencedColumns: ["id"]
          },
        ]
      }
      event_shop_top_spenders: {
        Row: {
          id: string
          purchase_count: number
          total_spent: number
          updated_at: string
          visitor_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          purchase_count?: number
          total_spent?: number
          updated_at?: string
          visitor_id: string
          week_start: string
        }
        Update: {
          id?: string
          purchase_count?: number
          total_spent?: number
          updated_at?: string
          visitor_id?: string
          week_start?: string
        }
        Relationships: []
      }
      event_shop_vip_pass: {
        Row: {
          activated_at: string
          created_at: string
          expires_at: string
          free_box_last_claim: string | null
          id: string
          total_purchases: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string
          created_at?: string
          expires_at?: string
          free_box_last_claim?: string | null
          id?: string
          total_purchases?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          activated_at?: string
          created_at?: string
          expires_at?: string
          free_box_last_claim?: string | null
          id?: string
          total_purchases?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      event_shop_wishlist: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_kind: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_kind: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_kind?: string
          visitor_id?: string
        }
        Relationships: []
      }
      faded_wheel_state: {
        Row: {
          claimed_indexes: number[]
          created_at: string
          current_round: number
          grid_prizes: NonNullable<Json>
          id: string
          pending_claims: NonNullable<Json>
          spins_in_round: number
          total_spins_lifetime: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_indexes?: number[]
          created_at?: string
          current_round?: number
          grid_prizes?: NonNullable<Json>
          id?: string
          pending_claims?: NonNullable<Json>
          spins_in_round?: number
          total_spins_lifetime?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          claimed_indexes?: number[]
          created_at?: string
          current_round?: number
          grid_prizes?: NonNullable<Json>
          id?: string
          pending_claims?: NonNullable<Json>
          spins_in_round?: number
          total_spins_lifetime?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      fire_pass_badge_log: {
        Row: {
          amount: number
          created_at: string
          id: string
          note: string | null
          season_id: string
          source: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          note?: string | null
          season_id: string
          source: string
          visitor_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          note?: string | null
          season_id?: string
          source?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fire_pass_badge_log_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "fire_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      fire_pass_gem_spend: {
        Row: {
          badges_awarded: number
          created_at: string
          gems_spent: number
          id: string
          mission_id: string | null
          mission_level: number
          mission_title: string | null
          season_id: string
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          badges_awarded?: number
          created_at?: string
          gems_spent?: number
          id?: string
          mission_id?: string | null
          mission_level?: number
          mission_title?: string | null
          season_id: string
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          badges_awarded?: number
          created_at?: string
          gems_spent?: number
          id?: string
          mission_id?: string | null
          mission_level?: number
          mission_title?: string | null
          season_id?: string
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      fire_pass_mission_progress: {
        Row: {
          claimed_at: string | null
          created_at: string
          current_value: number
          id: string
          is_claimed: boolean
          is_completed: boolean
          mission_id: string
          period_key: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          is_claimed?: boolean
          is_completed?: boolean
          mission_id: string
          period_key: string
          visitor_id: string
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          is_claimed?: boolean
          is_completed?: boolean
          mission_id?: string
          period_key?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fire_pass_mission_progress_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "fire_pass_missions"
            referencedColumns: ["id"]
          },
        ]
      }
      fire_pass_missions: {
        Row: {
          badge_reward: number
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          mission_type: string
          requirement_type: string
          season_id: string | null
          sort_order: number
          target_value: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge_reward?: number
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          mission_type?: string
          requirement_type: string
          season_id?: string | null
          sort_order?: number
          target_value?: number
          title: string
          updated_at?: string
        }
        Update: {
          badge_reward?: number
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          mission_type?: string
          requirement_type?: string
          season_id?: string | null
          sort_order?: number
          target_value?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fire_pass_missions_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "fire_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      fire_pass_progress: {
        Row: {
          badges: number
          claimed_free_tiers: number[]
          claimed_premium_tiers: number[]
          created_at: string
          id: string
          is_premium: boolean
          premium_activated_at: string | null
          pro_missions_until: string | null
          season_id: string
          updated_at: string
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          badges?: number
          claimed_free_tiers?: number[]
          claimed_premium_tiers?: number[]
          created_at?: string
          id?: string
          is_premium?: boolean
          premium_activated_at?: string | null
          pro_missions_until?: string | null
          season_id: string
          updated_at?: string
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          badges?: number
          claimed_free_tiers?: number[]
          claimed_premium_tiers?: number[]
          created_at?: string
          id?: string
          is_premium?: boolean
          premium_activated_at?: string | null
          pro_missions_until?: string | null
          season_id?: string
          updated_at?: string
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fire_pass_progress_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "fire_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      fire_pass_seasons: {
        Row: {
          created_at: string
          description: string | null
          ends_at: string
          free_premium_enabled: boolean
          id: string
          is_active: boolean
          name: string
          price_gems: number
          price_saldo_in: number
          pro_price_gems: number
          pro_price_saldo_in: number
          season_number: number
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          ends_at: string
          free_premium_enabled?: boolean
          id?: string
          is_active?: boolean
          name: string
          price_gems?: number
          price_saldo_in?: number
          pro_price_gems?: number
          pro_price_saldo_in?: number
          season_number: number
          starts_at?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          ends_at?: string
          free_premium_enabled?: boolean
          id?: string
          is_active?: boolean
          name?: string
          price_gems?: number
          price_saldo_in?: number
          pro_price_gems?: number
          pro_price_saldo_in?: number
          season_number?: number
          starts_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      fire_pass_tiers: {
        Row: {
          badge_required: number
          created_at: string
          free_reward_duration_hours: number | null
          free_reward_label: string | null
          free_reward_min_purchase: number
          free_reward_type: string | null
          free_reward_value: number | null
          id: string
          premium_reward_duration_hours: number | null
          premium_reward_label: string | null
          premium_reward_min_purchase: number
          premium_reward_type: string | null
          premium_reward_value: number | null
          season_id: string
          tier_level: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge_required: number
          created_at?: string
          free_reward_duration_hours?: number | null
          free_reward_label?: string | null
          free_reward_min_purchase?: number
          free_reward_type?: string | null
          free_reward_value?: number | null
          id?: string
          premium_reward_duration_hours?: number | null
          premium_reward_label?: string | null
          premium_reward_min_purchase?: number
          premium_reward_type?: string | null
          premium_reward_value?: number | null
          season_id: string
          tier_level: number
          updated_at?: string
        }
        Update: {
          badge_required?: number
          created_at?: string
          free_reward_duration_hours?: number | null
          free_reward_label?: string | null
          free_reward_min_purchase?: number
          free_reward_type?: string | null
          free_reward_value?: number | null
          id?: string
          premium_reward_duration_hours?: number | null
          premium_reward_label?: string | null
          premium_reward_min_purchase?: number
          premium_reward_type?: string | null
          premium_reward_value?: number | null
          season_id?: string
          tier_level?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fire_pass_tiers_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "fire_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      flash_deal_redemptions: {
        Row: {
          cost_paid: number
          created_at: string
          deal_id: string
          id: string
          payment_method: string
          redemption_date: string
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_paid: number
          created_at?: string
          deal_id: string
          id?: string
          payment_method?: string
          redemption_date?: string
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        Update: {
          cost_paid?: number
          created_at?: string
          deal_id?: string
          id?: string
          payment_method?: string
          redemption_date?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "flash_deal_redemptions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "streak_flash_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      flash_sales: {
        Row: {
          banner_url: string | null
          created_at: string
          description: string | null
          discount_amount: number
          discount_percent: number
          ends_at: string
          id: string
          is_active: boolean
          notify_sent: boolean
          product_id: string | null
          starts_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          banner_url?: string | null
          created_at?: string
          description?: string | null
          discount_amount?: number
          discount_percent?: number
          ends_at: string
          id?: string
          is_active?: boolean
          notify_sent?: boolean
          product_id?: string | null
          starts_at?: string
          title: string
          updated_at?: string
        }
        Update: {
          banner_url?: string | null
          created_at?: string
          description?: string | null
          discount_amount?: number
          discount_percent?: number
          ends_at?: string
          id?: string
          is_active?: boolean
          notify_sent?: boolean
          product_id?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "flash_sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      galau_messages: {
        Row: {
          created_at: string
          deleted_for: string[]
          delivered_at: string | null
          id: string
          media_mime: string | null
          media_size: number | null
          media_type: string | null
          media_url: string | null
          read_at: string | null
          sender_visitor_id: string
          session_id: string
          text: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_for?: string[]
          delivered_at?: string | null
          id?: string
          media_mime?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          read_at?: string | null
          sender_visitor_id: string
          session_id: string
          text?: string | null
        }
        Update: {
          created_at?: string
          deleted_for?: string[]
          delivered_at?: string | null
          id?: string
          media_mime?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          read_at?: string | null
          sender_visitor_id?: string
          session_id?: string
          text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "galau_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "galau_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      galau_profiles: {
        Row: {
          avatar_preset: string
          created_at: string
          last_seen_at: string
          nickname: string | null
          total_sessions: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_preset?: string
          created_at?: string
          last_seen_at?: string
          nickname?: string | null
          total_sessions?: number
          visitor_id: string
        }
        Update: {
          avatar_preset?: string
          created_at?: string
          last_seen_at?: string
          nickname?: string | null
          total_sessions?: number
          visitor_id?: string
        }
        Relationships: []
      }
      galau_queue: {
        Row: {
          joined_at: string
          mood: string
          nickname: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          mood?: string
          nickname?: string | null
          visitor_id: string
        }
        Update: {
          joined_at?: string
          mood?: string
          nickname?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      galau_sessions: {
        Row: {
          created_at: string
          ended_at: string | null
          ended_by: string | null
          id: string
          mood_a: string | null
          mood_b: string | null
          nickname_a: string | null
          nickname_b: string | null
          status: string
          visitor_a: string
          visitor_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          ended_by?: string | null
          id?: string
          mood_a?: string | null
          mood_b?: string | null
          nickname_a?: string | null
          nickname_b?: string | null
          status?: string
          visitor_a: string
          visitor_b: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          ended_by?: string | null
          id?: string
          mood_a?: string | null
          mood_b?: string | null
          nickname_a?: string | null
          nickname_b?: string | null
          status?: string
          visitor_a?: string
          visitor_b?: string
        }
        Relationships: []
      }
      game_achievements: {
        Row: {
          achievement_key: string
          id: string
          unlocked_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_key: string
          id?: string
          unlocked_at?: string
          visitor_id: string
        }
        Update: {
          achievement_key?: string
          id?: string
          unlocked_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      game_balance: {
        Row: {
          amount: number
          created_at: string
          id: string
          total_earned: number
          total_spent: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          total_earned?: number
          total_spent?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          total_earned?: number
          total_spent?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      game_balance_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          reference_id: string | null
          type: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          type?: string
          visitor_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          type?: string
          visitor_id?: string
        }
        Relationships: []
      }
      game_clan_members: {
        Row: {
          clan_id: string
          contributed_xp: number
          display_name: string
          id: string
          joined_at: string
          role: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          clan_id: string
          contributed_xp?: number
          display_name?: string
          id?: string
          joined_at?: string
          role?: string
          visitor_id: string
        }
        Update: {
          clan_id?: string
          contributed_xp?: number
          display_name?: string
          id?: string
          joined_at?: string
          role?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_clan_members_clan_id_fkey"
            columns: ["clan_id"]
            isOneToOne: false
            referencedRelation: "game_clans"
            referencedColumns: ["id"]
          },
        ]
      }
      game_clans: {
        Row: {
          created_at: string
          id: string
          join_code: string | null
          leader_name: string
          leader_visitor_id: string
          level: number
          max_members: number
          member_count: number
          motto: string
          name: string
          tag: string
          total_xp: number
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          join_code?: string | null
          leader_name?: string
          leader_visitor_id: string
          level?: number
          max_members?: number
          member_count?: number
          motto?: string
          name: string
          tag: string
          total_xp?: number
          updated_at?: string
          visibility?: string
        }
        Update: {
          created_at?: string
          id?: string
          join_code?: string | null
          leader_name?: string
          leader_visitor_id?: string
          level?: number
          max_members?: number
          member_count?: number
          motto?: string
          name?: string
          tag?: string
          total_xp?: number
          updated_at?: string
          visibility?: string
        }
        Relationships: []
      }
      game_discount_vouchers: {
        Row: {
          code: string
          created_at: string
          discount_amount: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          discount_amount?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          discount_amount?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          used_count?: number
        }
        Relationships: []
      }
      game_follows: {
        Row: {
          created_at: string
          follower_visitor_id: string
          following_visitor_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_visitor_id: string
          following_visitor_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_visitor_id?: string
          following_visitor_id?: string
          id?: string
        }
        Relationships: []
      }
      game_levels: {
        Row: {
          created_at: string
          id: string
          level: number
          total_points: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          level?: number
          total_points?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          level?: number
          total_points?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      game_point_booster_durations: {
        Row: {
          is_active: boolean
          key: string
          label: string
          minutes: number
          price_factor: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          is_active?: boolean
          key: string
          label: string
          minutes: number
          price_factor: number
          sort_order?: number
        }
        Update: {
          is_active?: boolean
          key?: string
          label?: string
          minutes?: number
          price_factor?: number
          sort_order?: number
        }
        Relationships: []
      }
      game_point_booster_tiers: {
        Row: {
          base_gems: number
          is_active: boolean
          min_level: number
          multiplier: number
          requires_membership: boolean
        }
        ComputedFields: never
        Insert: {
          base_gems: number
          is_active?: boolean
          min_level?: number
          multiplier: number
          requires_membership?: boolean
        }
        Update: {
          base_gems?: number
          is_active?: boolean
          min_level?: number
          multiplier?: number
          requires_membership?: boolean
        }
        Relationships: []
      }
      game_point_boosters: {
        Row: {
          created_at: string
          duration_key: string
          duration_minutes: number
          expires_at: string
          gem_cost: number
          id: string
          multiplier: number
          purchase_ref: string
          reminder_sent_at: string | null
          starts_at: string
          visitor_id: string
          wallet_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_key: string
          duration_minutes: number
          expires_at: string
          gem_cost: number
          id?: string
          multiplier: number
          purchase_ref: string
          reminder_sent_at?: string | null
          starts_at?: string
          visitor_id: string
          wallet_id: string
        }
        Update: {
          created_at?: string
          duration_key?: string
          duration_minutes?: number
          expires_at?: string
          gem_cost?: number
          id?: string
          multiplier?: number
          purchase_ref?: string
          reminder_sent_at?: string | null
          starts_at?: string
          visitor_id?: string
          wallet_id?: string
        }
        Relationships: []
      }
      game_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          description: string | null
          display_name: string
          email: string | null
          favorite_games: string[]
          gems: number
          id: string
          is_guest: boolean
          last_played_at: string | null
          last_played_game: string | null
          password_hash: string | null
          phone: string | null
          play_counts: NonNullable<Json>
          updated_at: string
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          description?: string | null
          display_name?: string
          email?: string | null
          favorite_games?: string[]
          gems?: number
          id?: string
          is_guest?: boolean
          last_played_at?: string | null
          last_played_game?: string | null
          password_hash?: string | null
          phone?: string | null
          play_counts?: NonNullable<Json>
          updated_at?: string
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          description?: string | null
          display_name?: string
          email?: string | null
          favorite_games?: string[]
          gems?: number
          id?: string
          is_guest?: boolean
          last_played_at?: string | null
          last_played_game?: string | null
          password_hash?: string | null
          phone?: string | null
          play_counts?: NonNullable<Json>
          updated_at?: string
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_profiles_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: false
            referencedRelation: "user_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_profiles_user_balance_id_fkey"
            columns: ["user_balance_id"]
            isOneToOne: false
            referencedRelation: "user_balances_public"
            referencedColumns: ["id"]
          },
        ]
      }
      game_pvp_rooms: {
        Row: {
          best_of: number
          created_at: string
          current_round: number
          id: string
          player1_choice: string | null
          player1_name: string
          player1_score: number
          player1_visitor_id: string
          player2_choice: string | null
          player2_name: string | null
          player2_score: number
          player2_visitor_id: string | null
          room_code: string | null
          round_deadline_at: string | null
          round_started_at: string | null
          status: string
          updated_at: string
          visibility: string
          winner_visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          best_of?: number
          created_at?: string
          current_round?: number
          id?: string
          player1_choice?: string | null
          player1_name?: string
          player1_score?: number
          player1_visitor_id: string
          player2_choice?: string | null
          player2_name?: string | null
          player2_score?: number
          player2_visitor_id?: string | null
          room_code?: string | null
          round_deadline_at?: string | null
          round_started_at?: string | null
          status?: string
          updated_at?: string
          visibility?: string
          winner_visitor_id?: string | null
        }
        Update: {
          best_of?: number
          created_at?: string
          current_round?: number
          id?: string
          player1_choice?: string | null
          player1_name?: string
          player1_score?: number
          player1_visitor_id?: string
          player2_choice?: string | null
          player2_name?: string | null
          player2_score?: number
          player2_visitor_id?: string | null
          room_code?: string | null
          round_deadline_at?: string | null
          round_started_at?: string | null
          status?: string
          updated_at?: string
          visibility?: string
          winner_visitor_id?: string | null
        }
        Relationships: []
      }
      game_season_pass: {
        Row: {
          claimed_tiers: number[]
          created_at: string
          id: string
          is_premium: boolean
          premium_purchased_at: string | null
          premium_source: string | null
          season_key: string
          total_xp: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_tiers?: number[]
          created_at?: string
          id?: string
          is_premium?: boolean
          premium_purchased_at?: string | null
          premium_source?: string | null
          season_key?: string
          total_xp?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          claimed_tiers?: number[]
          created_at?: string
          id?: string
          is_premium?: boolean
          premium_purchased_at?: string | null
          premium_source?: string | null
          season_key?: string
          total_xp?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      game_stats: {
        Row: {
          created_at: string
          game_type: string
          id: string
          losses: number
          points: number
          total_questions: number
          updated_at: string
          visitor_id: string
          wins: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_type: string
          id?: string
          losses?: number
          points?: number
          total_questions?: number
          updated_at?: string
          visitor_id: string
          wins?: number
        }
        Update: {
          created_at?: string
          game_type?: string
          id?: string
          losses?: number
          points?: number
          total_questions?: number
          updated_at?: string
          visitor_id?: string
          wins?: number
        }
        Relationships: []
      }
      gem_packages: {
        Row: {
          bonus_game_credits: number
          bonus_gems: number
          bonus_streak_coins: number
          created_at: string
          gems: number
          icon: string
          id: string
          is_active: boolean
          is_first_purchase_only: boolean
          name: string
          price: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bonus_game_credits?: number
          bonus_gems?: number
          bonus_streak_coins?: number
          created_at?: string
          gems?: number
          icon?: string
          id?: string
          is_active?: boolean
          is_first_purchase_only?: boolean
          name?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          bonus_game_credits?: number
          bonus_gems?: number
          bonus_streak_coins?: number
          created_at?: string
          gems?: number
          icon?: string
          id?: string
          is_active?: boolean
          is_first_purchase_only?: boolean
          name?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      gem_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string
          id: string
          reference_id: string | null
          type: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string
          id?: string
          reference_id?: string | null
          type?: string
          visitor_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          id?: string
          reference_id?: string | null
          type?: string
          visitor_id?: string
        }
        Relationships: []
      }
      laga_quest_progress: {
        Row: {
          claimed_at: string | null
          created_at: string
          current_value: number
          id: string
          is_claimed: boolean
          is_completed: boolean
          quest_id: string
          updated_at: string
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          is_claimed?: boolean
          is_completed?: boolean
          quest_id: string
          updated_at?: string
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          is_claimed?: boolean
          is_completed?: boolean
          quest_id?: string
          updated_at?: string
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "laga_quest_progress_quest_id_fkey"
            columns: ["quest_id"]
            isOneToOne: false
            referencedRelation: "laga_quests"
            referencedColumns: ["id"]
          },
        ]
      }
      laga_quests: {
        Row: {
          active_date: string
          created_at: string
          description: string | null
          difficulty: string
          duration_hours: number
          icon: string | null
          id: string
          is_active: boolean
          min_amount: number | null
          requirement_type: string
          reward_coins: number
          reward_gems: number
          reward_saldo_in: number
          target_value: number
          title: string
          updated_at: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          active_date: string
          created_at?: string
          description?: string | null
          difficulty?: string
          duration_hours?: number
          icon?: string | null
          id?: string
          is_active?: boolean
          min_amount?: number | null
          requirement_type: string
          reward_coins?: number
          reward_gems?: number
          reward_saldo_in?: number
          target_value?: number
          title: string
          updated_at?: string
          week_start: string
        }
        Update: {
          active_date?: string
          created_at?: string
          description?: string | null
          difficulty?: string
          duration_hours?: number
          icon?: string | null
          id?: string
          is_active?: boolean
          min_amount?: number | null
          requirement_type?: string
          reward_coins?: number
          reward_gems?: number
          reward_saldo_in?: number
          target_value?: number
          title?: string
          updated_at?: string
          week_start?: string
        }
        Relationships: []
      }
      liked_products: {
        Row: {
          created_at: string
          id: string
          product_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "liked_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      liked_songs: {
        Row: {
          created_at: string
          id: string
          song_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          song_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          song_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "liked_songs_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "playlist_songs"
            referencedColumns: ["id"]
          },
        ]
      }
      liked_sponsors: {
        Row: {
          created_at: string
          id: string
          sponsor_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          sponsor_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          sponsor_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "liked_sponsors_sponsor_id_fkey"
            columns: ["sponsor_id"]
            isOneToOne: false
            referencedRelation: "sponsors"
            referencedColumns: ["id"]
          },
        ]
      }
      luck_discount_packages: {
        Row: {
          created_at: string
          discount_percent: number
          duration_hours: number
          id: string
          is_active: boolean
          name: string
          price_balance: number
          price_gems: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_percent: number
          duration_hours: number
          id?: string
          is_active?: boolean
          name: string
          price_balance?: number
          price_gems?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          discount_percent?: number
          duration_hours?: number
          id?: string
          is_active?: boolean
          name?: string
          price_balance?: number
          price_gems?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      luck_discount_vouchers: {
        Row: {
          activated_at: string | null
          active_expires_at: string | null
          code: string
          created_at: string
          discount_percent: number
          duration_hours: number
          expires_at: string
          id: string
          is_active: boolean
          max_uses: number
          name: string
          package_id: string | null
          source: string
          used_count: number
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          active_expires_at?: string | null
          code: string
          created_at?: string
          discount_percent: number
          duration_hours?: number
          expires_at: string
          id?: string
          is_active?: boolean
          max_uses?: number
          name: string
          package_id?: string | null
          source?: string
          used_count?: number
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          activated_at?: string | null
          active_expires_at?: string | null
          code?: string
          created_at?: string
          discount_percent?: number
          duration_hours?: number
          expires_at?: string
          id?: string
          is_active?: boolean
          max_uses?: number
          name?: string
          package_id?: string | null
          source?: string
          used_count?: number
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "luck_discount_vouchers_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "luck_discount_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      luck_normal_pack_discount_usage: {
        Row: {
          account_key: string
          created_at: string
          day_wib: string
          id: string
          pack_count: number
          updated_at: string
          used_count: number
          user_balance_id: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_key: string
          created_at?: string
          day_wib: string
          id?: string
          pack_count: number
          updated_at?: string
          used_count?: number
          user_balance_id?: string | null
          visitor_id?: string | null
        }
        Update: {
          account_key?: string
          created_at?: string
          day_wib?: string
          id?: string
          pack_count?: number
          updated_at?: string
          used_count?: number
          user_balance_id?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      luck_royale_nyawa_history: {
        Row: {
          cost_amount: number
          cost_currency: string
          created_at: string
          id: string
          rarity: string
          reward_kind: string
          reward_label: string
          reward_value: number
          spin_type: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_amount: number
          cost_currency: string
          created_at?: string
          id?: string
          rarity?: string
          reward_kind: string
          reward_label: string
          reward_value?: number
          spin_type: string
          visitor_id: string
        }
        Update: {
          cost_amount?: number
          cost_currency?: string
          created_at?: string
          id?: string
          rarity?: string
          reward_kind?: string
          reward_label?: string
          reward_value?: number
          spin_type?: string
          visitor_id?: string
        }
        Relationships: []
      }
      luck_spin_ticket_log: {
        Row: {
          account_key: string
          created_at: string
          delta: number
          id: string
          meta: Json | null
          reason: string
          ticket_type: string
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_key: string
          created_at?: string
          delta: number
          id?: string
          meta?: Json | null
          reason: string
          ticket_type: string
          visitor_id?: string | null
        }
        Update: {
          account_key?: string
          created_at?: string
          delta?: number
          id?: string
          meta?: Json | null
          reason?: string
          ticket_type?: string
          visitor_id?: string | null
        }
        Relationships: []
      }
      luck_spin_tickets: {
        Row: {
          account_key: string
          balance: number
          created_at: string
          id: string
          ticket_type: string
          total_purchased: number
          total_used: number
          updated_at: string
          user_balance_id: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_key: string
          balance?: number
          created_at?: string
          id?: string
          ticket_type: string
          total_purchased?: number
          total_used?: number
          updated_at?: string
          user_balance_id?: string | null
          visitor_id?: string | null
        }
        Update: {
          account_key?: string
          balance?: number
          created_at?: string
          id?: string
          ticket_type?: string
          total_purchased?: number
          total_used?: number
          updated_at?: string
          user_balance_id?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      lucky_draw_history: {
        Row: {
          created_at: string
          id: string
          rarity: string
          reward_label: string
          reward_type: string
          reward_value: number
          visitor_id: string
          voucher_code: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          rarity?: string
          reward_label?: string
          reward_type: string
          reward_value?: number
          visitor_id: string
          voucher_code?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          rarity?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
          voucher_code?: string | null
        }
        Relationships: []
      }
      lucky_draw_promo_claims: {
        Row: {
          claim_date: string
          created_at: string
          id: string
          promo_code: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claim_date: string
          created_at?: string
          id?: string
          promo_code: string
          visitor_id: string
        }
        Update: {
          claim_date?: string
          created_at?: string
          id?: string
          promo_code?: string
          visitor_id?: string
        }
        Relationships: []
      }
      lucky_draw_ticket_packages: {
        Row: {
          cost_amount: number
          cost_currency: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          tickets: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_amount?: number
          cost_currency?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          tickets?: number
          updated_at?: string
        }
        Update: {
          cost_amount?: number
          cost_currency?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          tickets?: number
          updated_at?: string
        }
        Relationships: []
      }
      lucky_draw_tickets: {
        Row: {
          id: string
          ticket_count: number
          total_purchased: number
          total_used: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          ticket_count?: number
          total_purchased?: number
          total_used?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          id?: string
          ticket_count?: number
          total_purchased?: number
          total_used?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      lucky_royale_prize_vouchers: {
        Row: {
          category: string
          code: string
          created_at: string
          expires_at: string | null
          id: string
          is_used: boolean
          label: string
          max_uses: number
          source: string
          unit: string
          used_at: string | null
          value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          code: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_used?: boolean
          label: string
          max_uses?: number
          source?: string
          unit?: string
          used_at?: string | null
          value?: number
          visitor_id: string
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_used?: boolean
          label?: string
          max_uses?: number
          source?: string
          unit?: string
          used_at?: string | null
          value?: number
          visitor_id?: string
        }
        Relationships: []
      }
      match3_scores: {
        Row: {
          combo_max: number
          created_at: string
          id: string
          moves: number
          payout_label: string
          payout_type: string | null
          payout_value: number
          score: number
          visitor_id: string
          voucher_code: string | null
        }
        ComputedFields: never
        Insert: {
          combo_max?: number
          created_at?: string
          id?: string
          moves?: number
          payout_label?: string
          payout_type?: string | null
          payout_value?: number
          score?: number
          visitor_id: string
          voucher_code?: string | null
        }
        Update: {
          combo_max?: number
          created_at?: string
          id?: string
          moves?: number
          payout_label?: string
          payout_type?: string | null
          payout_value?: number
          score?: number
          visitor_id?: string
          voucher_code?: string | null
        }
        Relationships: []
      }
      mine_sweeper_history: {
        Row: {
          bet_credits: number
          created_at: string
          id: string
          mines_count: number
          multiplier: number
          payout_label: string
          payout_type: string
          payout_value: number
          status: string
          tiles_revealed: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          bet_credits?: number
          created_at?: string
          id?: string
          mines_count?: number
          multiplier?: number
          payout_label?: string
          payout_type?: string
          payout_value?: number
          status?: string
          tiles_revealed?: number
          visitor_id: string
        }
        Update: {
          bet_credits?: number
          created_at?: string
          id?: string
          mines_count?: number
          multiplier?: number
          payout_label?: string
          payout_type?: string
          payout_value?: number
          status?: string
          tiles_revealed?: number
          visitor_id?: string
        }
        Relationships: []
      }
      mine_sweeper_sessions: {
        Row: {
          bet: number
          created_at: string
          mine_positions: number[]
          mines: number
          revealed: number[]
          status: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          bet: number
          created_at?: string
          mine_positions: number[]
          mines: number
          revealed?: number[]
          status?: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          bet?: number
          created_at?: string
          mine_positions?: number[]
          mines?: number
          revealed?: number[]
          status?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      monthly_quest_progress: {
        Row: {
          claimed_at: string | null
          created_at: string
          current_value: number
          id: string
          is_completed: boolean
          month_start: string
          quest_id: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          is_completed?: boolean
          month_start: string
          quest_id: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          is_completed?: boolean
          month_start?: string
          quest_id?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      monthly_quests: {
        Row: {
          created_at: string
          description: string
          difficulty: string
          icon: string
          id: string
          is_active: boolean
          quest_type: string
          reward_coins: number
          reward_gems: number
          reward_saldo_in: number
          reward_xp: number
          sort_order: number
          target_value: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          difficulty?: string
          icon?: string
          id?: string
          is_active?: boolean
          quest_type: string
          reward_coins?: number
          reward_gems?: number
          reward_saldo_in?: number
          reward_xp?: number
          sort_order?: number
          target_value?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          difficulty?: string
          icon?: string
          id?: string
          is_active?: boolean
          quest_type?: string
          reward_coins?: number
          reward_gems?: number
          reward_saldo_in?: number
          reward_xp?: number
          sort_order?: number
          target_value?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      music_daily_quests: {
        Row: {
          created_at: string
          current_value: number
          id: string
          is_claimed: boolean
          is_completed: boolean
          quest_date: string
          quest_type: string
          reward_coins: number
          target_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_value?: number
          id?: string
          is_claimed?: boolean
          is_completed?: boolean
          quest_date?: string
          quest_type: string
          reward_coins?: number
          target_value: number
          visitor_id: string
        }
        Update: {
          created_at?: string
          current_value?: number
          id?: string
          is_claimed?: boolean
          is_completed?: boolean
          quest_date?: string
          quest_type?: string
          reward_coins?: number
          target_value?: number
          visitor_id?: string
        }
        Relationships: []
      }
      music_discount_vouchers: {
        Row: {
          code: string
          created_at: string
          discount_amount: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          discount_amount?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          discount_amount?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          used_count?: number
        }
        Relationships: []
      }
      music_import_logs: {
        Row: {
          admin_user_id: string | null
          existing_items: number
          failed_items: number
          id: string
          imported_at: string
          metadata_source: string | null
          new_items: number
          playlist_id: string
          playlist_url: string
          skipped_items: number
          total_items: number
        }
        ComputedFields: never
        Insert: {
          admin_user_id?: string | null
          existing_items?: number
          failed_items?: number
          id?: string
          imported_at?: string
          metadata_source?: string | null
          new_items?: number
          playlist_id: string
          playlist_url: string
          skipped_items?: number
          total_items?: number
        }
        Update: {
          admin_user_id?: string | null
          existing_items?: number
          failed_items?: number
          id?: string
          imported_at?: string
          metadata_source?: string | null
          new_items?: number
          playlist_id?: string
          playlist_url?: string
          skipped_items?: number
          total_items?: number
        }
        Relationships: []
      }
      music_listener_xp: {
        Row: {
          level: string
          total_seconds: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          level?: string
          total_seconds?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          level?: string
          total_seconds?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      music_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          description: string | null
          id: string
          updated_at: string
          username: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          updated_at?: string
          username: string
          visitor_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          updated_at?: string
          username?: string
          visitor_id?: string
        }
        Relationships: []
      }
      music_storage_vouchers: {
        Row: {
          code: string
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number
          storage_mb: number
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          storage_mb?: number
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          storage_mb?: number
          used_count?: number
        }
        Relationships: []
      }
      music_youtube_tracks: {
        Row: {
          artist: string
          created_at: string
          id: string
          playlist_id: string | null
          position: number
          song_id: string | null
          source_playlist_id: string | null
          status: string
          thumbnail_url: string | null
          title: string
          video_id: string
          youtube_url: string
        }
        ComputedFields: never
        Insert: {
          artist: string
          created_at?: string
          id?: string
          playlist_id?: string | null
          position?: number
          song_id?: string | null
          source_playlist_id?: string | null
          status?: string
          thumbnail_url?: string | null
          title: string
          video_id: string
          youtube_url: string
        }
        Update: {
          artist?: string
          created_at?: string
          id?: string
          playlist_id?: string | null
          position?: number
          song_id?: string | null
          source_playlist_id?: string | null
          status?: string
          thumbnail_url?: string | null
          title?: string
          video_id?: string
          youtube_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "music_youtube_tracks_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "music_youtube_tracks_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "playlist_songs"
            referencedColumns: ["id"]
          },
        ]
      }
      mystery_box_claims: {
        Row: {
          claim_date: string
          created_at: string
          id: string
          payment_method: string
          rarity: string
          reward_label: string
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claim_date?: string
          created_at?: string
          id?: string
          payment_method?: string
          rarity?: string
          reward_label?: string
          reward_type: string
          reward_value?: number
          visitor_id: string
        }
        Update: {
          claim_date?: string
          created_at?: string
          id?: string
          payment_method?: string
          rarity?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
        }
        Relationships: []
      }
      mystery_box_drop_claims: {
        Row: {
          created_at: string
          drop_id: string
          id: string
          rarity: string | null
          reward_label: string | null
          reward_type: string | null
          reward_value: number | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          drop_id: string
          id?: string
          rarity?: string | null
          reward_label?: string | null
          reward_type?: string | null
          reward_value?: number | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          drop_id?: string
          id?: string
          rarity?: string | null
          reward_label?: string | null
          reward_type?: string | null
          reward_value?: number | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mystery_box_drop_claims_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "mystery_box_drops"
            referencedColumns: ["id"]
          },
        ]
      }
      mystery_box_drops: {
        Row: {
          created_at: string
          drop_date: string
          ends_at: string
          id: string
          is_active: boolean
          opened_count: number
          rarity_pool: NonNullable<Json>
          slot_index: number
          starts_at: string
          total_stock: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          drop_date: string
          ends_at: string
          id?: string
          is_active?: boolean
          opened_count?: number
          rarity_pool?: NonNullable<Json>
          slot_index: number
          starts_at: string
          total_stock?: number
        }
        Update: {
          created_at?: string
          drop_date?: string
          ends_at?: string
          id?: string
          is_active?: boolean
          opened_count?: number
          rarity_pool?: NonNullable<Json>
          slot_index?: number
          starts_at?: string
          total_stock?: number
        }
        Relationships: []
      }
      mystery_boxes: {
        Row: {
          created_at: string
          id: string
          is_opened: boolean
          max_reward: number
          min_reward: number
          opened_at: string | null
          reward_amount: number | null
          source: string | null
          tier: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_opened?: boolean
          max_reward?: number
          min_reward?: number
          opened_at?: string | null
          reward_amount?: number | null
          source?: string | null
          tier?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_opened?: boolean
          max_reward?: number
          min_reward?: number
          opened_at?: string | null
          reward_amount?: number | null
          source?: string | null
          tier?: string
          visitor_id?: string
        }
        Relationships: []
      }
      mystery_shop_rolls: {
        Row: {
          base_price_coins: number
          base_price_gems: number
          created_at: string
          discount_percent: number
          id: string
          item_code: string
          item_label: string
          purchased: boolean
          purchased_at: string | null
          reward_type: string
          reward_value: number
          slot_index: number
          visitor_id: string
          week_key: string
        }
        ComputedFields: never
        Insert: {
          base_price_coins?: number
          base_price_gems?: number
          created_at?: string
          discount_percent?: number
          id?: string
          item_code: string
          item_label: string
          purchased?: boolean
          purchased_at?: string | null
          reward_type: string
          reward_value?: number
          slot_index: number
          visitor_id: string
          week_key: string
        }
        Update: {
          base_price_coins?: number
          base_price_gems?: number
          created_at?: string
          discount_percent?: number
          id?: string
          item_code?: string
          item_label?: string
          purchased?: boolean
          purchased_at?: string | null
          reward_type?: string
          reward_value?: number
          slot_index?: number
          visitor_id?: string
          week_key?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string | null
          related_id: string | null
          title: string
          type: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          related_id?: string | null
          title: string
          type?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          related_id?: string | null
          title?: string
          type?: string
          visitor_id?: string
        }
        Relationships: []
      }
      password_reset_tokens: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          is_used: boolean
          token: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          is_used?: boolean
          token: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          is_used?: boolean
          token?: string
          visitor_id?: string
        }
        Relationships: []
      }
      pin_attempts: {
        Row: {
          action: string
          attempted_at: string
          id: string
          ip_address: string | null
          succeeded: boolean
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          attempted_at?: string
          id?: string
          ip_address?: string | null
          succeeded?: boolean
          visitor_id: string
        }
        Update: {
          action?: string
          attempted_at?: string
          id?: string
          ip_address?: string | null
          succeeded?: boolean
          visitor_id?: string
        }
        Relationships: []
      }
      pin_reset_tokens: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          is_used: boolean
          token: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          is_used?: boolean
          token: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          is_used?: boolean
          token?: string
          visitor_id?: string
        }
        Relationships: []
      }
      playlist_items: {
        Row: {
          created_at: string
          id: string
          item_order: number
          playlist_id: string
          song_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_order?: number
          playlist_id: string
          song_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_order?: number
          playlist_id?: string
          song_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_items_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_items_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "playlist_songs"
            referencedColumns: ["id"]
          },
        ]
      }
      playlist_songs: {
        Row: {
          artist: string
          artist_id: string | null
          cover_url: string | null
          created_at: string
          duration: number | null
          file_size: number | null
          file_url: string
          id: string
          is_featured: boolean
          is_trending: boolean
          lyrics_review_status: string
          lyrics_verified_at: string | null
          release_date: string | null
          source_playlist_id: string | null
          source_type: string
          source_url: string | null
          source_video_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          artist?: string
          artist_id?: string | null
          cover_url?: string | null
          created_at?: string
          duration?: number | null
          file_size?: number | null
          file_url: string
          id?: string
          is_featured?: boolean
          is_trending?: boolean
          lyrics_review_status?: string
          lyrics_verified_at?: string | null
          release_date?: string | null
          source_playlist_id?: string | null
          source_type?: string
          source_url?: string | null
          source_video_id?: string | null
          title: string
        }
        Update: {
          artist?: string
          artist_id?: string | null
          cover_url?: string | null
          created_at?: string
          duration?: number | null
          file_size?: number | null
          file_url?: string
          id?: string
          is_featured?: boolean
          is_trending?: boolean
          lyrics_review_status?: string
          lyrics_verified_at?: string | null
          release_date?: string | null
          source_playlist_id?: string | null
          source_type?: string
          source_url?: string | null
          source_video_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_songs_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
      }
      playlists: {
        Row: {
          cover_url: string | null
          created_at: string
          id: string
          name: string
          playlist_type: string
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          id?: string
          name: string
          playlist_type?: string
          visitor_id?: string | null
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          id?: string
          name?: string
          playlist_type?: string
          visitor_id?: string | null
        }
        Relationships: []
      }
      premium_quest_plans: {
        Row: {
          code: string
          created_at: string
          description: string
          duration_seconds: number | null
          id: string
          is_active: boolean
          is_permanent: boolean
          is_promo: boolean
          name: string
          price_balance: number
          price_saldo_in: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string
          duration_seconds?: number | null
          id?: string
          is_active?: boolean
          is_permanent?: boolean
          is_promo?: boolean
          name: string
          price_balance?: number
          price_saldo_in?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string
          duration_seconds?: number | null
          id?: string
          is_active?: boolean
          is_permanent?: boolean
          is_promo?: boolean
          name?: string
          price_balance?: number
          price_saldo_in?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      premium_quest_progress: {
        Row: {
          claimed_at: string | null
          created_at: string
          current_value: number
          id: string
          is_completed: boolean
          period: string
          period_start: string
          quest_id: string
          updated_at: string
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          is_completed?: boolean
          period: string
          period_start: string
          quest_id: string
          updated_at?: string
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          is_completed?: boolean
          period?: string
          period_start?: string
          quest_id?: string
          updated_at?: string
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "premium_quest_progress_quest_id_fkey"
            columns: ["quest_id"]
            isOneToOne: false
            referencedRelation: "premium_quests"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_quest_subscriptions: {
        Row: {
          admin_note: string | null
          created_at: string
          device_key: string | null
          duration_seconds: number | null
          expires_at: string | null
          id: string
          ip_address: string | null
          is_active: boolean
          is_permanent: boolean
          plan_id: string | null
          plan_name: string
          price_paid_balance: number
          price_paid_saldo_in: number
          source: string
          starts_at: string
          updated_at: string
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          device_key?: string | null
          duration_seconds?: number | null
          expires_at?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean
          is_permanent?: boolean
          plan_id?: string | null
          plan_name: string
          price_paid_balance?: number
          price_paid_saldo_in?: number
          source?: string
          starts_at?: string
          updated_at?: string
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          device_key?: string | null
          duration_seconds?: number | null
          expires_at?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean
          is_permanent?: boolean
          plan_id?: string | null
          plan_name?: string
          price_paid_balance?: number
          price_paid_saldo_in?: number
          source?: string
          starts_at?: string
          updated_at?: string
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "premium_quest_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "premium_quest_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_quest_trials: {
        Row: {
          claimed_at: string
          device_key: string
          id: string
          ip_address: string | null
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          device_key: string
          id?: string
          ip_address?: string | null
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          claimed_at?: string
          device_key?: string
          id?: string
          ip_address?: string | null
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      premium_quest_voucher_redemptions: {
        Row: {
          duration_days: number
          id: string
          redeemed_at: string
          user_balance_id: string | null
          visitor_id: string
          voucher_id: string
        }
        ComputedFields: never
        Insert: {
          duration_days: number
          id?: string
          redeemed_at?: string
          user_balance_id?: string | null
          visitor_id: string
          voucher_id: string
        }
        Update: {
          duration_days?: number
          id?: string
          redeemed_at?: string
          user_balance_id?: string | null
          visitor_id?: string
          voucher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "premium_quest_voucher_redemptions_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "premium_quest_vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_quest_vouchers: {
        Row: {
          code: string
          created_at: string
          duration_days: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_per_account: number
          max_uses: number
          note: string | null
          updated_at: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          duration_days?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_per_account?: number
          max_uses?: number
          note?: string | null
          updated_at?: string
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          duration_days?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_per_account?: number
          max_uses?: number
          note?: string | null
          updated_at?: string
          used_count?: number
        }
        Relationships: []
      }
      premium_quests: {
        Row: {
          created_at: string
          description: string
          difficulty: string
          ends_at: string | null
          filter_group: string
          icon: string
          id: string
          is_active: boolean
          is_premium_only: boolean
          is_pro_legend: boolean
          min_purchase_amount: number
          period: string
          quest_type: string
          reward_coins: number
          reward_gems: number
          reward_saldo_in: number
          sort_order: number
          starts_at: string | null
          target_value: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          difficulty?: string
          ends_at?: string | null
          filter_group?: string
          icon?: string
          id?: string
          is_active?: boolean
          is_premium_only?: boolean
          is_pro_legend?: boolean
          min_purchase_amount?: number
          period?: string
          quest_type: string
          reward_coins?: number
          reward_gems?: number
          reward_saldo_in?: number
          sort_order?: number
          starts_at?: string | null
          target_value?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          difficulty?: string
          ends_at?: string | null
          filter_group?: string
          icon?: string
          id?: string
          is_active?: boolean
          is_premium_only?: boolean
          is_pro_legend?: boolean
          min_purchase_amount?: number
          period?: string
          quest_type?: string
          reward_coins?: number
          reward_gems?: number
          reward_saldo_in?: number
          sort_order?: number
          starts_at?: string | null
          target_value?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      premium_spin_daily_milestones: {
        Row: {
          claimed_milestones: number[]
          created_at: string
          day_wib: string
          id: string
          spin_count: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_milestones?: number[]
          created_at?: string
          day_wib: string
          id?: string
          spin_count?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          claimed_milestones?: number[]
          created_at?: string
          day_wib?: string
          id?: string
          spin_count?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      product_chat_messages: {
        Row: {
          chat_id: string
          created_at: string
          deleted_at: string | null
          deleted_for: string[]
          id: string
          image_url: string | null
          is_deleted: boolean
          is_read: boolean
          message: string | null
          read_at: string | null
          reply_to_id: string | null
          sender_type: string
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          created_at?: string
          deleted_at?: string | null
          deleted_for?: string[]
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          is_read?: boolean
          message?: string | null
          read_at?: string | null
          reply_to_id?: string | null
          sender_type?: string
        }
        Update: {
          chat_id?: string
          created_at?: string
          deleted_at?: string | null
          deleted_for?: string[]
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          is_read?: boolean
          message?: string | null
          read_at?: string | null
          reply_to_id?: string | null
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_chat_messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "product_chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_chat_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "product_chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      product_chat_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          sender_type: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          sender_type?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          sender_type?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_chat_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "product_chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      product_chat_typing: {
        Row: {
          chat_id: string
          is_typing: boolean
          sender_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          is_typing?: boolean
          sender_type: string
          updated_at?: string
        }
        Update: {
          chat_id?: string
          is_typing?: boolean
          sender_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_chat_typing_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "product_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      product_chats: {
        Row: {
          created_at: string
          id: string
          product_id: string
          status: string
          visitor_id: string
          visitor_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          status?: string
          visitor_id: string
          visitor_name?: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          status?: string
          visitor_id?: string
          visitor_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_chats_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_fields: {
        Row: {
          created_at: string
          field_name: string
          field_order: number
          id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field_name: string
          field_order?: number
          id?: string
          product_id: string
        }
        Update: {
          created_at?: string
          field_name?: string
          field_order?: number
          id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_fields_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          created_at: string
          id: string
          image_order: number
          image_url: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_order?: number
          image_url: string
          product_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_order?: number
          image_url?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_wishlist: {
        Row: {
          created_at: string
          id: string
          last_price: number
          last_stock: number
          notify_price_drop: boolean
          notify_restock: boolean
          product_id: string
          target_price: number | null
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_price?: number
          last_stock?: number
          notify_price_drop?: boolean
          notify_restock?: boolean
          product_id: string
          target_price?: number | null
          updated_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_price?: number
          last_stock?: number
          notify_price_drop?: boolean
          notify_restock?: boolean
          product_id?: string
          target_price?: number | null
          updated_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_wishlist_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          has_warranty: boolean
          id: string
          image_url: string | null
          plus_discount_eligible: boolean
          price: number
          sold_count: number
          stock: number
          title: string
          ultimate_discount_eligible: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          has_warranty?: boolean
          id?: string
          image_url?: string | null
          plus_discount_eligible?: boolean
          price?: number
          sold_count?: number
          stock?: number
          title: string
          ultimate_discount_eligible?: boolean
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          has_warranty?: boolean
          id?: string
          image_url?: string | null
          plus_discount_eligible?: boolean
          price?: number
          sold_count?: number
          stock?: number
          title?: string
          ultimate_discount_eligible?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      profile_achievements: {
        Row: {
          achievement_id: string
          created_at: string
          id: string
          progress: number
          reward_claimed: boolean
          unlocked: boolean
          unlocked_at: string | null
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          created_at?: string
          id?: string
          progress?: number
          reward_claimed?: boolean
          unlocked?: boolean
          unlocked_at?: string | null
          updated_at?: string
          visitor_id: string
        }
        Update: {
          achievement_id?: string
          created_at?: string
          id?: string
          progress?: number
          reward_claimed?: boolean
          unlocked?: boolean
          unlocked_at?: string | null
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      profile_activity_log: {
        Row: {
          action: string
          created_at: string
          detail: string | null
          id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          detail?: string | null
          id?: string
          visitor_id: string
        }
        Update: {
          action?: string
          created_at?: string
          detail?: string | null
          id?: string
          visitor_id?: string
        }
        Relationships: []
      }
      profile_devices: {
        Row: {
          created_at: string
          device_key: string
          id: string
          label: string | null
          last_active_at: string
          platform: string | null
          user_agent: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_key: string
          id?: string
          label?: string | null
          last_active_at?: string
          platform?: string | null
          user_agent?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          device_key?: string
          id?: string
          label?: string | null
          last_active_at?: string
          platform?: string | null
          user_agent?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      profile_equipped_badges: {
        Row: {
          badge_id: string
          created_at: string
          id: string
          slot: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          created_at?: string
          id?: string
          slot?: number
          visitor_id: string
        }
        Update: {
          badge_id?: string
          created_at?: string
          id?: string
          slot?: number
          visitor_id?: string
        }
        Relationships: []
      }
      profile_favorites: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          is_favorite: boolean
          note: string | null
          target_visitor_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          is_favorite?: boolean
          note?: string | null
          target_visitor_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          is_favorite?: boolean
          note?: string | null
          target_visitor_id?: string
          visitor_id?: string
        }
        Relationships: []
      }
      profile_level_history: {
        Row: {
          created_at: string
          from_level: number
          id: string
          reward_summary: string | null
          to_level: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_level: number
          id?: string
          reward_summary?: string | null
          to_level: number
          visitor_id: string
        }
        Update: {
          created_at?: string
          from_level?: number
          id?: string
          reward_summary?: string | null
          to_level?: number
          visitor_id?: string
        }
        Relationships: []
      }
      profile_progression: {
        Row: {
          created_at: string
          id: string
          level: number
          monthly_reset_at: string
          monthly_xp: number
          total_activities: number
          updated_at: string
          visitor_id: string
          weekly_reset_at: string
          weekly_xp: number
          xp: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          level?: number
          monthly_reset_at?: string
          monthly_xp?: number
          total_activities?: number
          updated_at?: string
          visitor_id: string
          weekly_reset_at?: string
          weekly_xp?: number
          xp?: number
        }
        Update: {
          created_at?: string
          id?: string
          level?: number
          monthly_reset_at?: string
          monthly_xp?: number
          total_activities?: number
          updated_at?: string
          visitor_id?: string
          weekly_reset_at?: string
          weekly_xp?: number
          xp?: number
        }
        Relationships: []
      }
      profile_reward_inbox: {
        Row: {
          claimed: boolean
          claimed_at: string | null
          created_at: string
          description: string | null
          expires_at: string | null
          id: string
          reward_amount: number
          reward_meta: NonNullable<Json>
          reward_type: string
          source: string
          title: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed?: boolean
          claimed_at?: string | null
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          reward_amount?: number
          reward_meta?: NonNullable<Json>
          reward_type: string
          source: string
          title: string
          visitor_id: string
        }
        Update: {
          claimed?: boolean
          claimed_at?: string | null
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          reward_amount?: number
          reward_meta?: NonNullable<Json>
          reward_type?: string
          source?: string
          title?: string
          visitor_id?: string
        }
        Relationships: []
      }
      profile_settings: {
        Row: {
          accent_color: string
          animation_enabled: boolean
          created_at: string
          id: string
          notif_daily_reward: boolean
          notif_friend_online: boolean
          notif_level_up: boolean
          sound_enabled: boolean
          theme_mode: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          animation_enabled?: boolean
          created_at?: string
          id?: string
          notif_daily_reward?: boolean
          notif_friend_online?: boolean
          notif_level_up?: boolean
          sound_enabled?: boolean
          theme_mode?: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          accent_color?: string
          animation_enabled?: boolean
          created_at?: string
          id?: string
          notif_daily_reward?: boolean
          notif_friend_online?: boolean
          notif_level_up?: boolean
          sound_enabled?: boolean
          theme_mode?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      profile_social: {
        Row: {
          activity_status: string
          created_at: string
          dnd: boolean
          id: string
          interests: string[]
          note: string | null
          note_expires_at: string | null
          privacy_discover: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          activity_status?: string
          created_at?: string
          dnd?: boolean
          id?: string
          interests?: string[]
          note?: string | null
          note_expires_at?: string | null
          privacy_discover?: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          activity_status?: string
          created_at?: string
          dnd?: boolean
          id?: string
          interests?: string[]
          note?: string | null
          note_expires_at?: string | null
          privacy_discover?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      public_songs: {
        Row: {
          admin_note: string | null
          ai_check_result: string | null
          artist: string
          cover_url: string | null
          created_at: string
          description: string | null
          duration: number | null
          file_size: number | null
          file_url: string
          id: string
          status: string
          title: string
          updated_at: string
          visibility: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          ai_check_result?: string | null
          artist?: string
          cover_url?: string | null
          created_at?: string
          description?: string | null
          duration?: number | null
          file_size?: number | null
          file_url: string
          id?: string
          status?: string
          title: string
          updated_at?: string
          visibility?: string
          visitor_id: string
        }
        Update: {
          admin_note?: string | null
          ai_check_result?: string | null
          artist?: string
          cover_url?: string | null
          created_at?: string
          description?: string | null
          duration?: number | null
          file_size?: number | null
          file_url?: string
          id?: string
          status?: string
          title?: string
          updated_at?: string
          visibility?: string
          visitor_id?: string
        }
        Relationships: []
      }
      purchase_discount_log: {
        Row: {
          created_at: string
          cut: number
          id: string
          item: string | null
          kind: string
          list_price: number
          paid: number
          pct: number
          source: string
          tier: string | null
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cut: number
          id?: string
          item?: string | null
          kind: string
          list_price: number
          paid: number
          pct: number
          source: string
          tier?: string | null
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          cut?: number
          id?: string
          item?: string | null
          kind?: string
          list_price?: number
          paid?: number
          pct?: number
          source?: string
          tier?: string | null
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      purchase_requests: {
        Row: {
          created_at: string
          kind: string
          ref: string
          result: NonNullable<Json>
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kind: string
          ref: string
          result: NonNullable<Json>
          visitor_id: string
        }
        Update: {
          created_at?: string
          kind?: string
          ref?: string
          result?: NonNullable<Json>
          visitor_id?: string
        }
        Relationships: []
      }
      quest_song_completions: {
        Row: {
          completion_date: string
          created_at: string
          id: string
          seconds_played: number
          song_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          completion_date?: string
          created_at?: string
          id?: string
          seconds_played?: number
          song_id: string
          visitor_id: string
        }
        Update: {
          completion_date?: string
          created_at?: string
          id?: string
          seconds_played?: number
          song_id?: string
          visitor_id?: string
        }
        Relationships: []
      }
      royale_spin_locks: {
        Row: {
          account_key: string
          locked_until: string
        }
        ComputedFields: never
        Insert: {
          account_key: string
          locked_until: string
        }
        Update: {
          account_key?: string
          locked_until?: string
        }
        Relationships: []
      }
      ruangku_luckybox_claims: {
        Row: {
          claim_date: string
          claimed_at: string
          id: string
          reward_label: string | null
          reward_type: string
          reward_value: number
          source: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claim_date: string
          claimed_at?: string
          id?: string
          reward_label?: string | null
          reward_type?: string
          reward_value?: number
          source?: string
          visitor_id: string
        }
        Update: {
          claim_date?: string
          claimed_at?: string
          id?: string
          reward_label?: string | null
          reward_type?: string
          reward_value?: number
          source?: string
          visitor_id?: string
        }
        Relationships: []
      }
      ruangku_mission_claims: {
        Row: {
          claimed_at: string
          id: string
          mission_key: string
          reward_value: number
          visitor_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          id?: string
          mission_key: string
          reward_value?: number
          visitor_id: string
          week_start: string
        }
        Update: {
          claimed_at?: string
          id?: string
          mission_key?: string
          reward_value?: number
          visitor_id?: string
          week_start?: string
        }
        Relationships: []
      }
      scratch_card_claims: {
        Row: {
          claim_date: string
          created_at: string
          id: string
          rarity: string
          reward_label: string
          reward_type: string
          reward_value: number
          visitor_id: string
          voucher_code: string | null
        }
        ComputedFields: never
        Insert: {
          claim_date?: string
          created_at?: string
          id?: string
          rarity?: string
          reward_label?: string
          reward_type: string
          reward_value?: number
          visitor_id: string
          voucher_code?: string | null
        }
        Update: {
          claim_date?: string
          created_at?: string
          id?: string
          rarity?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
          voucher_code?: string | null
        }
        Relationships: []
      }
      scratch_off_cards: {
        Row: {
          created_at: string
          id: string
          is_scratched: boolean
          reward_amount: number | null
          scratched_at: string | null
          source: string | null
          tier: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_scratched?: boolean
          reward_amount?: number | null
          scratched_at?: string | null
          source?: string | null
          tier?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_scratched?: boolean
          reward_amount?: number | null
          scratched_at?: string | null
          source?: string | null
          tier?: string
          visitor_id?: string
        }
        Relationships: []
      }
      seller_applications: {
        Row: {
          admin_note: string | null
          app_number: number
          created_at: string
          description: string
          fee_accepted: boolean
          fee_percent: number
          id: string
          product_photos: string[]
          reason: string
          seen_by_admin_at: string | null
          shop_url: string | null
          status: string
          store_name: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          app_number?: never
          created_at?: string
          description: string
          fee_accepted?: boolean
          fee_percent?: number
          id?: string
          product_photos?: string[]
          reason: string
          seen_by_admin_at?: string | null
          shop_url?: string | null
          status?: string
          store_name: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          admin_note?: string | null
          app_number?: never
          created_at?: string
          description?: string
          fee_accepted?: boolean
          fee_percent?: number
          id?: string
          product_photos?: string[]
          reason?: string
          seen_by_admin_at?: string | null
          shop_url?: string | null
          status?: string
          store_name?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      seller_auto_reply_rules: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          keyword: string
          reply: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          keyword: string
          reply: string
          store_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          keyword?: string
          reply?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_auto_reply_rules_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_bundle_items: {
        Row: {
          bundle_id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          bundle_id: string
          product_id: string
        }
        Update: {
          bundle_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_bundle_items_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "seller_bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_bundle_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "seller_products"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_bundles: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          price: number
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          price: number
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_bundles_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_cart_items: {
        Row: {
          bundle_id: string | null
          created_at: string
          id: string
          order_fields: NonNullable<Json>
          product_id: string
          qty: number
          saved_for_later: boolean
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          bundle_id?: string | null
          created_at?: string
          id?: string
          order_fields?: NonNullable<Json>
          product_id: string
          qty?: number
          saved_for_later?: boolean
          visitor_id: string
        }
        Update: {
          bundle_id?: string | null
          created_at?: string
          id?: string
          order_fields?: NonNullable<Json>
          product_id?: string
          qty?: number
          saved_for_later?: boolean
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_cart_items_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "seller_bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "seller_products"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_chat_labels: {
        Row: {
          created_at: string
          id: string
          name: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          store_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_chat_labels_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_chat_messages: {
        Row: {
          attachment_mime: string | null
          attachment_name: string | null
          attachment_path: string | null
          created_at: string
          deleted_at: string | null
          delivered_at: string | null
          edited_at: string | null
          id: string
          image_url: string | null
          kind: string
          message: string
          order_ref: string | null
          payload: Json | null
          read_at: string | null
          reply_to_id: string | null
          sender: string
          thread_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_mime?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          created_at?: string
          deleted_at?: string | null
          delivered_at?: string | null
          edited_at?: string | null
          id?: string
          image_url?: string | null
          kind?: string
          message?: string
          order_ref?: string | null
          payload?: Json | null
          read_at?: string | null
          reply_to_id?: string | null
          sender: string
          thread_id: string
          visitor_id: string
        }
        Update: {
          attachment_mime?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          created_at?: string
          deleted_at?: string | null
          delivered_at?: string | null
          edited_at?: string | null
          id?: string
          image_url?: string | null
          kind?: string
          message?: string
          order_ref?: string | null
          payload?: Json | null
          read_at?: string | null
          reply_to_id?: string | null
          sender?: string
          thread_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_chat_messages_order_ref_fkey"
            columns: ["order_ref"]
            isOneToOne: false
            referencedRelation: "seller_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_chat_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "seller_chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "seller_chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_chat_notes: {
        Row: {
          created_at: string
          id: string
          note: string
          store_id: string
          thread_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string
          store_id: string
          thread_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string
          store_id?: string
          thread_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_chat_notes_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_chat_notes_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: true
            referencedRelation: "seller_chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_chat_signals: {
        Row: {
          at: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          thread_id: string
        }
        Update: {
          at?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_chat_signals_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: true
            referencedRelation: "seller_chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_chat_threads: {
        Row: {
          buyer_name: string | null
          buyer_unread: number
          buyer_visitor_id: string
          created_at: string
          id: string
          last_message_at: string | null
          last_message_preview: string | null
          last_sender: string | null
          order_id: string | null
          product_id: string | null
          product_title: string
          seller_archived: boolean
          seller_favorite: boolean
          seller_labels: string[]
          seller_manual_unread: boolean
          seller_pinned: boolean
          seller_unread: number
          seller_visitor_id: string
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_name?: string | null
          buyer_unread?: number
          buyer_visitor_id: string
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          last_sender?: string | null
          order_id?: string | null
          product_id?: string | null
          product_title: string
          seller_archived?: boolean
          seller_favorite?: boolean
          seller_labels?: string[]
          seller_manual_unread?: boolean
          seller_pinned?: boolean
          seller_unread?: number
          seller_visitor_id: string
          store_id: string
          updated_at?: string
        }
        Update: {
          buyer_name?: string | null
          buyer_unread?: number
          buyer_visitor_id?: string
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          last_sender?: string | null
          order_id?: string | null
          product_id?: string | null
          product_title?: string
          seller_archived?: boolean
          seller_favorite?: boolean
          seller_labels?: string[]
          seller_manual_unread?: boolean
          seller_pinned?: boolean
          seller_unread?: number
          seller_visitor_id?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_chat_threads_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "seller_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_chat_threads_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "seller_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_chat_threads_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_dispute_messages: {
        Row: {
          created_at: string
          dispute_id: string
          id: string
          image_url: string | null
          message: string
          sender: string
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dispute_id: string
          id?: string
          image_url?: string | null
          message?: string
          sender: string
          visitor_id?: string | null
        }
        Update: {
          created_at?: string
          dispute_id?: string
          id?: string
          image_url?: string | null
          message?: string
          sender?: string
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seller_dispute_messages_dispute_id_fkey"
            columns: ["dispute_id"]
            isOneToOne: false
            referencedRelation: "seller_disputes"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_disputes: {
        Row: {
          admin_note: string | null
          buyer_visitor_id: string
          created_at: string
          dispute_number: number
          id: string
          order_id: string
          reason: string
          resolved_at: string | null
          seller_visitor_id: string
          status: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          buyer_visitor_id: string
          created_at?: string
          dispute_number?: number
          id?: string
          order_id: string
          reason: string
          resolved_at?: string | null
          seller_visitor_id: string
          status?: string
          store_id: string
        }
        Update: {
          admin_note?: string | null
          buyer_visitor_id?: string
          created_at?: string
          dispute_number?: number
          id?: string
          order_id?: string
          reason?: string
          resolved_at?: string | null
          seller_visitor_id?: string
          status?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_disputes_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "seller_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_earnings: {
        Row: {
          created_at: string
          fee: number
          gross: number
          id: string
          net: number
          note: string | null
          order_id: string | null
          store_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fee?: number
          gross?: number
          id?: string
          net?: number
          note?: string | null
          order_id?: string | null
          store_id: string
        }
        Update: {
          created_at?: string
          fee?: number
          gross?: number
          id?: string
          net?: number
          note?: string | null
          order_id?: string | null
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_earnings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_flash_sales: {
        Row: {
          created_at: string
          ends_at: string
          flash_price: number
          flash_stock: number
          id: string
          is_active: boolean
          product_id: string
          sold: number
          starts_at: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          flash_price: number
          flash_stock: number
          id?: string
          is_active?: boolean
          product_id: string
          sold?: number
          starts_at: string
          store_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          flash_price?: number
          flash_stock?: number
          id?: string
          is_active?: boolean
          product_id?: string
          sold?: number
          starts_at?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_flash_sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "seller_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_flash_sales_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_ledger: {
        Row: {
          amount: number
          balance_after: number | null
          balance_before: number | null
          created_at: string
          fee: number
          gross: number
          id: string
          kind: string
          note: string | null
          order_id: string | null
          product_title: string | null
          status: string
          store_id: string
          trx_number: number
        }
        ComputedFields: never
        Insert: {
          amount?: number
          balance_after?: number | null
          balance_before?: number | null
          created_at?: string
          fee?: number
          gross?: number
          id?: string
          kind: string
          note?: string | null
          order_id?: string | null
          product_title?: string | null
          status?: string
          store_id: string
          trx_number?: number
        }
        Update: {
          amount?: number
          balance_after?: number | null
          balance_before?: number | null
          created_at?: string
          fee?: number
          gross?: number
          id?: string
          kind?: string
          note?: string | null
          order_id?: string | null
          product_title?: string | null
          status?: string
          store_id?: string
          trx_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "seller_ledger_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "seller_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_ledger_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_order_messages: {
        Row: {
          created_at: string
          delivered_at: string | null
          id: string
          image_url: string | null
          message: string
          order_id: string
          read_at: string | null
          sender: string
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivered_at?: string | null
          id?: string
          image_url?: string | null
          message: string
          order_id: string
          read_at?: string | null
          sender?: string
          visitor_id?: string | null
        }
        Update: {
          created_at?: string
          delivered_at?: string | null
          id?: string
          image_url?: string | null
          message?: string
          order_id?: string
          read_at?: string | null
          sender?: string
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seller_order_messages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "seller_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_orders: {
        Row: {
          auto_confirm_at: string | null
          bundle_id: string | null
          buyer_address: string | null
          buyer_name: string | null
          buyer_note: string | null
          buyer_phone: string | null
          buyer_visitor_id: string
          checkout_ref: string | null
          completed_at: string | null
          courier: string | null
          created_at: string
          delivery_data: string | null
          discount: number
          escrow_status: string
          flash_sale_id: string | null
          id: string
          order_code: string | null
          order_fields: Json | null
          order_number: number
          paid_at: string | null
          payment_method: string
          price: number
          product_id: string | null
          product_image_url: string | null
          product_title: string
          qty: number
          seller_visitor_id: string | null
          shipped_at: string | null
          shipping_note: string | null
          status: string
          store_id: string
          store_name: string | null
          subtotal: number
          thread_id: string | null
          total: number
          tracking_number: string | null
          updated_at: string
          variant_name: string | null
          voucher_code: string | null
        }
        ComputedFields: never
        Insert: {
          auto_confirm_at?: string | null
          bundle_id?: string | null
          buyer_address?: string | null
          buyer_name?: string | null
          buyer_note?: string | null
          buyer_phone?: string | null
          buyer_visitor_id: string
          checkout_ref?: string | null
          completed_at?: string | null
          courier?: string | null
          created_at?: string
          delivery_data?: string | null
          discount?: number
          escrow_status?: string
          flash_sale_id?: string | null
          id?: string
          order_code?: never
          order_fields?: Json | null
          order_number?: number
          paid_at?: string | null
          payment_method?: string
          price?: number
          product_id?: string | null
          product_image_url?: string | null
          product_title: string
          qty?: number
          seller_visitor_id?: string | null
          shipped_at?: string | null
          shipping_note?: string | null
          status?: string
          store_id: string
          store_name?: string | null
          subtotal?: number
          thread_id?: string | null
          total?: number
          tracking_number?: string | null
          updated_at?: string
          variant_name?: string | null
          voucher_code?: string | null
        }
        Update: {
          auto_confirm_at?: string | null
          bundle_id?: string | null
          buyer_address?: string | null
          buyer_name?: string | null
          buyer_note?: string | null
          buyer_phone?: string | null
          buyer_visitor_id?: string
          checkout_ref?: string | null
          completed_at?: string | null
          courier?: string | null
          created_at?: string
          delivery_data?: string | null
          discount?: number
          escrow_status?: string
          flash_sale_id?: string | null
          id?: string
          order_code?: never
          order_fields?: Json | null
          order_number?: number
          paid_at?: string | null
          payment_method?: string
          price?: number
          product_id?: string | null
          product_image_url?: string | null
          product_title?: string
          qty?: number
          seller_visitor_id?: string | null
          shipped_at?: string | null
          shipping_note?: string | null
          status?: string
          store_id?: string
          store_name?: string | null
          subtotal?: number
          thread_id?: string | null
          total?: number
          tracking_number?: string | null
          updated_at?: string
          variant_name?: string | null
          voucher_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seller_orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_product_events: {
        Row: {
          created_at: string
          day: string
          id: number
          kind: string
          product_id: string | null
          store_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day?: string
          id?: number
          kind: string
          product_id?: string | null
          store_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          day?: string
          id?: number
          kind?: string
          product_id?: string | null
          store_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_product_events_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "seller_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_product_events_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_product_variants: {
        Row: {
          created_at: string
          id: string
          name: string
          price: number
          product_id: string
          stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          price?: number
          product_id: string
          stock?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          price?: number
          product_id?: string
          stock?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "seller_products"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_product_wishlist: {
        Row: {
          created_at: string
          id: string
          product_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_product_wishlist_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "seller_products"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_products: {
        Row: {
          admin_note: string | null
          archived_at: string | null
          cart_count: number
          category: string | null
          created_at: string
          description: string | null
          featured_until: string | null
          has_warranty: boolean
          id: string
          image_url: string | null
          images: string[]
          is_active: boolean
          is_featured: boolean
          low_stock_alerted_at: string | null
          min_stock: number
          order_form: Json | null
          price: number
          product_number: number
          promo_price: number | null
          publish_at: string | null
          rating_avg: number
          rating_count: number
          sold_count: number
          status: string
          stock: number
          store_id: string
          title: string
          unpublish_at: string | null
          updated_at: string
          views: number
          visitor_id: string
          wa_number: string | null
          warranty_duration_unit: string
          warranty_duration_value: number
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          archived_at?: string | null
          cart_count?: number
          category?: string | null
          created_at?: string
          description?: string | null
          featured_until?: string | null
          has_warranty?: boolean
          id?: string
          image_url?: string | null
          images?: string[]
          is_active?: boolean
          is_featured?: boolean
          low_stock_alerted_at?: string | null
          min_stock?: number
          order_form?: Json | null
          price?: number
          product_number?: never
          promo_price?: number | null
          publish_at?: string | null
          rating_avg?: number
          rating_count?: number
          sold_count?: number
          status?: string
          stock?: number
          store_id: string
          title: string
          unpublish_at?: string | null
          updated_at?: string
          views?: number
          visitor_id: string
          wa_number?: string | null
          warranty_duration_unit?: string
          warranty_duration_value?: number
        }
        Update: {
          admin_note?: string | null
          archived_at?: string | null
          cart_count?: number
          category?: string | null
          created_at?: string
          description?: string | null
          featured_until?: string | null
          has_warranty?: boolean
          id?: string
          image_url?: string | null
          images?: string[]
          is_active?: boolean
          is_featured?: boolean
          low_stock_alerted_at?: string | null
          min_stock?: number
          order_form?: Json | null
          price?: number
          product_number?: never
          promo_price?: number | null
          publish_at?: string | null
          rating_avg?: number
          rating_count?: number
          sold_count?: number
          status?: string
          stock?: number
          store_id?: string
          title?: string
          unpublish_at?: string | null
          updated_at?: string
          views?: number
          visitor_id?: string
          wa_number?: string | null
          warranty_duration_unit?: string
          warranty_duration_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "seller_products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_quick_replies: {
        Row: {
          created_at: string
          id: string
          store_id: string
          text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          store_id: string
          text: string
        }
        Update: {
          created_at?: string
          id?: string
          store_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_quick_replies_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_recent_views: {
        Row: {
          id: string
          product_id: string
          viewed_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          product_id: string
          viewed_at?: string
          visitor_id: string
        }
        Update: {
          id?: string
          product_id?: string
          viewed_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_recent_views_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "seller_products"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_reminder_preferences: {
        Row: {
          created_at: string
          dismissed: boolean
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dismissed?: boolean
          updated_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          dismissed?: boolean
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      seller_reports: {
        Row: {
          admin_note: string | null
          created_at: string
          detail: string | null
          id: string
          order_id: string | null
          product_id: string | null
          reason: string
          report_number: number
          status: string
          store_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          detail?: string | null
          id?: string
          order_id?: string | null
          product_id?: string | null
          reason: string
          report_number?: number
          status?: string
          store_id?: string | null
          visitor_id: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          detail?: string | null
          id?: string
          order_id?: string | null
          product_id?: string | null
          reason?: string
          report_number?: number
          status?: string
          store_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      seller_reviews: {
        Row: {
          buyer_name: string | null
          buyer_visitor_id: string
          comment: string | null
          created_at: string
          id: string
          order_id: string
          photo_url: string | null
          product_id: string | null
          product_rating: number
          replied_at: string | null
          seller_reply: string | null
          store_id: string
          store_rating: number
        }
        ComputedFields: never
        Insert: {
          buyer_name?: string | null
          buyer_visitor_id: string
          comment?: string | null
          created_at?: string
          id?: string
          order_id: string
          photo_url?: string | null
          product_id?: string | null
          product_rating: number
          replied_at?: string | null
          seller_reply?: string | null
          store_id: string
          store_rating: number
        }
        Update: {
          buyer_name?: string | null
          buyer_visitor_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          order_id?: string
          photo_url?: string | null
          product_id?: string | null
          product_rating?: number
          replied_at?: string | null
          seller_reply?: string | null
          store_id?: string
          store_rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "seller_reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "seller_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_store_follows: {
        Row: {
          created_at: string
          id: string
          store_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          store_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          store_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_store_follows_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_store_rename_requests: {
        Row: {
          admin_note: string | null
          created_at: string
          decided_at: string | null
          id: string
          new_name: string
          old_name: string
          reason: string | null
          status: string
          store_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          decided_at?: string | null
          id?: string
          new_name: string
          old_name: string
          reason?: string | null
          status?: string
          store_id: string
          visitor_id: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          decided_at?: string | null
          id?: string
          new_name?: string
          old_name?: string
          reason?: string | null
          status?: string
          store_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_store_rename_requests_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_stores: {
        Row: {
          application_id: string | null
          auto_reply_enabled: boolean
          auto_reply_text: string | null
          avatar_url: string | null
          balance: number
          banner_url: string | null
          closed_note: string | null
          created_at: string
          description: string | null
          fee_percent: number
          free_rename_used: boolean
          hours: Json | null
          id: string
          is_active: boolean
          is_open: boolean
          is_verified: boolean
          open_hours: string | null
          rating: number
          rating_count: number
          shop_url: string | null
          store_name: string
          store_number: number
          total_sales: number
          updated_at: string
          verification_note: string | null
          verification_requested_at: string | null
          verification_status: string
          visitor_id: string
          wa_number: string | null
        }
        ComputedFields: never
        Insert: {
          application_id?: string | null
          auto_reply_enabled?: boolean
          auto_reply_text?: string | null
          avatar_url?: string | null
          balance?: number
          banner_url?: string | null
          closed_note?: string | null
          created_at?: string
          description?: string | null
          fee_percent?: number
          free_rename_used?: boolean
          hours?: Json | null
          id?: string
          is_active?: boolean
          is_open?: boolean
          is_verified?: boolean
          open_hours?: string | null
          rating?: number
          rating_count?: number
          shop_url?: string | null
          store_name: string
          store_number?: never
          total_sales?: number
          updated_at?: string
          verification_note?: string | null
          verification_requested_at?: string | null
          verification_status?: string
          visitor_id: string
          wa_number?: string | null
        }
        Update: {
          application_id?: string | null
          auto_reply_enabled?: boolean
          auto_reply_text?: string | null
          avatar_url?: string | null
          balance?: number
          banner_url?: string | null
          closed_note?: string | null
          created_at?: string
          description?: string | null
          fee_percent?: number
          free_rename_used?: boolean
          hours?: Json | null
          id?: string
          is_active?: boolean
          is_open?: boolean
          is_verified?: boolean
          open_hours?: string | null
          rating?: number
          rating_count?: number
          shop_url?: string | null
          store_name?: string
          store_number?: never
          total_sales?: number
          updated_at?: string
          verification_note?: string | null
          verification_requested_at?: string | null
          verification_status?: string
          visitor_id?: string
          wa_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seller_stores_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "seller_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_voucher_uses: {
        Row: {
          buyer_visitor_id: string
          created_at: string
          discount: number
          id: string
          order_ids: string[] | null
          voucher_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_visitor_id: string
          created_at?: string
          discount?: number
          id?: string
          order_ids?: string[] | null
          voucher_id: string
        }
        Update: {
          buyer_visitor_id?: string
          created_at?: string
          discount?: number
          id?: string
          order_ids?: string[] | null
          voucher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_voucher_uses_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "seller_vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_vouchers: {
        Row: {
          code: string
          created_at: string
          discount_type: string
          discount_value: number
          ends_at: string
          id: string
          is_active: boolean
          max_discount: number | null
          min_purchase: number
          name: string
          per_buyer_limit: number
          product_ids: string[] | null
          starts_at: string
          store_id: string
          updated_at: string
          usage_limit: number | null
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          discount_type: string
          discount_value: number
          ends_at: string
          id?: string
          is_active?: boolean
          max_discount?: number | null
          min_purchase?: number
          name: string
          per_buyer_limit?: number
          product_ids?: string[] | null
          starts_at?: string
          store_id: string
          updated_at?: string
          usage_limit?: number | null
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          ends_at?: string
          id?: string
          is_active?: boolean
          max_discount?: number | null
          min_purchase?: number
          name?: string
          per_buyer_limit?: number
          product_ids?: string[] | null
          starts_at?: string
          store_id?: string
          updated_at?: string
          usage_limit?: number | null
          used_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "seller_vouchers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_withdrawals: {
        Row: {
          account_name: string
          account_number: string
          admin_note: string | null
          amount: number
          created_at: string
          id: string
          method: string
          processed_at: string | null
          status: string
          store_id: string
          visitor_id: string
          wd_number: number
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_number: string
          admin_note?: string | null
          amount: number
          created_at?: string
          id?: string
          method: string
          processed_at?: string | null
          status?: string
          store_id: string
          visitor_id: string
          wd_number?: never
        }
        Update: {
          account_name?: string
          account_number?: string
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          method?: string
          processed_at?: string | null
          status?: string
          store_id?: string
          visitor_id?: string
          wd_number?: never
        }
        Relationships: [
          {
            foreignKeyName: "seller_withdrawals_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "seller_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      server_luck_boosters: {
        Row: {
          active_tier: number
          active_until: string | null
          created_at: string
          highest_tier_owned: number
          id: string
          total_purchases: number
          total_spent: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          active_tier?: number
          active_until?: string | null
          created_at?: string
          highest_tier_owned?: number
          id?: string
          total_purchases?: number
          total_spent?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          active_tier?: number
          active_until?: string | null
          created_at?: string
          highest_tier_owned?: number
          id?: string
          total_purchases?: number
          total_spent?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      server_luck_history: {
        Row: {
          created_at: string
          duration_hours: number
          id: string
          payment_source: string
          price: number
          tier: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_hours: number
          id?: string
          payment_source?: string
          price: number
          tier: number
          visitor_id: string
        }
        Update: {
          created_at?: string
          duration_hours?: number
          id?: string
          payment_source?: string
          price?: number
          tier?: number
          visitor_id?: string
        }
        Relationships: []
      }
      slot_machine_history: {
        Row: {
          cost_credits: number
          created_at: string
          id: string
          payout_label: string
          payout_type: string
          payout_value: number
          reels: string[]
          visitor_id: string
          voucher_code: string | null
        }
        ComputedFields: never
        Insert: {
          cost_credits?: number
          created_at?: string
          id?: string
          payout_label?: string
          payout_type?: string
          payout_value?: number
          reels: string[]
          visitor_id: string
          voucher_code?: string | null
        }
        Update: {
          cost_credits?: number
          created_at?: string
          id?: string
          payout_label?: string
          payout_type?: string
          payout_value?: number
          reels?: string[]
          visitor_id?: string
          voucher_code?: string | null
        }
        Relationships: []
      }
      social_links: {
        Row: {
          color_from: string
          color_to: string
          created_at: string
          icon_url: string | null
          id: string
          is_active: boolean
          label: string
          platform: string
          sort_order: number
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          color_from?: string
          color_to?: string
          created_at?: string
          icon_url?: string | null
          id?: string
          is_active?: boolean
          label: string
          platform: string
          sort_order?: number
          updated_at?: string
          url: string
        }
        Update: {
          color_from?: string
          color_to?: string
          created_at?: string
          icon_url?: string | null
          id?: string
          is_active?: boolean
          label?: string
          platform?: string
          sort_order?: number
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      song_comment_reactions: {
        Row: {
          comment_id: string
          created_at: string
          emoji: string
          id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          emoji?: string
          id?: string
          visitor_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          emoji?: string
          id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "song_comment_reactions_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "song_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      song_comments: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          edited: boolean
          id: string
          message: string
          song_id: string
          song_type: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          edited?: boolean
          id?: string
          message: string
          song_id: string
          song_type?: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          edited?: boolean
          id?: string
          message?: string
          song_id?: string
          song_type?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      song_listening_log: {
        Row: {
          id: string
          listened_at: string
          seconds: number
          song_artist: string | null
          song_id: string
          song_title: string | null
          song_type: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          listened_at?: string
          seconds?: number
          song_artist?: string | null
          song_id: string
          song_title?: string | null
          song_type?: string
          visitor_id: string
        }
        Update: {
          id?: string
          listened_at?: string
          seconds?: number
          song_artist?: string | null
          song_id?: string
          song_title?: string | null
          song_type?: string
          visitor_id?: string
        }
        Relationships: []
      }
      song_lyrics: {
        Row: {
          created_at: string
          id: string
          line_order: number
          song_id: string
          text: string
          time_seconds: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_order?: number
          song_id: string
          text?: string
          time_seconds?: number
        }
        Update: {
          created_at?: string
          id?: string
          line_order?: number
          song_id?: string
          text?: string
          time_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "song_lyrics_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "playlist_songs"
            referencedColumns: ["id"]
          },
        ]
      }
      song_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          song_id: string
          song_type: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          song_id: string
          song_type?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          song_id?: string
          song_type?: string
          visitor_id?: string
        }
        Relationships: []
      }
      spin_wheel_history: {
        Row: {
          cost_coins: number
          created_at: string
          id: string
          rarity: string
          reward_label: string
          reward_type: string
          reward_value: number
          spin_date: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_coins?: number
          created_at?: string
          id?: string
          rarity?: string
          reward_label?: string
          reward_type: string
          reward_value?: number
          spin_date?: string
          visitor_id: string
        }
        Update: {
          cost_coins?: number
          created_at?: string
          id?: string
          rarity?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          spin_date?: string
          visitor_id?: string
        }
        Relationships: []
      }
      sponsor_history: {
        Row: {
          action: string
          amount: number | null
          created_at: string
          details: string | null
          id: string
          new_expires_at: string | null
          old_expires_at: string | null
          sponsor_id: string
        }
        ComputedFields: never
        Insert: {
          action?: string
          amount?: number | null
          created_at?: string
          details?: string | null
          id?: string
          new_expires_at?: string | null
          old_expires_at?: string | null
          sponsor_id: string
        }
        Update: {
          action?: string
          amount?: number | null
          created_at?: string
          details?: string | null
          id?: string
          new_expires_at?: string | null
          old_expires_at?: string | null
          sponsor_id?: string
        }
        Relationships: []
      }
      sponsor_images: {
        Row: {
          created_at: string
          id: string
          image_order: number
          image_url: string
          sponsor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_order?: number
          image_url: string
          sponsor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_order?: number
          image_url?: string
          sponsor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sponsor_images_sponsor_id_fkey"
            columns: ["sponsor_id"]
            isOneToOne: false
            referencedRelation: "sponsors"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsors: {
        Row: {
          category: string
          created_at: string
          custom_note: string | null
          description: string | null
          duration_type: string
          duration_value: number
          expires_at: string | null
          facebook: string | null
          has_warranty: boolean
          id: string
          image_url: string | null
          instagram: string | null
          is_active: boolean
          price: number
          seller_contact: string
          seller_name: string
          sponsor_number: number
          starts_at: string
          stock: number
          threads: string | null
          tiktok: string | null
          title: string
          twitter: string | null
          updated_at: string
          view_count: number
          wa_number: string | null
          warranty_duration_type: string
          warranty_duration_value: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          custom_note?: string | null
          description?: string | null
          duration_type?: string
          duration_value?: number
          expires_at?: string | null
          facebook?: string | null
          has_warranty?: boolean
          id?: string
          image_url?: string | null
          instagram?: string | null
          is_active?: boolean
          price?: number
          seller_contact?: string
          seller_name?: string
          sponsor_number?: number
          starts_at?: string
          stock?: number
          threads?: string | null
          tiktok?: string | null
          title: string
          twitter?: string | null
          updated_at?: string
          view_count?: number
          wa_number?: string | null
          warranty_duration_type?: string
          warranty_duration_value?: number
        }
        Update: {
          category?: string
          created_at?: string
          custom_note?: string | null
          description?: string | null
          duration_type?: string
          duration_value?: number
          expires_at?: string | null
          facebook?: string | null
          has_warranty?: boolean
          id?: string
          image_url?: string | null
          instagram?: string | null
          is_active?: boolean
          price?: number
          seller_contact?: string
          seller_name?: string
          sponsor_number?: number
          starts_at?: string
          stock?: number
          threads?: string | null
          tiktok?: string | null
          title?: string
          twitter?: string | null
          updated_at?: string
          view_count?: number
          wa_number?: string | null
          warranty_duration_type?: string
          warranty_duration_value?: number
        }
        Relationships: []
      }
      storage_packages: {
        Row: {
          created_at: string
          duration_days: number
          id: string
          is_active: boolean
          is_best_value: boolean
          is_recommended: boolean
          name: string
          price: number
          sort_order: number
          storage_mb: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_days?: number
          id?: string
          is_active?: boolean
          is_best_value?: boolean
          is_recommended?: boolean
          name?: string
          price?: number
          sort_order?: number
          storage_mb?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          duration_days?: number
          id?: string
          is_active?: boolean
          is_best_value?: boolean
          is_recommended?: boolean
          name?: string
          price?: number
          sort_order?: number
          storage_mb?: number
          updated_at?: string
        }
        Relationships: []
      }
      store_flash_sales: {
        Row: {
          access_mode: string
          created_at: string
          discount_percent: number | null
          ends_at: string
          flash_price: number | null
          id: string
          is_active: boolean
          mode: Database["public"]["Enums"]["flash_sale_mode"]
          product_id: string
          quota: number
          sold: number
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_mode?: string
          created_at?: string
          discount_percent?: number | null
          ends_at: string
          flash_price?: number | null
          id?: string
          is_active?: boolean
          mode?: Database["public"]["Enums"]["flash_sale_mode"]
          product_id: string
          quota?: number
          sold?: number
          starts_at?: string
          updated_at?: string
        }
        Update: {
          access_mode?: string
          created_at?: string
          discount_percent?: number | null
          ends_at?: string
          flash_price?: number | null
          id?: string
          is_active?: boolean
          mode?: Database["public"]["Enums"]["flash_sale_mode"]
          product_id?: string
          quota?: number
          sold?: number
          starts_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_flash_sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_followers: {
        Row: {
          created_at: string
          id: string
          user_balance_id: string
          username: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_balance_id: string
          username?: string | null
          visitor_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          user_balance_id?: string
          username?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      store_member_benefit_grants: {
        Row: {
          created_at: string
          id: string
          items: NonNullable<Json>
          kind: string
          period_key: string
          summary: string
          tier: string
          user_balance_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          kind: string
          period_key: string
          summary: string
          tier?: string
          user_balance_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          kind?: string
          period_key?: string
          summary?: string
          tier?: string
          user_balance_id?: string
          visitor_id?: string
        }
        Relationships: []
      }
      store_member_gifts: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          item_code: string | null
          kind: string
          quantity: number
          recipient_id: string
          recipient_username: string
          request_ref: string
          status: string
          trx_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          id?: string
          item_code?: string | null
          kind: string
          quantity: number
          recipient_id: string
          recipient_username: string
          request_ref: string
          status?: string
          trx_id?: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          item_code?: string | null
          kind?: string
          quantity?: number
          recipient_id?: string
          recipient_username?: string
          request_ref?: string
          status?: string
          trx_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_member_gifts_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "user_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_member_gifts_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "user_balances_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_member_gifts_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "user_balances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_member_gifts_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "user_balances_public"
            referencedColumns: ["id"]
          },
        ]
      }
      store_member_perks: {
        Row: {
          created_at: string
          expires_at: string
          granted: number
          id: string
          kind: string
          period_key: string
          used: number
          user_balance_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          granted: number
          id?: string
          kind: string
          period_key: string
          used?: number
          user_balance_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          granted?: number
          id?: string
          kind?: string
          period_key?: string
          used?: number
          user_balance_id?: string
        }
        Relationships: []
      }
      store_premium_plans: {
        Row: {
          created_at: string
          description: string | null
          duration_days: number
          id: string
          is_active: boolean
          name: string
          price: number
          sort_order: number
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          duration_days: number
          id?: string
          is_active?: boolean
          name: string
          price: number
          sort_order?: number
          tier?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_days?: number
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      store_premium_subscriptions: {
        Row: {
          buyer_balance_id: string | null
          created_at: string
          discount_applied: number | null
          duration_days: number
          ended_at: string | null
          ended_reason: string | null
          expires_at: string
          gifted_by_balance_id: string | null
          gifted_by_name: string | null
          id: string
          is_active: boolean
          list_price: number | null
          lock_reason: string | null
          locked_until: string | null
          plan_id: string | null
          plan_name: string
          price_paid: number
          purchase_ref: string | null
          quantity: number
          recipient_username: string | null
          starts_at: string
          tier: string
          trx_id: string | null
          user_balance_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_balance_id?: string | null
          created_at?: string
          discount_applied?: number | null
          duration_days: number
          ended_at?: string | null
          ended_reason?: string | null
          expires_at: string
          gifted_by_balance_id?: string | null
          gifted_by_name?: string | null
          id?: string
          is_active?: boolean
          list_price?: number | null
          lock_reason?: string | null
          locked_until?: string | null
          plan_id?: string | null
          plan_name: string
          price_paid: number
          purchase_ref?: string | null
          quantity?: number
          recipient_username?: string | null
          starts_at?: string
          tier?: string
          trx_id?: string | null
          user_balance_id?: string | null
          visitor_id: string
        }
        Update: {
          buyer_balance_id?: string | null
          created_at?: string
          discount_applied?: number | null
          duration_days?: number
          ended_at?: string | null
          ended_reason?: string | null
          expires_at?: string
          gifted_by_balance_id?: string | null
          gifted_by_name?: string | null
          id?: string
          is_active?: boolean
          list_price?: number | null
          lock_reason?: string | null
          locked_until?: string | null
          plan_id?: string | null
          plan_name?: string
          price_paid?: number
          purchase_ref?: string | null
          quantity?: number
          recipient_username?: string | null
          starts_at?: string
          tier?: string
          trx_id?: string | null
          user_balance_id?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_premium_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "store_premium_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      store_premium_voucher_claims: {
        Row: {
          claim_date: string
          claim_type: string
          created_at: string
          id: string
          reward_summary: string | null
          user_balance_id: string | null
          visitor_id: string
          voucher_code: string
        }
        ComputedFields: never
        Insert: {
          claim_date: string
          claim_type?: string
          created_at?: string
          id?: string
          reward_summary?: string | null
          user_balance_id?: string | null
          visitor_id: string
          voucher_code: string
        }
        Update: {
          claim_date?: string
          claim_type?: string
          created_at?: string
          id?: string
          reward_summary?: string | null
          user_balance_id?: string | null
          visitor_id?: string
          voucher_code?: string
        }
        Relationships: []
      }
      store_referral_codes: {
        Row: {
          code: string
          created_at: string
          id: string
          total_reward: number
          user_balance_id: string
          uses_count: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          total_reward?: number
          user_balance_id: string
          uses_count?: number
          visitor_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          total_reward?: number
          user_balance_id?: string
          uses_count?: number
          visitor_id?: string
        }
        Relationships: []
      }
      store_referral_uses: {
        Row: {
          code: string
          created_at: string
          id: string
          referred_balance_id: string
          referred_visitor_id: string
          referrer_balance_id: string
          reward_amount: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          referred_balance_id: string
          referred_visitor_id: string
          referrer_balance_id: string
          reward_amount?: number
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          referred_balance_id?: string
          referred_visitor_id?: string
          referrer_balance_id?: string
          reward_amount?: number
        }
        Relationships: []
      }
      streak_achievement_log: {
        Row: {
          achievement_id: string
          id: string
          unlocked_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          id?: string
          unlocked_at?: string
          visitor_id: string
        }
        Update: {
          achievement_id?: string
          id?: string
          unlocked_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      streak_active_boosters: {
        Row: {
          booster_type: string
          created_at: string
          expires_at: string
          id: string
          metadata: NonNullable<Json>
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          booster_type: string
          created_at?: string
          expires_at: string
          id?: string
          metadata?: NonNullable<Json>
          visitor_id: string
        }
        Update: {
          booster_type?: string
          created_at?: string
          expires_at?: string
          id?: string
          metadata?: NonNullable<Json>
          visitor_id?: string
        }
        Relationships: []
      }
      streak_auction_bids: {
        Row: {
          auction_id: string
          bid_amount: number
          created_at: string
          currency: string
          display_name: string
          id: string
          is_winner: boolean
          refunded: boolean
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          auction_id: string
          bid_amount: number
          created_at?: string
          currency?: string
          display_name?: string
          id?: string
          is_winner?: boolean
          refunded?: boolean
          visitor_id: string
        }
        Update: {
          auction_id?: string
          bid_amount?: number
          created_at?: string
          currency?: string
          display_name?: string
          id?: string
          is_winner?: boolean
          refunded?: boolean
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_auction_bids_auction_id_fkey"
            columns: ["auction_id"]
            isOneToOne: false
            referencedRelation: "streak_auctions"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_auctions: {
        Row: {
          bid_currency: string
          created_at: string
          current_bid: number
          current_winner_name: string | null
          current_winner_visitor_id: string | null
          description: string
          ends_at: string
          icon: string
          id: string
          is_active: boolean
          min_increment: number
          name: string
          rarity: string
          reward_label: string
          reward_type: string
          reward_value: number
          starting_bid: number
          starts_at: string
          status: string
          total_bids: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bid_currency?: string
          created_at?: string
          current_bid?: number
          current_winner_name?: string | null
          current_winner_visitor_id?: string | null
          description?: string
          ends_at: string
          icon?: string
          id?: string
          is_active?: boolean
          min_increment?: number
          name: string
          rarity?: string
          reward_label?: string
          reward_type: string
          reward_value: number
          starting_bid?: number
          starts_at?: string
          status?: string
          total_bids?: number
          updated_at?: string
        }
        Update: {
          bid_currency?: string
          created_at?: string
          current_bid?: number
          current_winner_name?: string | null
          current_winner_visitor_id?: string | null
          description?: string
          ends_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          min_increment?: number
          name?: string
          rarity?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          starting_bid?: number
          starts_at?: string
          status?: string
          total_bids?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_auto_saver_subs: {
        Row: {
          auto_freeze_per_week: number
          created_at: string
          duration_days: number
          expires_at: string
          freezes_used_this_week: number
          id: string
          is_active: boolean
          price_idr: number
          restore_per_week: number
          restores_used_this_week: number
          tier: string
          visitor_id: string
          week_reset_at: string
        }
        ComputedFields: never
        Insert: {
          auto_freeze_per_week?: number
          created_at?: string
          duration_days: number
          expires_at: string
          freezes_used_this_week?: number
          id?: string
          is_active?: boolean
          price_idr: number
          restore_per_week?: number
          restores_used_this_week?: number
          tier: string
          visitor_id: string
          week_reset_at?: string
        }
        Update: {
          auto_freeze_per_week?: number
          created_at?: string
          duration_days?: number
          expires_at?: string
          freezes_used_this_week?: number
          id?: string
          is_active?: boolean
          price_idr?: number
          restore_per_week?: number
          restores_used_this_week?: number
          tier?: string
          visitor_id?: string
          week_reset_at?: string
        }
        Relationships: []
      }
      streak_avatar_stages: {
        Row: {
          color_from: string
          color_to: string
          created_at: string
          emoji: string
          id: string
          is_active: boolean
          min_streak: number
          stage_name: string
        }
        ComputedFields: never
        Insert: {
          color_from?: string
          color_to?: string
          created_at?: string
          emoji?: string
          id?: string
          is_active?: boolean
          min_streak: number
          stage_name: string
        }
        Update: {
          color_from?: string
          color_to?: string
          created_at?: string
          emoji?: string
          id?: string
          is_active?: boolean
          min_streak?: number
          stage_name?: string
        }
        Relationships: []
      }
      streak_battle_pass_progress: {
        Row: {
          claimed_free_tiers: number[]
          claimed_premium_tiers: number[]
          created_at: string
          id: string
          is_premium: boolean
          premium_payment_method: string
          premium_purchased_at: string | null
          season_id: string
          total_spent_coins: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_free_tiers?: number[]
          claimed_premium_tiers?: number[]
          created_at?: string
          id?: string
          is_premium?: boolean
          premium_payment_method?: string
          premium_purchased_at?: string | null
          season_id: string
          total_spent_coins?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          claimed_free_tiers?: number[]
          claimed_premium_tiers?: number[]
          created_at?: string
          id?: string
          is_premium?: boolean
          premium_payment_method?: string
          premium_purchased_at?: string | null
          season_id?: string
          total_spent_coins?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_battle_pass_progress_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "streak_battle_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_battle_pass_seasons: {
        Row: {
          created_at: string
          description: string | null
          ends_at: string
          id: string
          is_active: boolean
          name: string
          premium_cost_coins: number
          premium_cost_gems: number
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          ends_at?: string
          id?: string
          is_active?: boolean
          name: string
          premium_cost_coins?: number
          premium_cost_gems?: number
          starts_at?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          ends_at?: string
          id?: string
          is_active?: boolean
          name?: string
          premium_cost_coins?: number
          premium_cost_gems?: number
          starts_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      streak_battle_pass_tiers: {
        Row: {
          created_at: string
          free_reward_icon: string
          free_reward_label: string
          free_reward_type: string
          free_reward_value: number
          id: string
          premium_reward_icon: string
          premium_reward_label: string
          premium_reward_type: string
          premium_reward_value: number
          required_spent_coins: number
          season_id: string
          tier_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          free_reward_icon?: string
          free_reward_label?: string
          free_reward_type?: string
          free_reward_value?: number
          id?: string
          premium_reward_icon?: string
          premium_reward_label?: string
          premium_reward_type?: string
          premium_reward_value?: number
          required_spent_coins?: number
          season_id: string
          tier_number: number
        }
        Update: {
          created_at?: string
          free_reward_icon?: string
          free_reward_label?: string
          free_reward_type?: string
          free_reward_value?: number
          id?: string
          premium_reward_icon?: string
          premium_reward_label?: string
          premium_reward_type?: string
          premium_reward_value?: number
          required_spent_coins?: number
          season_id?: string
          tier_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "streak_battle_pass_tiers_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "streak_battle_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_battles: {
        Row: {
          bet_gems: number
          challenger_id: string
          challenger_score: number
          created_at: string
          expires_at: string
          id: string
          opponent_id: string | null
          opponent_score: number
          prize_gems: number
          resolved_at: string | null
          status: string
          updated_at: string
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          bet_gems?: number
          challenger_id: string
          challenger_score?: number
          created_at?: string
          expires_at?: string
          id?: string
          opponent_id?: string | null
          opponent_score?: number
          prize_gems?: number
          resolved_at?: string | null
          status?: string
          updated_at?: string
          winner_id?: string | null
        }
        Update: {
          bet_gems?: number
          challenger_id?: string
          challenger_score?: number
          created_at?: string
          expires_at?: string
          id?: string
          opponent_id?: string | null
          opponent_score?: number
          prize_gems?: number
          resolved_at?: string | null
          status?: string
          updated_at?: string
          winner_id?: string | null
        }
        Relationships: []
      }
      streak_boost_squad_subs: {
        Row: {
          created_at: string
          duration_days: number
          expires_at: string
          id: string
          is_active: boolean
          multiplier: number
          price_idr: number
          tier: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_days: number
          expires_at: string
          id?: string
          is_active?: boolean
          multiplier?: number
          price_idr: number
          tier: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          duration_days?: number
          expires_at?: string
          id?: string
          is_active?: boolean
          multiplier?: number
          price_idr?: number
          tier?: string
          visitor_id?: string
        }
        Relationships: []
      }
      streak_boss_raid_attacks: {
        Row: {
          attack_count: number
          coins_spent: number
          created_at: string
          damage_dealt: number
          display_name: string
          id: string
          raid_id: string
          total_damage: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          attack_count?: number
          coins_spent?: number
          created_at?: string
          damage_dealt?: number
          display_name?: string
          id?: string
          raid_id: string
          total_damage?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          attack_count?: number
          coins_spent?: number
          created_at?: string
          damage_dealt?: number
          display_name?: string
          id?: string
          raid_id?: string
          total_damage?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_boss_raid_attacks_raid_id_fkey"
            columns: ["raid_id"]
            isOneToOne: false
            referencedRelation: "streak_boss_raids"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_boss_raid_rewards: {
        Row: {
          claimed_at: string
          contribution_pct: number | null
          id: string
          raid_id: string
          rank_position: number | null
          reward_coins: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          contribution_pct?: number | null
          id?: string
          raid_id: string
          rank_position?: number | null
          reward_coins?: number
          visitor_id: string
        }
        Update: {
          claimed_at?: string
          contribution_pct?: number | null
          id?: string
          raid_id?: string
          rank_position?: number | null
          reward_coins?: number
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_boss_raid_rewards_raid_id_fkey"
            columns: ["raid_id"]
            isOneToOne: false
            referencedRelation: "streak_boss_raids"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_boss_raids: {
        Row: {
          attack_cost_coins: number
          boss_description: string
          boss_emoji: string
          boss_image_url: string | null
          boss_name: string
          created_at: string
          current_hp: number
          damage_per_attack: number
          ends_at: string
          id: string
          is_active: boolean
          participation_reward: number
          starts_at: string
          status: string
          total_hp: number
          updated_at: string
          victory_reward_pool: number
        }
        ComputedFields: never
        Insert: {
          attack_cost_coins?: number
          boss_description?: string
          boss_emoji?: string
          boss_image_url?: string | null
          boss_name: string
          created_at?: string
          current_hp?: number
          damage_per_attack?: number
          ends_at?: string
          id?: string
          is_active?: boolean
          participation_reward?: number
          starts_at?: string
          status?: string
          total_hp?: number
          updated_at?: string
          victory_reward_pool?: number
        }
        Update: {
          attack_cost_coins?: number
          boss_description?: string
          boss_emoji?: string
          boss_image_url?: string | null
          boss_name?: string
          created_at?: string
          current_hp?: number
          damage_per_attack?: number
          ends_at?: string
          id?: string
          is_active?: boolean
          participation_reward?: number
          starts_at?: string
          status?: string
          total_hp?: number
          updated_at?: string
          victory_reward_pool?: number
        }
        Relationships: []
      }
      streak_coin_packages: {
        Row: {
          coins: number
          created_at: string
          id: string
          is_active: boolean
          name: string
          price: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coins?: number
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          coins?: number
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_community_boss_attacks: {
        Row: {
          boss_id: string
          cost_paid: number
          created_at: string
          damage_dealt: number
          id: string
          is_killing_blow: boolean
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          boss_id: string
          cost_paid?: number
          created_at?: string
          damage_dealt?: number
          id?: string
          is_killing_blow?: boolean
          visitor_id: string
        }
        Update: {
          boss_id?: string
          cost_paid?: number
          created_at?: string
          damage_dealt?: number
          id?: string
          is_killing_blow?: boolean
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_community_boss_attacks_boss_id_fkey"
            columns: ["boss_id"]
            isOneToOne: false
            referencedRelation: "streak_community_bosses"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_community_bosses: {
        Row: {
          attack_cost_coins: number
          attack_damage_max: number
          attack_damage_min: number
          created_at: string
          current_hp: number
          description: string
          ends_at: string
          icon: string
          id: string
          is_active: boolean
          is_defeated: boolean
          max_hp: number
          name: string
          reward_coins: number
          reward_gems: number
          reward_label: string
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attack_cost_coins?: number
          attack_damage_max?: number
          attack_damage_min?: number
          created_at?: string
          current_hp?: number
          description?: string
          ends_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          is_defeated?: boolean
          max_hp?: number
          name: string
          reward_coins?: number
          reward_gems?: number
          reward_label?: string
          starts_at?: string
          updated_at?: string
        }
        Update: {
          attack_cost_coins?: number
          attack_damage_max?: number
          attack_damage_min?: number
          created_at?: string
          current_hp?: number
          description?: string
          ends_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          is_defeated?: boolean
          max_hp?: number
          name?: string
          reward_coins?: number
          reward_gems?: number
          reward_label?: string
          starts_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      streak_daily_mystery_boxes: {
        Row: {
          cost_coins: number
          cost_gems: number
          created_at: string
          daily_limit: number
          description: string
          icon: string
          id: string
          is_active: boolean
          is_free: boolean
          name: string
          rarity: string
          reward_pool: NonNullable<Json>
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_coins?: number
          cost_gems?: number
          created_at?: string
          daily_limit?: number
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          is_free?: boolean
          name: string
          rarity?: string
          reward_pool?: NonNullable<Json>
          sort_order?: number
          updated_at?: string
        }
        Update: {
          cost_coins?: number
          cost_gems?: number
          created_at?: string
          daily_limit?: number
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          is_free?: boolean
          name?: string
          rarity?: string
          reward_pool?: NonNullable<Json>
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_daily_mystery_claims: {
        Row: {
          box_id: string
          claim_date: string
          cost_paid: number
          created_at: string
          id: string
          payment_method: string
          rarity: string
          reward_label: string
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          box_id: string
          claim_date?: string
          cost_paid?: number
          created_at?: string
          id?: string
          payment_method?: string
          rarity?: string
          reward_label?: string
          reward_type: string
          reward_value?: number
          visitor_id: string
        }
        Update: {
          box_id?: string
          claim_date?: string
          cost_paid?: number
          created_at?: string
          id?: string
          payment_method?: string
          rarity?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_daily_mystery_claims_box_id_fkey"
            columns: ["box_id"]
            isOneToOne: false
            referencedRelation: "streak_daily_mystery_boxes"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_diamond_elite_subs: {
        Row: {
          cashback_percent: number
          created_at: string
          duration_days: number
          expires_at: string
          id: string
          is_active: boolean
          price_idr: number
          tier: string
          total_cashback_earned: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cashback_percent?: number
          created_at?: string
          duration_days?: number
          expires_at: string
          id?: string
          is_active?: boolean
          price_idr: number
          tier?: string
          total_cashback_earned?: number
          visitor_id: string
        }
        Update: {
          cashback_percent?: number
          created_at?: string
          duration_days?: number
          expires_at?: string
          id?: string
          is_active?: boolean
          price_idr?: number
          tier?: string
          total_cashback_earned?: number
          visitor_id?: string
        }
        Relationships: []
      }
      streak_discount_vouchers: {
        Row: {
          code: string
          created_at: string
          discount_amount: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          discount_amount?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          discount_amount?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          used_count?: number
        }
        Relationships: []
      }
      streak_event_calendar: {
        Row: {
          bonus_value: number
          color_theme: string
          created_at: string
          day_of_week: number
          event_description: string
          event_icon: string
          event_name: string
          event_type: string
          id: string
          is_active: boolean
          multiplier: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bonus_value?: number
          color_theme?: string
          created_at?: string
          day_of_week: number
          event_description?: string
          event_icon?: string
          event_name: string
          event_type?: string
          id?: string
          is_active?: boolean
          multiplier?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          bonus_value?: number
          color_theme?: string
          created_at?: string
          day_of_week?: number
          event_description?: string
          event_icon?: string
          event_name?: string
          event_type?: string
          id?: string
          is_active?: boolean
          multiplier?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_expiry_reminders: {
        Row: {
          id: string
          kind: string
          sent_at: string
          until_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: string
          sent_at?: string
          until_at: string
          visitor_id: string
        }
        Update: {
          id?: string
          kind?: string
          sent_at?: string
          until_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      streak_flash_deals: {
        Row: {
          badge: string | null
          cost_gems: number
          created_at: string
          daily_limit: number
          description: string
          discount_pct: number
          gradient: string
          icon: string
          id: string
          is_active: boolean
          name: string
          original_cost: number
          requires_premium: boolean
          reward_type: string
          reward_value: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          cost_gems?: number
          created_at?: string
          daily_limit?: number
          description?: string
          discount_pct?: number
          gradient?: string
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          original_cost?: number
          requires_premium?: boolean
          reward_type: string
          reward_value?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          badge?: string | null
          cost_gems?: number
          created_at?: string
          daily_limit?: number
          description?: string
          discount_pct?: number
          gradient?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          original_cost?: number
          requires_premium?: boolean
          reward_type?: string
          reward_value?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_flash_sale_purchases: {
        Row: {
          amount_paid: number
          created_at: string
          currency: string
          deal_id: string
          id: string
          purchase_date: string
          reward_payload: NonNullable<Json>
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paid: number
          created_at?: string
          currency: string
          deal_id: string
          id?: string
          purchase_date?: string
          reward_payload?: NonNullable<Json>
          visitor_id: string
        }
        Update: {
          amount_paid?: number
          created_at?: string
          currency?: string
          deal_id?: string
          id?: string
          purchase_date?: string
          reward_payload?: NonNullable<Json>
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_flash_sale_purchases_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "streak_flash_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_flash_sales: {
        Row: {
          created_at: string
          description: string | null
          discount_pct: number | null
          ends_at: string | null
          gradient: string | null
          icon: string | null
          id: string
          is_active: boolean
          is_featured: boolean
          item_type: string
          name: string
          original_price: number | null
          per_user_daily_limit: number | null
          price_balance: number | null
          price_coins: number | null
          price_gems: number | null
          rarity: string | null
          remaining_stock: number | null
          reward_payload: NonNullable<Json>
          sort_order: number | null
          starts_at: string
          total_stock: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          discount_pct?: number | null
          ends_at?: string | null
          gradient?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          item_type: string
          name: string
          original_price?: number | null
          per_user_daily_limit?: number | null
          price_balance?: number | null
          price_coins?: number | null
          price_gems?: number | null
          rarity?: string | null
          remaining_stock?: number | null
          reward_payload?: NonNullable<Json>
          sort_order?: number | null
          starts_at?: string
          total_stock?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          discount_pct?: number | null
          ends_at?: string | null
          gradient?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          item_type?: string
          name?: string
          original_price?: number | null
          per_user_daily_limit?: number | null
          price_balance?: number | null
          price_coins?: number | null
          price_gems?: number | null
          rarity?: string | null
          remaining_stock?: number | null
          reward_payload?: NonNullable<Json>
          sort_order?: number | null
          starts_at?: string
          total_stock?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      streak_freezes: {
        Row: {
          created_at: string
          freeze_count: number
          id: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          freeze_count?: number
          id?: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          freeze_count?: number
          id?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      streak_group_buy_items: {
        Row: {
          base_cost_coins: number
          base_cost_gems: number
          created_at: string
          description: string
          icon: string
          id: string
          is_active: boolean
          name: string
          reward_label: string
          reward_type: string
          reward_value: number
          sort_order: number
          tier1_buyers: number
          tier1_discount_pct: number
          tier2_buyers: number
          tier2_discount_pct: number
          tier3_buyers: number
          tier3_discount_pct: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_cost_coins?: number
          base_cost_gems?: number
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          reward_label?: string
          reward_type: string
          reward_value?: number
          sort_order?: number
          tier1_buyers?: number
          tier1_discount_pct?: number
          tier2_buyers?: number
          tier2_discount_pct?: number
          tier3_buyers?: number
          tier3_discount_pct?: number
          updated_at?: string
        }
        Update: {
          base_cost_coins?: number
          base_cost_gems?: number
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          sort_order?: number
          tier1_buyers?: number
          tier1_discount_pct?: number
          tier2_buyers?: number
          tier2_discount_pct?: number
          tier3_buyers?: number
          tier3_discount_pct?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_group_buy_purchases: {
        Row: {
          cost_paid: number
          created_at: string
          discount_pct_applied: number
          id: string
          item_id: string
          payment_method: string
          purchase_date: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_paid: number
          created_at?: string
          discount_pct_applied?: number
          id?: string
          item_id: string
          payment_method?: string
          purchase_date?: string
          visitor_id: string
        }
        Update: {
          cost_paid?: number
          created_at?: string
          discount_pct_applied?: number
          id?: string
          item_id?: string
          payment_method?: string
          purchase_date?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_group_buy_purchases_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "streak_group_buy_items"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_limited_skins: {
        Row: {
          cost_coins: number
          cost_gems: number
          created_at: string
          description: string
          emoji_fallback: string
          ends_at: string
          id: string
          image_url: string
          is_active: boolean
          name: string
          rarity: string
          skin_type: string
          sold_count: number
          sort_order: number
          starts_at: string
          total_stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_coins?: number
          cost_gems?: number
          created_at?: string
          description?: string
          emoji_fallback?: string
          ends_at?: string
          id?: string
          image_url?: string
          is_active?: boolean
          name: string
          rarity?: string
          skin_type?: string
          sold_count?: number
          sort_order?: number
          starts_at?: string
          total_stock?: number
          updated_at?: string
        }
        Update: {
          cost_coins?: number
          cost_gems?: number
          created_at?: string
          description?: string
          emoji_fallback?: string
          ends_at?: string
          id?: string
          image_url?: string
          is_active?: boolean
          name?: string
          rarity?: string
          skin_type?: string
          sold_count?: number
          sort_order?: number
          starts_at?: string
          total_stock?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_loyalty_progress: {
        Row: {
          created_at: string
          current_tier_key: string
          id: string
          last_monthly_claim_month: string | null
          lifetime_spent_coins: number
          total_monthly_claims: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_tier_key?: string
          id?: string
          last_monthly_claim_month?: string | null
          lifetime_spent_coins?: number
          total_monthly_claims?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          current_tier_key?: string
          id?: string
          last_monthly_claim_month?: string | null
          lifetime_spent_coins?: number
          total_monthly_claims?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      streak_loyalty_tiers: {
        Row: {
          color: string
          created_at: string
          discount_pct: number
          icon: string
          id: string
          monthly_coins_reward: number
          monthly_freeze_reward: number
          monthly_gems_reward: number
          perks: NonNullable<Json>
          required_lifetime_spent: number
          tier_key: string
          tier_name: string
          tier_order: number
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          discount_pct?: number
          icon?: string
          id?: string
          monthly_coins_reward?: number
          monthly_freeze_reward?: number
          monthly_gems_reward?: number
          perks?: NonNullable<Json>
          required_lifetime_spent?: number
          tier_key: string
          tier_name: string
          tier_order?: number
        }
        Update: {
          color?: string
          created_at?: string
          discount_pct?: number
          icon?: string
          id?: string
          monthly_coins_reward?: number
          monthly_freeze_reward?: number
          monthly_gems_reward?: number
          perks?: NonNullable<Json>
          required_lifetime_spent?: number
          tier_key?: string
          tier_name?: string
          tier_order?: number
        }
        Relationships: []
      }
      streak_lucky_bonuses: {
        Row: {
          created_at: string
          id: string
          purchase_ref: string
          reward_label: string
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          purchase_ref: string
          reward_label: string
          reward_type: string
          reward_value?: number
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          purchase_ref?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
        }
        Relationships: []
      }
      streak_lucky_box_claims: {
        Row: {
          claim_date: string
          created_at: string
          id: string
          rewards: NonNullable<Json>
          sub_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claim_date: string
          created_at?: string
          id?: string
          rewards?: NonNullable<Json>
          sub_id: string
          visitor_id: string
        }
        Update: {
          claim_date?: string
          created_at?: string
          id?: string
          rewards?: NonNullable<Json>
          sub_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_lucky_box_claims_sub_id_fkey"
            columns: ["sub_id"]
            isOneToOne: false
            referencedRelation: "streak_lucky_box_subs"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_lucky_box_subs: {
        Row: {
          created_at: string
          duration_days: number
          effective_from: string | null
          expires_at: string
          id: string
          is_active: boolean
          price_idr: number
          tier: string
          total_days_claimed: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_days: number
          effective_from?: string | null
          expires_at: string
          id?: string
          is_active?: boolean
          price_idr: number
          tier: string
          total_days_claimed?: number
          visitor_id: string
        }
        Update: {
          created_at?: string
          duration_days?: number
          effective_from?: string | null
          expires_at?: string
          id?: string
          is_active?: boolean
          price_idr?: number
          tier?: string
          total_days_claimed?: number
          visitor_id?: string
        }
        Relationships: []
      }
      streak_membership_daily_claims: {
        Row: {
          claim_date: string
          coins_awarded: number
          created_at: string
          id: string
          membership_id: string | null
          plan_id: string | null
          plan_name: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claim_date: string
          coins_awarded?: number
          created_at?: string
          id?: string
          membership_id?: string | null
          plan_id?: string | null
          plan_name?: string | null
          visitor_id: string
        }
        Update: {
          claim_date?: string
          coins_awarded?: number
          created_at?: string
          id?: string
          membership_id?: string | null
          plan_id?: string | null
          plan_name?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      streak_membership_daily_gem_claims: {
        Row: {
          claim_date: string
          created_at: string
          gems_awarded: number
          id: string
          membership_id: string | null
          plan_id: string | null
          plan_name: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claim_date: string
          created_at?: string
          gems_awarded?: number
          id?: string
          membership_id?: string | null
          plan_id?: string | null
          plan_name?: string | null
          visitor_id: string
        }
        Update: {
          claim_date?: string
          created_at?: string
          gems_awarded?: number
          id?: string
          membership_id?: string | null
          plan_id?: string | null
          plan_name?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      streak_membership_discounts: {
        Row: {
          created_at: string
          discount_percent: number
          expires_at: string
          id: string
          source: string
          source_ref: string | null
          used_at: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_percent: number
          expires_at: string
          id?: string
          source: string
          source_ref?: string | null
          used_at?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          discount_percent?: number
          expires_at?: string
          id?: string
          source?: string
          source_ref?: string | null
          used_at?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      streak_membership_plans: {
        Row: {
          badge_color: string
          bonus_daily_gems: number
          bonus_freeze_count: number
          bonus_gems: number
          bonus_multiplier: number
          bonus_streak_coins: number
          category: string
          created_at: string
          daily_reward_coins: number
          description: string
          duration_days: number
          icon: string
          id: string
          is_active: boolean
          is_featured: boolean
          name: string
          price_coins: number
          price_gems: number
          price_idr: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge_color?: string
          bonus_daily_gems?: number
          bonus_freeze_count?: number
          bonus_gems?: number
          bonus_multiplier?: number
          bonus_streak_coins?: number
          category?: string
          created_at?: string
          daily_reward_coins?: number
          description?: string
          duration_days?: number
          icon?: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          name: string
          price_coins?: number
          price_gems?: number
          price_idr?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          badge_color?: string
          bonus_daily_gems?: number
          bonus_freeze_count?: number
          bonus_gems?: number
          bonus_multiplier?: number
          bonus_streak_coins?: number
          category?: string
          created_at?: string
          daily_reward_coins?: number
          description?: string
          duration_days?: number
          icon?: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          name?: string
          price_coins?: number
          price_gems?: number
          price_idr?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_milestone_claims: {
        Row: {
          claimed_at: string
          id: string
          milestone_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          id?: string
          milestone_id: string
          visitor_id: string
        }
        Update: {
          claimed_at?: string
          id?: string
          milestone_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_milestone_claims_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "streak_milestones"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_milestones: {
        Row: {
          badge_icon: string
          created_at: string
          description: string
          id: string
          is_active: boolean
          milestone_days: number
          reward_type: string
          reward_value: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge_icon?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          milestone_days: number
          reward_type?: string
          reward_value?: number
          title: string
          updated_at?: string
        }
        Update: {
          badge_icon?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          milestone_days?: number
          reward_type?: string
          reward_value?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      streak_mini_event_progress: {
        Row: {
          claimed_at: string | null
          created_at: string
          current_value: number
          event_id: string
          id: string
          is_claimed: boolean
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          event_id: string
          id?: string
          is_claimed?: boolean
          updated_at?: string
          visitor_id: string
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          event_id?: string
          id?: string
          is_claimed?: boolean
          updated_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_mini_event_progress_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "streak_mini_events"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_mini_events: {
        Row: {
          created_at: string
          description: string
          ends_at: string
          event_type: string
          icon: string
          id: string
          is_active: boolean
          name: string
          reward_coins: number
          reward_gems: number
          reward_label: string
          sort_order: number
          starts_at: string
          target_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          ends_at?: string
          event_type?: string
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          reward_coins?: number
          reward_gems?: number
          reward_label?: string
          sort_order?: number
          starts_at?: string
          target_value?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          ends_at?: string
          event_type?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          reward_coins?: number
          reward_gems?: number
          reward_label?: string
          sort_order?: number
          starts_at?: string
          target_value?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_mystery_boxes: {
        Row: {
          cost_balance: number
          cost_coins: number
          cost_gems: number
          created_at: string
          daily_limit: number
          description: string
          icon: string
          id: string
          is_active: boolean
          name: string
          rarity: string
          reward_pool: NonNullable<Json>
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_balance?: number
          cost_coins?: number
          cost_gems?: number
          created_at?: string
          daily_limit?: number
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          rarity?: string
          reward_pool?: NonNullable<Json>
          sort_order?: number
          updated_at?: string
        }
        Update: {
          cost_balance?: number
          cost_coins?: number
          cost_gems?: number
          created_at?: string
          daily_limit?: number
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          rarity?: string
          reward_pool?: NonNullable<Json>
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_mystery_openings: {
        Row: {
          box_id: string
          cost_paid: number
          created_at: string
          id: string
          opened_date: string
          payment_method: string
          rarity: string
          reward_label: string
          reward_type: string
          reward_value: number
          visitor_id: string
          voucher_code: string | null
        }
        ComputedFields: never
        Insert: {
          box_id: string
          cost_paid: number
          created_at?: string
          id?: string
          opened_date?: string
          payment_method: string
          rarity?: string
          reward_label?: string
          reward_type: string
          reward_value: number
          visitor_id: string
          voucher_code?: string | null
        }
        Update: {
          box_id?: string
          cost_paid?: number
          created_at?: string
          id?: string
          opened_date?: string
          payment_method?: string
          rarity?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
          voucher_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "streak_mystery_openings_box_id_fkey"
            columns: ["box_id"]
            isOneToOne: false
            referencedRelation: "streak_mystery_boxes"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_packages: {
        Row: {
          created_at: string
          days: number
          id: string
          is_active: boolean
          name: string
          price: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days?: number
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          days?: number
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_pass_progress: {
        Row: {
          claimed_free_tiers: number[]
          claimed_premium_tiers: number[]
          created_at: string
          id: string
          is_premium: boolean
          premium_purchased_at: string | null
          season_id: string
          total_xp: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_free_tiers?: number[]
          claimed_premium_tiers?: number[]
          created_at?: string
          id?: string
          is_premium?: boolean
          premium_purchased_at?: string | null
          season_id: string
          total_xp?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          claimed_free_tiers?: number[]
          claimed_premium_tiers?: number[]
          created_at?: string
          id?: string
          is_premium?: boolean
          premium_purchased_at?: string | null
          season_id?: string
          total_xp?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_pass_progress_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "streak_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_pass_seasons: {
        Row: {
          created_at: string
          description: string
          ends_at: string
          id: string
          is_active: boolean
          name: string
          premium_price: number
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          ends_at: string
          id?: string
          is_active?: boolean
          name: string
          premium_price?: number
          starts_at?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          ends_at?: string
          id?: string
          is_active?: boolean
          name?: string
          premium_price?: number
          starts_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      streak_pass_tiers: {
        Row: {
          created_at: string
          free_reward_icon: string | null
          free_reward_label: string | null
          free_reward_type: string | null
          free_reward_value: number | null
          id: string
          premium_reward_icon: string | null
          premium_reward_label: string | null
          premium_reward_type: string | null
          premium_reward_value: number | null
          season_id: string
          tier_level: number
          xp_required: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          free_reward_icon?: string | null
          free_reward_label?: string | null
          free_reward_type?: string | null
          free_reward_value?: number | null
          id?: string
          premium_reward_icon?: string | null
          premium_reward_label?: string | null
          premium_reward_type?: string | null
          premium_reward_value?: number | null
          season_id: string
          tier_level: number
          xp_required?: number
        }
        Update: {
          created_at?: string
          free_reward_icon?: string | null
          free_reward_label?: string | null
          free_reward_type?: string | null
          free_reward_value?: number | null
          id?: string
          premium_reward_icon?: string | null
          premium_reward_label?: string | null
          premium_reward_type?: string | null
          premium_reward_value?: number | null
          season_id?: string
          tier_level?: number
          xp_required?: number
        }
        Relationships: [
          {
            foreignKeyName: "streak_pass_tiers_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "streak_pass_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_power_hour_claims: {
        Row: {
          bonus_coins: number
          claim_date: string
          created_at: string
          hour_claimed: number
          hour_target: number
          id: string
          success: boolean
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          bonus_coins?: number
          claim_date: string
          created_at?: string
          hour_claimed: number
          hour_target: number
          id?: string
          success?: boolean
          visitor_id: string
        }
        Update: {
          bonus_coins?: number
          claim_date?: string
          created_at?: string
          hour_claimed?: number
          hour_target?: number
          id?: string
          success?: boolean
          visitor_id?: string
        }
        Relationships: []
      }
      streak_power_hour_schedule: {
        Row: {
          created_at: string
          hour_start: number
          id: string
          schedule_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hour_start: number
          id?: string
          schedule_date: string
        }
        Update: {
          created_at?: string
          hour_start?: number
          id?: string
          schedule_date?: string
        }
        Relationships: []
      }
      streak_power_pack_claims: {
        Row: {
          claim_date: string
          created_at: string
          id: string
          is_instant: boolean
          items_awarded: NonNullable<Json>
          pack_id: string | null
          subscription_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claim_date?: string
          created_at?: string
          id?: string
          is_instant?: boolean
          items_awarded?: NonNullable<Json>
          pack_id?: string | null
          subscription_id?: string | null
          visitor_id: string
        }
        Update: {
          claim_date?: string
          created_at?: string
          id?: string
          is_instant?: boolean
          items_awarded?: NonNullable<Json>
          pack_id?: string | null
          subscription_id?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_power_pack_claims_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "streak_power_pack_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_power_pack_inventory: {
        Row: {
          id: string
          item_code: string
          quantity: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          item_code: string
          quantity?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          id?: string
          item_code?: string
          quantity?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      streak_power_pack_items: {
        Row: {
          code: string
          created_at: string
          description: string | null
          icon: string
          id: string
          is_active: boolean
          name: string
          rarity: string
          sort_order: number
          updated_at: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          rarity?: string
          sort_order?: number
          updated_at?: string
          weight?: number
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          rarity?: string
          sort_order?: number
          updated_at?: string
          weight?: number
        }
        Relationships: []
      }
      streak_power_pack_subscriptions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          is_active: boolean
          pack_id: string
          pack_name: string
          starts_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          is_active?: boolean
          pack_id: string
          pack_name: string
          starts_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          is_active?: boolean
          pack_id?: string
          pack_name?: string
          starts_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_power_pack_subscriptions_pack_id_fkey"
            columns: ["pack_id"]
            isOneToOne: false
            referencedRelation: "streak_power_packs"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_power_packs: {
        Row: {
          badge_color: string
          created_at: string
          daily_item_max: number
          daily_item_min: number
          description: string | null
          duration_days: number
          icon: string
          id: string
          instant_full_pack: boolean
          instant_item_count: number
          is_active: boolean
          is_featured: boolean
          name: string
          price_idr: number
          sort_order: number
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge_color?: string
          created_at?: string
          daily_item_max?: number
          daily_item_min?: number
          description?: string | null
          duration_days?: number
          icon?: string
          id?: string
          instant_full_pack?: boolean
          instant_item_count?: number
          is_active?: boolean
          is_featured?: boolean
          name: string
          price_idr?: number
          sort_order?: number
          tier?: string
          updated_at?: string
        }
        Update: {
          badge_color?: string
          created_at?: string
          daily_item_max?: number
          daily_item_min?: number
          description?: string | null
          duration_days?: number
          icon?: string
          id?: string
          instant_full_pack?: boolean
          instant_item_count?: number
          is_active?: boolean
          is_featured?: boolean
          name?: string
          price_idr?: number
          sort_order?: number
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      streak_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          description: string | null
          id: string
          updated_at: string
          username: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          updated_at?: string
          username: string
          visitor_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          updated_at?: string
          username?: string
          visitor_id?: string
        }
        Relationships: []
      }
      streak_referral_codes: {
        Row: {
          created_at: string
          display_name: string
          id: string
          referral_code: string
          total_coins_earned: number
          total_gems_earned: number
          total_referred: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id?: string
          referral_code: string
          total_coins_earned?: number
          total_gems_earned?: number
          total_referred?: number
          visitor_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          referral_code?: string
          total_coins_earned?: number
          total_gems_earned?: number
          total_referred?: number
          visitor_id?: string
        }
        Relationships: []
      }
      streak_referral_uses: {
        Row: {
          created_at: string
          id: string
          referral_code: string
          referred_visitor_id: string
          referrer_visitor_id: string
          reward_coins_to_referred: number
          reward_coins_to_referrer: number
          reward_gems_to_referred: number
          reward_gems_to_referrer: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          referral_code: string
          referred_visitor_id: string
          referrer_visitor_id: string
          reward_coins_to_referred?: number
          reward_coins_to_referrer?: number
          reward_gems_to_referred?: number
          reward_gems_to_referrer?: number
        }
        Update: {
          created_at?: string
          id?: string
          referral_code?: string
          referred_visitor_id?: string
          referrer_visitor_id?: string
          reward_coins_to_referred?: number
          reward_coins_to_referrer?: number
          reward_gems_to_referred?: number
          reward_gems_to_referrer?: number
        }
        Relationships: []
      }
      streak_reminders: {
        Row: {
          created_at: string
          id: string
          is_enabled: boolean
          last_notified_date: string | null
          notify_browser: boolean
          preferred_hour: number
          preferred_minute: number
          smart_mode: boolean
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_enabled?: boolean
          last_notified_date?: string | null
          notify_browser?: boolean
          preferred_hour?: number
          preferred_minute?: number
          smart_mode?: boolean
          updated_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_enabled?: boolean
          last_notified_date?: string | null
          notify_browser?: boolean
          preferred_hour?: number
          preferred_minute?: number
          smart_mode?: boolean
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      streak_rewards_log: {
        Row: {
          claim_date: string
          created_at: string
          id: string
          rarity: string
          reward_emoji: string
          reward_label: string
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          claim_date?: string
          created_at?: string
          id?: string
          rarity?: string
          reward_emoji?: string
          reward_label?: string
          reward_type: string
          reward_value?: number
          visitor_id: string
        }
        Update: {
          claim_date?: string
          created_at?: string
          id?: string
          rarity?: string
          reward_emoji?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
        }
        Relationships: []
      }
      streak_rotating_shop_active: {
        Row: {
          created_at: string
          daily_limit: number
          discount_pct: number
          id: string
          item_id: string
          rotation_date: string
          slot_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          daily_limit?: number
          discount_pct?: number
          id?: string
          item_id: string
          rotation_date?: string
          slot_order?: number
        }
        Update: {
          created_at?: string
          daily_limit?: number
          discount_pct?: number
          id?: string
          item_id?: string
          rotation_date?: string
          slot_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "streak_rotating_shop_active_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "streak_rotating_shop_items"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_rotating_shop_items: {
        Row: {
          base_cost_coins: number
          base_cost_gems: number
          created_at: string
          description: string
          icon: string
          id: string
          is_active: boolean
          name: string
          rarity: string
          reward_label: string
          reward_type: string
          reward_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_cost_coins?: number
          base_cost_gems?: number
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          rarity?: string
          reward_label?: string
          reward_type: string
          reward_value?: number
          updated_at?: string
        }
        Update: {
          base_cost_coins?: number
          base_cost_gems?: number
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          rarity?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_rotating_shop_purchases: {
        Row: {
          active_id: string
          cost_paid: number
          created_at: string
          id: string
          item_id: string
          payment_method: string
          purchase_date: string
          reward_label: string
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          active_id: string
          cost_paid?: number
          created_at?: string
          id?: string
          item_id: string
          payment_method?: string
          purchase_date?: string
          reward_label?: string
          reward_type: string
          reward_value?: number
          visitor_id: string
        }
        Update: {
          active_id?: string
          cost_paid?: number
          created_at?: string
          id?: string
          item_id?: string
          payment_method?: string
          purchase_date?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_rotating_shop_purchases_active_id_fkey"
            columns: ["active_id"]
            isOneToOne: false
            referencedRelation: "streak_rotating_shop_active"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "streak_rotating_shop_purchases_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "streak_rotating_shop_items"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_shop_inventory: {
        Row: {
          created_at: string
          expires_at: string | null
          icon: string | null
          id: string
          is_equipped: boolean
          item_id: string | null
          item_name: string
          last_applied_date: string | null
          quantity: number
          rarity: string
          reward_type: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          icon?: string | null
          id?: string
          is_equipped?: boolean
          item_id?: string | null
          item_name: string
          last_applied_date?: string | null
          quantity?: number
          rarity?: string
          reward_type: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          icon?: string | null
          id?: string
          is_equipped?: boolean
          item_id?: string | null
          item_name?: string
          last_applied_date?: string | null
          quantity?: number
          rarity?: string
          reward_type?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_shop_inventory_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "streak_shop_items"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_shop_items: {
        Row: {
          category: string
          cost_coins: number
          cost_gems: number
          created_at: string
          description: string
          duration_hours: number | null
          icon: string
          id: string
          is_active: boolean
          is_featured: boolean
          name: string
          plus_only: boolean
          rarity: string
          required_streak: number
          reward_type: string
          reward_value: number
          sale_ends_at: string | null
          sale_price_coins: number | null
          sort_order: number
          stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          cost_coins?: number
          cost_gems?: number
          created_at?: string
          description?: string
          duration_hours?: number | null
          icon?: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          name: string
          plus_only?: boolean
          rarity?: string
          required_streak?: number
          reward_type: string
          reward_value?: number
          sale_ends_at?: string | null
          sale_price_coins?: number | null
          sort_order?: number
          stock?: number
          updated_at?: string
        }
        Update: {
          category?: string
          cost_coins?: number
          cost_gems?: number
          created_at?: string
          description?: string
          duration_hours?: number | null
          icon?: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          name?: string
          plus_only?: boolean
          rarity?: string
          required_streak?: number
          reward_type?: string
          reward_value?: number
          sale_ends_at?: string | null
          sale_price_coins?: number | null
          sort_order?: number
          stock?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_shop_redemptions: {
        Row: {
          cost_coins: number
          created_at: string
          id: string
          item_id: string
          reward_code: string | null
          reward_type: string
          reward_value: number
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_coins?: number
          created_at?: string
          id?: string
          item_id: string
          reward_code?: string | null
          reward_type: string
          reward_value?: number
          visitor_id: string
        }
        Update: {
          cost_coins?: number
          created_at?: string
          id?: string
          item_id?: string
          reward_code?: string | null
          reward_type?: string
          reward_value?: number
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_shop_redemptions_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "streak_shop_items"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_skin_purchases: {
        Row: {
          cost_paid: number
          created_at: string
          id: string
          is_equipped: boolean
          payment_method: string
          skin_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_paid: number
          created_at?: string
          id?: string
          is_equipped?: boolean
          payment_method?: string
          skin_id: string
          visitor_id: string
        }
        Update: {
          cost_paid?: number
          created_at?: string
          id?: string
          is_equipped?: boolean
          payment_method?: string
          skin_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_skin_purchases_skin_id_fkey"
            columns: ["skin_id"]
            isOneToOne: false
            referencedRelation: "streak_limited_skins"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_subscriptions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          is_active: boolean
          plan_days: number
          plan_name: string
          price_paid: number
          starts_at: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          is_active?: boolean
          plan_days: number
          plan_name: string
          price_paid?: number
          starts_at?: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          is_active?: boolean
          plan_days?: number
          plan_name?: string
          price_paid?: number
          starts_at?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      streak_tradein_history: {
        Row: {
          created_at: string
          id: string
          input_amount: number
          input_type: string
          output_amount: number
          output_type: string
          recipe_id: string
          trade_date: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          input_amount: number
          input_type: string
          output_amount: number
          output_type: string
          recipe_id: string
          trade_date?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          input_amount?: number
          input_type?: string
          output_amount?: number
          output_type?: string
          recipe_id?: string
          trade_date?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_tradein_history_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "streak_tradein_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_tradein_recipes: {
        Row: {
          created_at: string
          daily_limit: number
          description: string
          icon: string
          id: string
          input_amount: number
          input_type: string
          is_active: boolean
          name: string
          output_amount: number
          output_label: string
          output_type: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          daily_limit?: number
          description?: string
          icon?: string
          id?: string
          input_amount?: number
          input_type: string
          is_active?: boolean
          name: string
          output_amount?: number
          output_label?: string
          output_type: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          daily_limit?: number
          description?: string
          icon?: string
          id?: string
          input_amount?: number
          input_type?: string
          is_active?: boolean
          name?: string
          output_amount?: number
          output_label?: string
          output_type?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      streak_user_memberships: {
        Row: {
          amount_paid: number
          bonus_multiplier: number
          created_at: string
          duration_days: number
          expires_at: string
          id: string
          is_active: boolean
          payment_method: string
          plan_id: string | null
          plan_name: string
          starts_at: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          bonus_multiplier?: number
          created_at?: string
          duration_days: number
          expires_at: string
          id?: string
          is_active?: boolean
          payment_method: string
          plan_id?: string | null
          plan_name: string
          starts_at?: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          amount_paid?: number
          bonus_multiplier?: number
          created_at?: string
          duration_days?: number
          expires_at?: string
          id?: string
          is_active?: boolean
          payment_method?: string
          plan_id?: string | null
          plan_name?: string
          starts_at?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_user_memberships_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "streak_membership_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_voucher_claims: {
        Row: {
          claimed_at: string
          id: string
          reward_amount: number
          reward_label: string | null
          reward_type: string
          user_balance_id: string | null
          visitor_id: string
          voucher_code: string
          voucher_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          id?: string
          reward_amount: number
          reward_label?: string | null
          reward_type: string
          user_balance_id?: string | null
          visitor_id: string
          voucher_code: string
          voucher_id: string
        }
        Update: {
          claimed_at?: string
          id?: string
          reward_amount?: number
          reward_label?: string | null
          reward_type?: string
          user_balance_id?: string | null
          visitor_id?: string
          voucher_code?: string
          voucher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_voucher_claims_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "streak_vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_vouchers: {
        Row: {
          code: string
          created_at: string
          current_claims: number
          description: string | null
          expires_at: string
          id: string
          is_active: boolean
          max_claims: number
          name: string
          reward_amount: number
          reward_payload: NonNullable<Json>
          reward_type: string
          starts_at: string
          target_user_balance_ids: string[]
          target_visitor_ids: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          current_claims?: number
          description?: string | null
          expires_at: string
          id?: string
          is_active?: boolean
          max_claims?: number
          name: string
          reward_amount: number
          reward_payload?: NonNullable<Json>
          reward_type: string
          starts_at?: string
          target_user_balance_ids?: string[]
          target_visitor_ids?: string[]
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          current_claims?: number
          description?: string | null
          expires_at?: string
          id?: string
          is_active?: boolean
          max_claims?: number
          name?: string
          reward_amount?: number
          reward_payload?: NonNullable<Json>
          reward_type?: string
          starts_at?: string
          target_user_balance_ids?: string[]
          target_visitor_ids?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      streak_wheel_pity: {
        Row: {
          free_spin_used_date: string | null
          free_spin_used_per_tier: NonNullable<Json>
          spins_since_jackpot: number
          total_jackpots: number
          total_spins: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          free_spin_used_date?: string | null
          free_spin_used_per_tier?: NonNullable<Json>
          spins_since_jackpot?: number
          total_jackpots?: number
          total_spins?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          free_spin_used_date?: string | null
          free_spin_used_per_tier?: NonNullable<Json>
          spins_since_jackpot?: number
          total_jackpots?: number
          total_spins?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      streak_wheel_segments: {
        Row: {
          color_class: string
          created_at: string
          icon: string
          id: string
          is_active: boolean
          is_jackpot: boolean
          label: string
          reward_type: string
          reward_value: number
          sort_order: number
          tier: string
          updated_at: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          color_class?: string
          created_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          is_jackpot?: boolean
          label: string
          reward_type: string
          reward_value?: number
          sort_order?: number
          tier?: string
          updated_at?: string
          weight?: number
        }
        Update: {
          color_class?: string
          created_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          is_jackpot?: boolean
          label?: string
          reward_type?: string
          reward_value?: number
          sort_order?: number
          tier?: string
          updated_at?: string
          weight?: number
        }
        Relationships: []
      }
      streak_wheel_spins: {
        Row: {
          cost_paid: number
          created_at: string
          display_name: string
          id: string
          is_jackpot: boolean
          is_pity: boolean
          payment_method: string
          reward_label: string
          reward_type: string
          reward_value: number
          segment_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          cost_paid?: number
          created_at?: string
          display_name?: string
          id?: string
          is_jackpot?: boolean
          is_pity?: boolean
          payment_method?: string
          reward_label: string
          reward_type: string
          reward_value?: number
          segment_id?: string | null
          visitor_id: string
        }
        Update: {
          cost_paid?: number
          created_at?: string
          display_name?: string
          id?: string
          is_jackpot?: boolean
          is_pity?: boolean
          payment_method?: string
          reward_label?: string
          reward_type?: string
          reward_value?: number
          segment_id?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_wheel_spins_segment_id_fkey"
            columns: ["segment_id"]
            isOneToOne: false
            referencedRelation: "streak_wheel_segments"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_wheel_tier_config: {
        Row: {
          color_class: string
          cost_balance: number
          cost_coins: number
          cost_gems: number
          created_at: string
          description: string
          free_daily: boolean
          icon: string
          id: string
          is_active: boolean
          pity_threshold: number
          sort_order: number
          tier_key: string
          tier_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color_class?: string
          cost_balance?: number
          cost_coins?: number
          cost_gems?: number
          created_at?: string
          description?: string
          free_daily?: boolean
          icon?: string
          id?: string
          is_active?: boolean
          pity_threshold?: number
          sort_order?: number
          tier_key: string
          tier_name: string
          updated_at?: string
        }
        Update: {
          color_class?: string
          cost_balance?: number
          cost_coins?: number
          cost_gems?: number
          created_at?: string
          description?: string
          free_daily?: boolean
          icon?: string
          id?: string
          is_active?: boolean
          pity_threshold?: number
          sort_order?: number
          tier_key?: string
          tier_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          assigned_admin: string | null
          category: string
          closed_at: string | null
          created_at: string
          description: string
          first_response_at: string | null
          id: string
          is_premium_member: boolean
          last_message_at: string | null
          member_tier: string | null
          name: string
          phone: string
          priority: string
          rating: number | null
          rating_note: string | null
          reopened_count: number
          screenshot_url: string | null
          status: string
          ticket_number: number
          updated_at: string
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_admin?: string | null
          category?: string
          closed_at?: string | null
          created_at?: string
          description: string
          first_response_at?: string | null
          id?: string
          is_premium_member?: boolean
          last_message_at?: string | null
          member_tier?: string | null
          name: string
          phone: string
          priority?: string
          rating?: number | null
          rating_note?: string | null
          reopened_count?: number
          screenshot_url?: string | null
          status?: string
          ticket_number?: number
          updated_at?: string
          visitor_id?: string | null
        }
        Update: {
          assigned_admin?: string | null
          category?: string
          closed_at?: string | null
          created_at?: string
          description?: string
          first_response_at?: string | null
          id?: string
          is_premium_member?: boolean
          last_message_at?: string | null
          member_tier?: string | null
          name?: string
          phone?: string
          priority?: string
          rating?: number | null
          rating_note?: string | null
          reopened_count?: number
          screenshot_url?: string | null
          status?: string
          ticket_number?: number
          updated_at?: string
          visitor_id?: string | null
        }
        Relationships: []
      }
      telegram_bot_config: {
        Row: {
          activated_at: string | null
          bot_token: string
          bot_username: string
          created_at: string
          emoji_button_colors: boolean
          emoji_button_icons: string
          emoji_checked_at: string | null
          emoji_enabled: boolean
          emoji_premium_ok: boolean
          enabled: boolean
          force_join_channel_id: string | null
          force_join_channel_url: string | null
          force_join_enabled: boolean
          force_join_group_id: string | null
          force_join_group_url: string | null
          id: string
          last_broadcast_at: string | null
          maintenance_message: string
          maintenance_mode: boolean
          owner_id: string
          qris_caption: string
          qris_image_url: string
          updated_at: string
          webhook_secret: string
          welcome_message: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          bot_token?: string
          bot_username?: string
          created_at?: string
          emoji_button_colors?: boolean
          emoji_button_icons?: string
          emoji_checked_at?: string | null
          emoji_enabled?: boolean
          emoji_premium_ok?: boolean
          enabled?: boolean
          force_join_channel_id?: string | null
          force_join_channel_url?: string | null
          force_join_enabled?: boolean
          force_join_group_id?: string | null
          force_join_group_url?: string | null
          id?: string
          last_broadcast_at?: string | null
          maintenance_message?: string
          maintenance_mode?: boolean
          owner_id?: string
          qris_caption?: string
          qris_image_url?: string
          updated_at?: string
          webhook_secret?: string
          welcome_message?: string
        }
        Update: {
          activated_at?: string | null
          bot_token?: string
          bot_username?: string
          created_at?: string
          emoji_button_colors?: boolean
          emoji_button_icons?: string
          emoji_checked_at?: string | null
          emoji_enabled?: boolean
          emoji_premium_ok?: boolean
          enabled?: boolean
          force_join_channel_id?: string | null
          force_join_channel_url?: string | null
          force_join_enabled?: boolean
          force_join_group_id?: string | null
          force_join_group_url?: string | null
          id?: string
          last_broadcast_at?: string | null
          maintenance_message?: string
          maintenance_mode?: boolean
          owner_id?: string
          qris_caption?: string
          qris_image_url?: string
          updated_at?: string
          webhook_secret?: string
          welcome_message?: string
        }
        Relationships: []
      }
      telegram_broadcast_log: {
        Row: {
          blocked: number
          button_text: string | null
          button_url: string | null
          created_at: string
          created_by: string | null
          failed: number
          id: string
          message: string
          sent: number
          target: string
          total: number
        }
        ComputedFields: never
        Insert: {
          blocked?: number
          button_text?: string | null
          button_url?: string | null
          created_at?: string
          created_by?: string | null
          failed?: number
          id?: string
          message: string
          sent?: number
          target: string
          total?: number
        }
        Update: {
          blocked?: number
          button_text?: string | null
          button_url?: string | null
          created_at?: string
          created_by?: string | null
          failed?: number
          id?: string
          message?: string
          sent?: number
          target?: string
          total?: number
        }
        Relationships: []
      }
      telegram_chats: {
        Row: {
          chat_id: string
          created_at: string
          first_name: string
          fj_channel_status: string | null
          fj_checked_at: string | null
          fj_group_status: string | null
          fj_verified_at: string | null
          id: string
          last_message: string
          last_message_at: string
          last_name: string
          photo_url: string
          status: string
          tg_data: NonNullable<Json>
          tg_state: string
          tg_visitor_id: string | null
          unread_count: number
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          created_at?: string
          first_name?: string
          fj_channel_status?: string | null
          fj_checked_at?: string | null
          fj_group_status?: string | null
          fj_verified_at?: string | null
          id?: string
          last_message?: string
          last_message_at?: string
          last_name?: string
          photo_url?: string
          status?: string
          tg_data?: NonNullable<Json>
          tg_state?: string
          tg_visitor_id?: string | null
          unread_count?: number
          updated_at?: string
          username?: string
        }
        Update: {
          chat_id?: string
          created_at?: string
          first_name?: string
          fj_channel_status?: string | null
          fj_checked_at?: string | null
          fj_group_status?: string | null
          fj_verified_at?: string | null
          id?: string
          last_message?: string
          last_message_at?: string
          last_name?: string
          photo_url?: string
          status?: string
          tg_data?: NonNullable<Json>
          tg_state?: string
          tg_visitor_id?: string | null
          unread_count?: number
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      telegram_delivery_log: {
        Row: {
          category: string
          created_at: string
          error_code: number | null
          event_key: string
          finished_at: string | null
          id: string
          message_id: number | null
          reason: string | null
          source: string | null
          status: string
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          error_code?: number | null
          event_key: string
          finished_at?: string | null
          id?: string
          message_id?: number | null
          reason?: string | null
          source?: string | null
          status?: string
          visitor_id?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          error_code?: number | null
          event_key?: string
          finished_at?: string | null
          id?: string
          message_id?: number | null
          reason?: string | null
          source?: string | null
          status?: string
          visitor_id?: string | null
        }
        Relationships: []
      }
      telegram_emoji_map: {
        Row: {
          custom_emoji_id: string
          emoji: string
          set_name: string | null
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          custom_emoji_id: string
          emoji: string
          set_name?: string | null
          source?: string
          updated_at?: string
        }
        Update: {
          custom_emoji_id?: string
          emoji?: string
          set_name?: string | null
          source?: string
          updated_at?: string
        }
        Relationships: []
      }
      telegram_force_join_log: {
        Row: {
          channel_status: string | null
          chat_id: string
          created_at: string
          error: string | null
          group_status: string | null
          id: string
          result: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_status?: string | null
          chat_id: string
          created_at?: string
          error?: string | null
          group_status?: string | null
          id?: string
          result: string
          user_id: string
        }
        Update: {
          channel_status?: string | null
          chat_id?: string
          created_at?: string
          error?: string | null
          group_status?: string | null
          id?: string
          result?: string
          user_id?: string
        }
        Relationships: []
      }
      telegram_internal_secret: {
        Row: {
          id: boolean
          token: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          token?: string
        }
        Update: {
          id?: boolean
          token?: string
        }
        Relationships: []
      }
      telegram_link_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          used_at: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at?: string
          used_at?: string | null
          visitor_id: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          used_at?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      telegram_messages: {
        Row: {
          chat_id: string
          created_at: string
          direction: string
          id: string
          telegram_message_id: number | null
          text: string
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          created_at?: string
          direction?: string
          id?: string
          telegram_message_id?: number | null
          text?: string
        }
        Update: {
          chat_id?: string
          created_at?: string
          direction?: string
          id?: string
          telegram_message_id?: number | null
          text?: string
        }
        Relationships: []
      }
      telegram_test_log: {
        Row: {
          created_at: string
          error: string | null
          id: string
          message_id: number | null
          ok: boolean | null
          type: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          id?: string
          message_id?: number | null
          ok?: boolean | null
          type: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          message_id?: number | null
          ok?: boolean | null
          type?: string
          visitor_id?: string
        }
        Relationships: []
      }
      telegram_user_links: {
        Row: {
          connected_at: string
          created_at: string
          enabled: boolean
          id: string
          last_error: string | null
          last_error_at: string | null
          last_success_at: string | null
          last_test_at: string | null
          last_test_ok: boolean | null
          notif_admin_message: boolean
          notif_announcement: boolean
          notif_balance_change: boolean
          notif_deposit: boolean
          notif_flash_sale: boolean
          notif_login: boolean
          notif_membership: boolean
          notif_order: boolean
          notif_purchase: boolean
          notif_quest: boolean
          notif_reward: boolean
          notif_streak: boolean
          notif_ticket: boolean
          telegram_chat_id: string
          telegram_first_name: string
          telegram_username: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          connected_at?: string
          created_at?: string
          enabled?: boolean
          id?: string
          last_error?: string | null
          last_error_at?: string | null
          last_success_at?: string | null
          last_test_at?: string | null
          last_test_ok?: boolean | null
          notif_admin_message?: boolean
          notif_announcement?: boolean
          notif_balance_change?: boolean
          notif_deposit?: boolean
          notif_flash_sale?: boolean
          notif_login?: boolean
          notif_membership?: boolean
          notif_order?: boolean
          notif_purchase?: boolean
          notif_quest?: boolean
          notif_reward?: boolean
          notif_streak?: boolean
          notif_ticket?: boolean
          telegram_chat_id: string
          telegram_first_name?: string
          telegram_username?: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          connected_at?: string
          created_at?: string
          enabled?: boolean
          id?: string
          last_error?: string | null
          last_error_at?: string | null
          last_success_at?: string | null
          last_test_at?: string | null
          last_test_ok?: boolean | null
          notif_admin_message?: boolean
          notif_announcement?: boolean
          notif_balance_change?: boolean
          notif_deposit?: boolean
          notif_flash_sale?: boolean
          notif_login?: boolean
          notif_membership?: boolean
          notif_order?: boolean
          notif_purchase?: boolean
          notif_quest?: boolean
          notif_reward?: boolean
          notif_streak?: boolean
          notif_ticket?: boolean
          telegram_chat_id?: string
          telegram_first_name?: string
          telegram_username?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      terms_acceptances: {
        Row: {
          accepted_at: string
          auth_user_id: string | null
          email: string | null
          id: string
          ip_address: string | null
          source: string
          user_agent: string | null
          user_balance_id: string | null
          version: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          auth_user_id?: string | null
          email?: string | null
          id?: string
          ip_address?: string | null
          source?: string
          user_agent?: string | null
          user_balance_id?: string | null
          version: string
        }
        Update: {
          accepted_at?: string
          auth_user_id?: string | null
          email?: string | null
          id?: string
          ip_address?: string | null
          source?: string
          user_agent?: string | null
          user_balance_id?: string | null
          version?: string
        }
        Relationships: []
      }
      tg_asset_categories: {
        Row: {
          emoji: string
          is_active: boolean
          key: string
          name: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          emoji?: string
          is_active?: boolean
          key: string
          name: string
          sort?: number
        }
        Update: {
          emoji?: string
          is_active?: boolean
          key?: string
          name?: string
          sort?: number
        }
        Relationships: []
      }
      tg_asset_files: {
        Row: {
          asset_id: string
          bot_key: string
          created_at: string
          file_id: string
          file_unique_id: string | null
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          bot_key: string
          created_at?: string
          file_id: string
          file_unique_id?: string | null
        }
        Update: {
          asset_id?: string
          bot_key?: string
          created_at?: string
          file_id?: string
          file_unique_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tg_asset_files_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "tg_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      tg_assets: {
        Row: {
          bytes: number
          category: string
          code: string
          color: string
          content_hash: string | null
          created_at: string
          design: string
          emoji: string
          height: number | null
          id: string
          is_active: boolean
          is_builtin: boolean
          kind: string
          mime: string
          name: string
          preview_path: string | null
          storage_path: string | null
          transparent: boolean
          updated_at: string
          usage_note: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          bytes?: number
          category: string
          code: string
          color?: string
          content_hash?: string | null
          created_at?: string
          design?: string
          emoji?: string
          height?: number | null
          id?: string
          is_active?: boolean
          is_builtin?: boolean
          kind: string
          mime?: string
          name: string
          preview_path?: string | null
          storage_path?: string | null
          transparent?: boolean
          updated_at?: string
          usage_note?: string
          width?: number | null
        }
        Update: {
          bytes?: number
          category?: string
          code?: string
          color?: string
          content_hash?: string | null
          created_at?: string
          design?: string
          emoji?: string
          height?: number | null
          id?: string
          is_active?: boolean
          is_builtin?: boolean
          kind?: string
          mime?: string
          name?: string
          preview_path?: string | null
          storage_path?: string | null
          transparent?: boolean
          updated_at?: string
          usage_note?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tg_assets_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "tg_asset_categories"
            referencedColumns: ["key"]
          },
        ]
      }
      tg_button_icons: {
        Row: {
          emoji: string
          label: string
          profile: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          emoji: string
          label: string
          profile: string
          updated_at?: string
        }
        Update: {
          emoji?: string
          label?: string
          profile?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tg_button_icons_profile_fkey"
            columns: ["profile"]
            isOneToOne: false
            referencedRelation: "tg_visual_profiles"
            referencedColumns: ["key"]
          },
        ]
      }
      tg_visual_log: {
        Row: {
          asset_code: string
          bot_key: string
          chat_id: string
          created_at: string
          detail: string
          id: number
          method: string
          profile: string
          slot: string
          status: string
        }
        ComputedFields: never
        Insert: {
          asset_code?: string
          bot_key?: string
          chat_id?: string
          created_at?: string
          detail?: string
          id?: never
          method?: string
          profile?: string
          slot?: string
          status: string
        }
        Update: {
          asset_code?: string
          bot_key?: string
          chat_id?: string
          created_at?: string
          detail?: string
          id?: never
          method?: string
          profile?: string
          slot?: string
          status?: string
        }
        Relationships: []
      }
      tg_visual_profiles: {
        Row: {
          animations_enabled: boolean
          button_colors: boolean
          button_icons: boolean
          cooldown_seconds: number
          enabled: boolean
          headers_enabled: boolean
          key: string
          name: string
          sort: number
          theme: string
          updated_at: string
          use_shared: boolean
        }
        ComputedFields: never
        Insert: {
          animations_enabled?: boolean
          button_colors?: boolean
          button_icons?: boolean
          cooldown_seconds?: number
          enabled?: boolean
          headers_enabled?: boolean
          key: string
          name: string
          sort?: number
          theme?: string
          updated_at?: string
          use_shared?: boolean
        }
        Update: {
          animations_enabled?: boolean
          button_colors?: boolean
          button_icons?: boolean
          cooldown_seconds?: number
          enabled?: boolean
          headers_enabled?: boolean
          key?: string
          name?: string
          sort?: number
          theme?: string
          updated_at?: string
          use_shared?: boolean
        }
        Relationships: []
      }
      tg_visual_slots: {
        Row: {
          asset_id: string | null
          enabled: boolean
          profile: string
          slot: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          enabled?: boolean
          profile: string
          slot: string
          updated_at?: string
        }
        Update: {
          asset_id?: string | null
          enabled?: boolean
          profile?: string
          slot?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tg_visual_slots_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "tg_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tg_visual_slots_profile_fkey"
            columns: ["profile"]
            isOneToOne: false
            referencedRelation: "tg_visual_profiles"
            referencedColumns: ["key"]
          },
        ]
      }
      ticket_internal_notes: {
        Row: {
          author: string | null
          created_at: string
          id: string
          note: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          created_at?: string
          id?: string
          note: string
          ticket_id: string
        }
        Update: {
          author?: string | null
          created_at?: string
          id?: string
          note?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_internal_notes_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_message_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          sender_type: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          sender_type?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          sender_type?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "ticket_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_messages: {
        Row: {
          created_at: string
          deleted_at: string | null
          deleted_for: string[]
          id: string
          image_url: string | null
          is_deleted: boolean
          is_read: boolean
          message: string | null
          read_at: string | null
          reply_to_id: string | null
          sender_type: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          deleted_for?: string[]
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          is_read?: boolean
          message?: string | null
          read_at?: string | null
          reply_to_id?: string | null
          sender_type?: string
          ticket_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          deleted_for?: string[]
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          is_read?: boolean
          message?: string | null
          read_at?: string | null
          reply_to_id?: string | null
          sender_type?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "ticket_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_presence: {
        Row: {
          ticket_id: string
          updated_at: string
          user_last_seen_at: string | null
        }
        ComputedFields: never
        Insert: {
          ticket_id: string
          updated_at?: string
          user_last_seen_at?: string | null
        }
        Update: {
          ticket_id?: string
          updated_at?: string
          user_last_seen_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ticket_presence_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: true
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_quick_replies: {
        Row: {
          created_at: string
          id: string
          label: string
          message: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          message: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          message?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      ticket_typing: {
        Row: {
          is_typing: boolean
          sender_type: string
          ticket_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          is_typing?: boolean
          sender_type: string
          ticket_id: string
          updated_at?: string
        }
        Update: {
          is_typing?: boolean
          sender_type?: string
          ticket_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_typing_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      token_claims: {
        Row: {
          browser: string | null
          claimed_at: string
          device_info: string | null
          id: string
          token_id: string
        }
        ComputedFields: never
        Insert: {
          browser?: string | null
          claimed_at?: string
          device_info?: string | null
          id?: string
          token_id: string
        }
        Update: {
          browser?: string | null
          claimed_at?: string
          device_info?: string | null
          id?: string
          token_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "token_claims_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      token_fields: {
        Row: {
          created_at: string
          field_name: string
          field_value: string
          id: string
          token_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field_name: string
          field_value?: string
          id?: string
          token_id: string
        }
        Update: {
          created_at?: string
          field_name?: string
          field_value?: string
          id?: string
          token_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "token_fields_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      tokens: {
        Row: {
          claimed_at: string | null
          created_at: string
          id: string
          is_claimed: boolean
          product_id: string
          token_code: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          created_at?: string
          id?: string
          is_claimed?: boolean
          product_id: string
          token_code: string
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          id?: string
          is_claimed?: boolean
          product_id?: string
          token_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "tokens_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_entries: {
        Row: {
          id: string
          total_points: number
          total_wins: number
          tournament_id: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          total_points?: number
          total_wins?: number
          tournament_id: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          id?: string
          total_points?: number
          total_wins?: number
          tournament_id?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_entries_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          created_at: string
          description: string
          ends_at: string
          id: string
          is_active: boolean
          is_settled: boolean
          name: string
          prize_first: number
          prize_second: number
          prize_third: number
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          ends_at?: string
          id?: string
          is_active?: boolean
          is_settled?: boolean
          name?: string
          prize_first?: number
          prize_second?: number
          prize_third?: number
          starts_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          ends_at?: string
          id?: string
          is_active?: boolean
          is_settled?: boolean
          name?: string
          prize_first?: number
          prize_second?: number
          prize_third?: number
          starts_at?: string
        }
        Relationships: []
      }
      transaction_email_outbox: {
        Row: {
          attempts: number
          audience: string
          class: string
          created_at: string
          event: string
          event_key: string
          gmail_message_id: string | null
          id: string
          last_error: string | null
          payload: NonNullable<Json>
          recipient: string | null
          sent_at: string | null
          status: string
          updated_at: string
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          audience: string
          class?: string
          created_at?: string
          event: string
          event_key: string
          gmail_message_id?: string | null
          id?: string
          last_error?: string | null
          payload?: NonNullable<Json>
          recipient?: string | null
          sent_at?: string | null
          status?: string
          updated_at?: string
          visitor_id?: string | null
        }
        Update: {
          attempts?: number
          audience?: string
          class?: string
          created_at?: string
          event?: string
          event_key?: string
          gmail_message_id?: string | null
          id?: string
          last_error?: string | null
          payload?: NonNullable<Json>
          recipient?: string | null
          sent_at?: string | null
          status?: string
          updated_at?: string
          visitor_id?: string | null
        }
        Relationships: []
      }
      trusted_devices: {
        Row: {
          first_seen_at: string
          id: string
          label: string | null
          last_seen_at: string
          revoked_at: string | null
          token_hash: string
          user_balance_id: string
        }
        ComputedFields: never
        Insert: {
          first_seen_at?: string
          id?: string
          label?: string | null
          last_seen_at?: string
          revoked_at?: string | null
          token_hash: string
          user_balance_id: string
        }
        Update: {
          first_seen_at?: string
          id?: string
          label?: string | null
          last_seen_at?: string
          revoked_at?: string | null
          token_hash?: string
          user_balance_id?: string
        }
        Relationships: []
      }
      user_balances: {
        Row: {
          auth_user_id: string | null
          avatar_url: string | null
          balance: number
          bonus_balance: number
          created_at: string
          device_bound_at: string
          email: string | null
          id: string
          last_seen_at: string | null
          login_code: string | null
          member_effect_off: boolean
          name_change_count: number
          name_change_period: string | null
          password_hash: string | null
          phone: string
          theme_pref: string | null
          totp_backup_codes: string[]
          totp_enabled: boolean
          totp_pending_secret: string | null
          totp_secret: string | null
          updated_at: string
          username: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          avatar_url?: string | null
          balance?: number
          bonus_balance?: number
          created_at?: string
          device_bound_at?: string
          email?: string | null
          id?: string
          last_seen_at?: string | null
          login_code?: string | null
          member_effect_off?: boolean
          name_change_count?: number
          name_change_period?: string | null
          password_hash?: string | null
          phone?: string
          theme_pref?: string | null
          totp_backup_codes?: string[]
          totp_enabled?: boolean
          totp_pending_secret?: string | null
          totp_secret?: string | null
          updated_at?: string
          username: string
          visitor_id: string
        }
        Update: {
          auth_user_id?: string | null
          avatar_url?: string | null
          balance?: number
          bonus_balance?: number
          created_at?: string
          device_bound_at?: string
          email?: string | null
          id?: string
          last_seen_at?: string | null
          login_code?: string | null
          member_effect_off?: boolean
          name_change_count?: number
          name_change_period?: string | null
          password_hash?: string | null
          phone?: string
          theme_pref?: string | null
          totp_backup_codes?: string[]
          totp_enabled?: boolean
          totp_pending_secret?: string | null
          totp_secret?: string | null
          updated_at?: string
          username?: string
          visitor_id?: string
        }
        Relationships: []
      }
      user_chat_settings: {
        Row: {
          last_seen_at: string
          show_last_seen: boolean
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          last_seen_at?: string
          show_last_seen?: boolean
          updated_at?: string
          visitor_id: string
        }
        Update: {
          last_seen_at?: string
          show_last_seen?: boolean
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      user_cosmetics: {
        Row: {
          acquired_at: string
          cosmetic_id: string
          cosmetic_name: string
          cosmetic_type: string
          id: string
          is_equipped: boolean
          source: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          cosmetic_id: string
          cosmetic_name: string
          cosmetic_type: string
          id?: string
          is_equipped?: boolean
          source?: string | null
          visitor_id: string
        }
        Update: {
          acquired_at?: string
          cosmetic_id?: string
          cosmetic_name?: string
          cosmetic_type?: string
          id?: string
          is_equipped?: boolean
          source?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      user_follows: {
        Row: {
          created_at: string
          follower_visitor_id: string
          following_visitor_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_visitor_id: string
          following_visitor_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_visitor_id?: string
          following_visitor_id?: string
          id?: string
        }
        Relationships: []
      }
      user_game_credits: {
        Row: {
          created_at: string
          credits: number
          id: string
          unlimited_until: string | null
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits?: number
          id?: string
          unlimited_until?: string | null
          updated_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          credits?: number
          id?: string
          unlimited_until?: string | null
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      user_music_storage: {
        Row: {
          duration_days: number | null
          expires_at: string | null
          id: string
          package_id: string | null
          package_name: string | null
          price_paid: number | null
          purchase_ref: string | null
          redeemed_at: string
          storage_mb: number
          visitor_id: string
          voucher_code: string
        }
        ComputedFields: never
        Insert: {
          duration_days?: number | null
          expires_at?: string | null
          id?: string
          package_id?: string | null
          package_name?: string | null
          price_paid?: number | null
          purchase_ref?: string | null
          redeemed_at?: string
          storage_mb?: number
          visitor_id: string
          voucher_code: string
        }
        Update: {
          duration_days?: number | null
          expires_at?: string | null
          id?: string
          package_id?: string | null
          package_name?: string | null
          price_paid?: number | null
          purchase_ref?: string | null
          redeemed_at?: string
          storage_mb?: number
          visitor_id?: string
          voucher_code?: string
        }
        Relationships: []
      }
      user_pins: {
        Row: {
          created_at: string
          id: string
          pin_hash: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          pin_hash: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          pin_hash?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      user_power_ups: {
        Row: {
          auto_hint: number
          created_at: string
          double_xp_until: string | null
          extra_life: number
          id: string
          time_freeze: number
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          auto_hint?: number
          created_at?: string
          double_xp_until?: string | null
          extra_life?: number
          id?: string
          time_freeze?: number
          updated_at?: string
          visitor_id: string
        }
        Update: {
          auto_hint?: number
          created_at?: string
          double_xp_until?: string | null
          extra_life?: number
          id?: string
          time_freeze?: number
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_wa_notif_numbers: {
        Row: {
          created_at: string
          id: string
          is_paid: boolean
          label: string | null
          notify_deposit: boolean
          notify_login: boolean
          notify_purchase: boolean
          paid_until: string | null
          slot_index: number
          updated_at: string
          visitor_id: string
          wa_number: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_paid?: boolean
          label?: string | null
          notify_deposit?: boolean
          notify_login?: boolean
          notify_purchase?: boolean
          paid_until?: string | null
          slot_index?: number
          updated_at?: string
          visitor_id: string
          wa_number: string
        }
        Update: {
          created_at?: string
          id?: string
          is_paid?: boolean
          label?: string | null
          notify_deposit?: boolean
          notify_login?: boolean
          notify_purchase?: boolean
          paid_until?: string | null
          slot_index?: number
          updated_at?: string
          visitor_id?: string
          wa_number?: string
        }
        Relationships: []
      }
      user_wa_notif_prefs: {
        Row: {
          created_at: string
          id: string
          notify_deposit: boolean
          notify_login: boolean
          notify_purchase: boolean
          updated_at: string
          visitor_id: string
          wa_number: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notify_deposit?: boolean
          notify_login?: boolean
          notify_purchase?: boolean
          updated_at?: string
          visitor_id: string
          wa_number?: string
        }
        Update: {
          created_at?: string
          id?: string
          notify_deposit?: boolean
          notify_login?: boolean
          notify_purchase?: boolean
          updated_at?: string
          visitor_id?: string
          wa_number?: string
        }
        Relationships: []
      }
      wa_admin_audit_log: {
        Row: {
          action: string
          actor_phone: string
          actor_role: string | null
          created_at: string
          detail: NonNullable<Json>
          id: string
          result: string
          target: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_phone: string
          actor_role?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          result?: string
          target?: string | null
        }
        Update: {
          action?: string
          actor_phone?: string
          actor_role?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          result?: string
          target?: string | null
        }
        Relationships: []
      }
      wa_admin_pending: {
        Row: {
          action: string
          actor_phone: string
          created_at: string
          expires_at: string
          params: NonNullable<Json>
          summary: string | null
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_phone: string
          created_at?: string
          expires_at: string
          params?: NonNullable<Json>
          summary?: string | null
          token: string
          used_at?: string | null
        }
        Update: {
          action?: string
          actor_phone?: string
          created_at?: string
          expires_at?: string
          params?: NonNullable<Json>
          summary?: string | null
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      wa_bot_admins: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          label: string | null
          phone: string
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string | null
          phone: string
          role?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string | null
          phone?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      wa_bot_command_stats: {
        Row: {
          actor_hash: string | null
          category: string
          command: string
          created_at: string
          error: string | null
          id: string
          latency_ms: number | null
          ok: boolean
        }
        ComputedFields: never
        Insert: {
          actor_hash?: string | null
          category?: string
          command: string
          created_at?: string
          error?: string | null
          id?: string
          latency_ms?: number | null
          ok?: boolean
        }
        Update: {
          actor_hash?: string | null
          category?: string
          command?: string
          created_at?: string
          error?: string | null
          id?: string
          latency_ms?: number | null
          ok?: boolean
        }
        Relationships: []
      }
      wa_bot_health: {
        Row: {
          command_errors: number
          control_request: string | null
          cpu_load: number | null
          id: string
          last_error: string | null
          memory_mb: number | null
          message_errors: number
          reconnect_count: number
          started_at: string | null
          status: string | null
          updated_at: string
          version: string | null
        }
        ComputedFields: never
        Insert: {
          command_errors?: number
          control_request?: string | null
          cpu_load?: number | null
          id?: string
          last_error?: string | null
          memory_mb?: number | null
          message_errors?: number
          reconnect_count?: number
          started_at?: string | null
          status?: string | null
          updated_at?: string
          version?: string | null
        }
        Update: {
          command_errors?: number
          control_request?: string | null
          cpu_load?: number | null
          id?: string
          last_error?: string | null
          memory_mb?: number | null
          message_errors?: number
          reconnect_count?: number
          started_at?: string | null
          status?: string | null
          updated_at?: string
          version?: string | null
        }
        Relationships: []
      }
      wa_bot_packages: {
        Row: {
          created_at: string
          duration_hours: number
          id: string
          is_active: boolean
          name: string
          price: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_hours?: number
          id?: string
          is_active?: boolean
          name: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          duration_hours?: number
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      wa_bot_subscriptions: {
        Row: {
          bot_name: string
          created_at: string
          expires_at: string | null
          id: string
          package_id: string | null
          price_paid: number
          qr_code_url: string | null
          session_id: string | null
          starts_at: string | null
          status: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          bot_name?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          package_id?: string | null
          price_paid?: number
          qr_code_url?: string | null
          session_id?: string | null
          starts_at?: string | null
          status?: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          bot_name?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          package_id?: string | null
          price_paid?: number
          qr_code_url?: string | null
          session_id?: string | null
          starts_at?: string | null
          status?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wa_bot_subscriptions_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "wa_bot_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      wa_notification_configs: {
        Row: {
          created_at: string
          enabled: boolean
          event_type: string
          id: string
          template: string
          updated_at: string
          wa_number: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          event_type: string
          id?: string
          template?: string
          updated_at?: string
          wa_number?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          event_type?: string
          id?: string
          template?: string
          updated_at?: string
          wa_number?: string
        }
        Relationships: []
      }
      wa_notification_queue: {
        Row: {
          channel: string
          created_at: string
          event_type: string
          id: string
          notify_visitor_id: string
          status: string
          text: string | null
          wa_number: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          event_type: string
          id?: string
          notify_visitor_id: string
          status?: string
          text?: string | null
          wa_number?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          event_type?: string
          id?: string
          notify_visitor_id?: string
          status?: string
          text?: string | null
          wa_number?: string | null
        }
        Relationships: []
      }
      wa_outbox: {
        Row: {
          created_at: string
          error: string | null
          id: string
          message: string
          phone: string
          related_id: string | null
          sent_at: string | null
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          id?: string
          message: string
          phone: string
          related_id?: string | null
          sent_at?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          message?: string
          phone?: string
          related_id?: string | null
          sent_at?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      wa_peer_phone_mappings: {
        Row: {
          created_at: string
          id: string
          last_seen_at: string
          peer_jid: string
          phone: string
          source: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_seen_at?: string
          peer_jid: string
          phone: string
          source?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          last_seen_at?: string
          peer_jid?: string
          phone?: string
          source?: string | null
        }
        Relationships: []
      }
      wa_slot_payments: {
        Row: {
          amount: number
          created_at: string
          expires_at: string
          id: string
          method: string
          paid_at: string
          slot_index: number
          status: string
          trx_id: string | null
          visitor_id: string
          wa_number: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          expires_at: string
          id?: string
          method?: string
          paid_at?: string
          slot_index: number
          status?: string
          trx_id?: string | null
          visitor_id: string
          wa_number: string
        }
        Update: {
          amount?: number
          created_at?: string
          expires_at?: string
          id?: string
          method?: string
          paid_at?: string
          slot_index?: number
          status?: string
          trx_id?: string | null
          visitor_id?: string
          wa_number?: string
        }
        Relationships: []
      }
      wallet_mfa_sessions: {
        Row: {
          auth_user_id: string
          session_id: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id: string
          session_id: string
          verified_at?: string
        }
        Update: {
          auth_user_id?: string
          session_id?: string
          verified_at?: string
        }
        Relationships: []
      }
      weekly_challenge_progress: {
        Row: {
          challenge_id: string
          claimed_at: string | null
          current_value: number
          id: string
          is_completed: boolean
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          claimed_at?: string | null
          current_value?: number
          id?: string
          is_completed?: boolean
          updated_at?: string
          visitor_id: string
        }
        Update: {
          challenge_id?: string
          claimed_at?: string | null
          current_value?: number
          id?: string
          is_completed?: boolean
          updated_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_challenge_progress_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "weekly_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_challenges: {
        Row: {
          challenge_type: string
          created_at: string
          description: string
          ends_at: string
          id: string
          is_active: boolean
          reward_coins: number
          reward_label: string
          starts_at: string
          target_value: number
          title: string
        }
        ComputedFields: never
        Insert: {
          challenge_type: string
          created_at?: string
          description?: string
          ends_at?: string
          id?: string
          is_active?: boolean
          reward_coins?: number
          reward_label?: string
          starts_at?: string
          target_value?: number
          title: string
        }
        Update: {
          challenge_type?: string
          created_at?: string
          description?: string
          ends_at?: string
          id?: string
          is_active?: boolean
          reward_coins?: number
          reward_label?: string
          starts_at?: string
          target_value?: number
          title?: string
        }
        Relationships: []
      }
      weekly_leaderboard_claims: {
        Row: {
          claimed_at: string
          id: string
          rank_position: number
          reward_label: string
          reward_type: string
          reward_value: number
          visitor_id: string
          voucher_code: string | null
          week_start: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          id?: string
          rank_position: number
          reward_label?: string
          reward_type: string
          reward_value?: number
          visitor_id: string
          voucher_code?: string | null
          week_start: string
        }
        Update: {
          claimed_at?: string
          id?: string
          rank_position?: number
          reward_label?: string
          reward_type?: string
          reward_value?: number
          visitor_id?: string
          voucher_code?: string | null
          week_start?: string
        }
        Relationships: []
      }
      weekly_leaderboard_rewards: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          rank_position: number
          reward_label: string
          reward_type: string
          reward_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          rank_position: number
          reward_label?: string
          reward_type?: string
          reward_value?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          rank_position?: number
          reward_label?: string
          reward_type?: string
          reward_value?: number
          updated_at?: string
        }
        Relationships: []
      }
      weekly_quest_progress: {
        Row: {
          claimed_at: string | null
          created_at: string
          current_value: number
          id: string
          is_completed: boolean
          quest_id: string
          updated_at: string
          visitor_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          is_completed?: boolean
          quest_id: string
          updated_at?: string
          visitor_id: string
          week_start: string
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          is_completed?: boolean
          quest_id?: string
          updated_at?: string
          visitor_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_quest_progress_quest_id_fkey"
            columns: ["quest_id"]
            isOneToOne: false
            referencedRelation: "weekly_quests"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_quests: {
        Row: {
          created_at: string
          description: string
          difficulty: string
          icon: string
          id: string
          is_active: boolean
          quest_type: string
          reward_coins: number
          reward_gems: number
          reward_saldo_in: number
          reward_xp: number
          sort_order: number
          target_value: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          difficulty?: string
          icon?: string
          id?: string
          is_active?: boolean
          quest_type: string
          reward_coins?: number
          reward_gems?: number
          reward_saldo_in?: number
          reward_xp?: number
          sort_order?: number
          target_value?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          difficulty?: string
          icon?: string
          id?: string
          is_active?: boolean
          quest_type?: string
          reward_coins?: number
          reward_gems?: number
          reward_saldo_in?: number
          reward_xp?: number
          sort_order?: number
          target_value?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      weekly_spin_event_settings: {
        Row: {
          admin_note: string
          banner_color: string
          banner_description: string
          banner_title: string
          cost_coins: number
          cost_gems: number
          cost_idr: number
          created_at: string
          event_days: number
          event_ends_at: string | null
          event_starts_at: string | null
          free_spin_per_week: number
          id: string
          is_active: boolean
          max_spin_per_week: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          banner_color?: string
          banner_description?: string
          banner_title?: string
          cost_coins?: number
          cost_gems?: number
          cost_idr?: number
          created_at?: string
          event_days?: number
          event_ends_at?: string | null
          event_starts_at?: string | null
          free_spin_per_week?: number
          id?: string
          is_active?: boolean
          max_spin_per_week?: number
          updated_at?: string
        }
        Update: {
          admin_note?: string
          banner_color?: string
          banner_description?: string
          banner_title?: string
          cost_coins?: number
          cost_gems?: number
          cost_idr?: number
          created_at?: string
          event_days?: number
          event_ends_at?: string | null
          event_starts_at?: string | null
          free_spin_per_week?: number
          id?: string
          is_active?: boolean
          max_spin_per_week?: number
          updated_at?: string
        }
        Relationships: []
      }
      weekly_spin_wheel_segments: {
        Row: {
          color: string
          created_at: string
          icon: string
          id: string
          is_active: boolean
          label: string
          rarity: string
          reward_type: string
          reward_value: number
          sort_order: number
          updated_at: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          label: string
          rarity?: string
          reward_type?: string
          reward_value?: number
          sort_order?: number
          updated_at?: string
          weight?: number
        }
        Update: {
          color?: string
          created_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          label?: string
          rarity?: string
          reward_type?: string
          reward_value?: number
          sort_order?: number
          updated_at?: string
          weight?: number
        }
        Relationships: []
      }
      wholesale_prices: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          min_quantity: number
          price_per_item: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_type?: string
          id?: string
          min_quantity?: number
          price_per_item?: number
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          min_quantity?: number
          price_per_item?: number
        }
        Relationships: []
      }
    }
    Views: {
      game_profiles_public: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          description: string | null
          display_name: string | null
          id: string | null
          is_guest: boolean | null
          updated_at: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          description?: string | null
          display_name?: string | null
          id?: string | null
          is_guest?: boolean | null
          updated_at?: string | null
          visitor_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          description?: string | null
          display_name?: string | null
          id?: string | null
          is_guest?: boolean | null
          updated_at?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      royale_all_spins: {
        Row: {
          created_at: string | null
          is_jackpot: boolean | null
          rarity: string | null
          reward_label: string | null
          reward_value: number | null
          source: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      streak_leaderboard: {
        Row: {
          avatar_url: string | null
          current_streak: number | null
          display_name: string | null
          id: string | null
          longest_streak: number | null
          total_bonus_points: number | null
          total_claims: number | null
          visitor_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      streak_profiles_public: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          description: string | null
          id: string | null
          updated_at: string | null
          username: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          updated_at?: string | null
          username?: string | null
          visitor_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          updated_at?: string | null
          username?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      user_balances_public: {
        Row: {
          avatar_url: string | null
          balance: number | null
          bonus_balance: number | null
          created_at: string | null
          email: string | null
          id: string | null
          phone: string | null
          updated_at: string | null
          username: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          balance?: number | null
          bonus_balance?: number | null
          created_at?: string | null
          email?: string | null
          id?: string | null
          phone?: string | null
          updated_at?: string | null
          username?: string | null
          visitor_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          balance?: number | null
          bonus_balance?: number | null
          created_at?: string | null
          email?: string | null
          id?: string | null
          phone?: string | null
          updated_at?: string | null
          username?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _account_pay: {
        Args: {
          p_desc: string
          p_final: number
          p_ref: string
          p_source: string
          p_visitor_id: string
        }
        Returns: Json
      }
      _admin_log: {
        Args: {
          p_action: string
          p_after: Json
          p_before: Json
          p_reason: string
        }
        Returns: undefined
      }
      _member_period: {
        Args: { p_tier: string; p_visitor_id: string }
        Returns: Record<string, unknown>
      }
      _music_storage_active_mb: {
        Args: { p_visitor_id: string }
        Returns: number
      }
      _store_account_id: { Args: { p_visitor_id: string }; Returns: string }
      _store_active_subs: {
        Args: { p_visitor_id: string }
        Returns: {
          buyer_balance_id: string | null
          created_at: string
          discount_applied: number | null
          duration_days: number
          ended_at: string | null
          ended_reason: string | null
          expires_at: string
          gifted_by_balance_id: string | null
          gifted_by_name: string | null
          id: string
          is_active: boolean
          list_price: number | null
          lock_reason: string | null
          locked_until: string | null
          plan_id: string | null
          plan_name: string
          price_paid: number
          purchase_ref: string | null
          quantity: number
          recipient_username: string | null
          starts_at: string
          tier: string
          trx_id: string | null
          user_balance_id: string | null
          visitor_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "store_premium_subscriptions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      _store_membership_change: {
        Args: { p_tier: string; p_ub: string }
        Returns: Json
      }
      _store_membership_v4_defaults: { Args: { p_tier: string }; Returns: Json }
      _streak_active_until: { Args: { p_visitor_id: string }; Returns: string }
      _streak_autoclaim: { Args: { p_visitor_id: string }; Returns: undefined }
      _ticket_owner_ok: {
        Args: {
          p_owner: string
          p_ticket: Omit<
            Database["public"]["Tables"]["support_tickets"]["Row"],
            Database["public"]["Tables"]["support_tickets"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      _tier_label: { Args: { p_tier: string }; Returns: string }
      add_account_credits: {
        Args: { p_amount: number; p_visitor_id: string }
        Returns: number
      }
      add_account_gems: {
        Args: { p_amount: number; p_visitor_id: string }
        Returns: number
      }
      add_bonus_balance: {
        Args: { p_amount: number; p_visitor_id: string }
        Returns: number
      }
      add_topup_bonus_to_saldo_in: {
        Args: { p_amount: number; p_visitor_id: string }
        Returns: number
      }
      admin_adjust_balance: {
        Args: {
          p_amount: number
          p_mode: string
          p_note?: string
          p_tx_type?: string
          p_visitor_id: string
        }
        Returns: Json
      }
      admin_approve_deposit: { Args: { p_deposit_id: string }; Returns: Json }
      admin_heartbeat: { Args: Record<PropertyKey, never>; Returns: undefined }
      admin_membership_report: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_new_year_report: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_order_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_post_like: {
        Args: { p_liked: boolean; p_post_id: string }
        Returns: number
      }
      admin_product_analytics: {
        Args: Record<PropertyKey, never>
        Returns: {
          cart_added: number
          product_id: string
          purchases: number
          revenue: number
          views: number
          wishlist: number
        }[]
      }
      admin_reject_deposit: {
        Args: { p_deposit_id: string; p_reason: string }
        Returns: Json
      }
      admin_save_discount_event: {
        Args: {
          p_enabled: boolean
          p_ends: string
          p_id: string
          p_percent: number
          p_starts: string
          p_title: string
        }
        Returns: Json
      }
      admin_set_event_limits: {
        Args: { p_id: string; p_max_cut: number; p_max_tx: number }
        Returns: Json
      }
      admin_set_new_year_config: { Args: { p_config: Json }; Returns: Json }
      admin_set_product_plus_eligible: {
        Args: { p_on: boolean; p_product_id: string }
        Returns: boolean
      }
      admin_set_product_ultimate_eligible: {
        Args: { p_on: boolean; p_product_id: string }
        Returns: undefined
      }
      admin_set_store_membership_config: {
        Args: { p_config: Json; p_tier: string }
        Returns: Json
      }
      admin_set_store_plus_config: { Args: { p_config: Json }; Returns: Json }
      admin_set_store_premium_benefits: {
        Args: { p_config: Json }
        Returns: Json
      }
      admin_ticket_user_presence: {
        Args: { p_ticket_id: string }
        Returns: Json
      }
      anon_chat_end_session: {
        Args: { p_session: string; p_visitor: string }
        Returns: undefined
      }
      anon_chat_find_or_queue: {
        Args: {
          p_interest: string
          p_my_gender: string
          p_nickname: string
          p_pref_gender: string
          p_visitor: string
        }
        Returns: {
          partner_gender: string
          partner_nickname: string
          queued: boolean
          session_id: string
        }[]
      }
      anon_chat_leave_queue: { Args: { p_visitor: string }; Returns: undefined }
      anon_chat_log_match: {
        Args: {
          p_partner: string
          p_partner_nick: string
          p_session: string
          p_visitor: string
        }
        Returns: undefined
      }
      anon_chat_mark_delivered: {
        Args: { p_session: string; p_visitor: string }
        Returns: undefined
      }
      anon_chat_mark_read: {
        Args: { p_session: string; p_visitor: string }
        Returns: undefined
      }
      anon_chat_respond_friend_request: {
        Args: {
          p_accept: boolean
          p_my_nickname: string
          p_request_id: string
          p_visitor: string
        }
        Returns: undefined
      }
      anon_chat_send_friend_request: {
        Args: {
          p_from_nickname: string
          p_from_visitor: string
          p_session_id: string
          p_to_nickname: string
          p_to_visitor: string
        }
        Returns: {
          already_friend: boolean
          already_pending: boolean
          request_id: string
        }[]
      }
      anon_chat_start_friend_session: {
        Args: {
          p_friend_visitor: string
          p_my_gender: string
          p_my_nickname: string
          p_visitor: string
        }
        Returns: {
          partner_gender: string
          partner_nickname: string
          session_id: string
        }[]
      }
      apk_premium_key_result: {
        Args: {
          _counted: boolean
          _exhausted_until: string
          _id: string
          _limit: number
          _limit_source: string
          _message: string
          _outcome: string
          _remaining: number
          _remaining_source: string
        }
        Returns: undefined
      }
      apk_premium_pick_key: {
        Args: { _exclude: string[]; _mode: string; _provider: string }
        Returns: {
          id: string
          key_enc: string
          label: string
        }[]
      }
      auth_user_by_email: {
        Args: { p_email: string }
        Returns: {
          confirmed: boolean
          id: string
        }[]
      }
      auto_cancel_expired_deposits: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      bot_record_update: {
        Args: {
          p_bot: string
          p_is_command: boolean
          p_update: number
          p_user: number
        }
        Returns: boolean
      }
      bot_rental_admin_extend: {
        Args: {
          p_admin: string
          p_reason: string
          p_rental: string
          p_seconds: number
        }
        Returns: Json
      }
      bot_rental_purchase: {
        Args: {
          p_kind: string
          p_plan_code: string
          p_request_id: string
          p_slots: number
          p_voucher: string
          p_wallet: string
        }
        Returns: Json
      }
      bot_rental_quote: {
        Args: {
          p_kind: string
          p_plan_code: string
          p_slots: number
          p_voucher: string
          p_wallet: string
        }
        Returns: Json
      }
      bot_rental_tick: { Args: Record<PropertyKey, never>; Returns: Json }
      bump_music_quest_event: {
        Args: { p_quest_type: string; p_visitor_id: string }
        Returns: undefined
      }
      bump_music_share_quest: {
        Args: { p_visitor_id: string }
        Returns: undefined
      }
      buy_point_booster: {
        Args: {
          p_duration: string
          p_multiplier: number
          p_purchase_ref: string
          p_visitor_id: string
          p_wallet_id: string
        }
        Returns: Json
      }
      buy_streak_freeze: {
        Args: { p_request_id: string; p_source: string; p_visitor_id: string }
        Returns: Json
      }
      buyer_cancel_order: {
        Args: { p_order_id: string; p_visitor_id: string }
        Returns: boolean
      }
      buyer_cart_save_later: {
        Args: { p_cart_id: string; p_saved: boolean; p_visitor_id: string }
        Returns: undefined
      }
      buyer_cart_update: {
        Args: { p_product_id: string; p_qty: number; p_visitor_id: string }
        Returns: undefined
      }
      buyer_catalog: {
        Args: {
          p_product_id?: string
          p_store_id?: string
          p_visitor_id: string
        }
        Returns: Json
      }
      buyer_checkout: {
        Args: {
          p_buyer_note?: string
          p_cart_ids: string[]
          p_checkout_ref?: string
          p_pin: string
          p_store_id: string
          p_visitor_id: string
          p_voucher_code?: string
        }
        Returns: Json
      }
      buyer_report_product: {
        Args: {
          p_detail?: string
          p_product_id: string
          p_reason: string
          p_visitor_id: string
        }
        Returns: number
      }
      buyer_review_order: {
        Args: {
          p_comment?: string
          p_order_id: string
          p_rating: number
          p_visitor_id: string
        }
        Returns: string
      }
      buyer_review_order_v2: {
        Args: {
          p_comment?: string
          p_order_id: string
          p_photo?: string
          p_rating: number
          p_visitor_id: string
        }
        Returns: string
      }
      buyer_toggle_saved: {
        Args: { p_id: string; p_kind: string; p_visitor_id: string }
        Returns: boolean
      }
      claim_daily_premium_voucher: {
        Args: { p_visitor_id: string }
        Returns: {
          expires_at: string
          message: string
          success: boolean
          voucher_code: string
        }[]
      }
      claim_music_quest: {
        Args: { p_quest_id: string; p_visitor_id: string }
        Returns: {
          coins_added: number
          message: string
          success: boolean
        }[]
      }
      claim_profile_reward: {
        Args: { p_reward_id: string; p_visitor_id: string }
        Returns: Json
      }
      claim_store_plus_reward: {
        Args: { p_kind: string; p_visitor_id: string }
        Returns: Json
      }
      claim_store_premium_reward: {
        Args: { p_kind: string; p_visitor_id: string }
        Returns: Json
      }
      claim_streak_voucher_atomic: {
        Args: { p_code: string; p_ub_id: string; p_visitor_id: string }
        Returns: Json
      }
      confess_checkout: { Args: { p: Json }; Returns: Json }
      confess_claim_mission: {
        Args: {
          p_gems: number
          p_key: string
          p_label: string
          p_period: string
          p_visitor: string
        }
        Returns: number
      }
      confess_price_for: { Args: { p_n: number }; Returns: number }
      confess_promo_status: { Args: { p_ub: string }; Returns: Json }
      confess_react_special: {
        Args: { p_cost: number; p_visitor: string; p_wall: string }
        Returns: number
      }
      consume_balance_with_bonus: {
        Args: { p_amount: number; p_visitor_id: string }
        Returns: {
          new_balance: number
          new_bonus_balance: number
          used_bonus: number
          used_main: number
        }[]
      }
      consume_main_balance_only: {
        Args: { p_amount: number; p_balance_id: string }
        Returns: number
      }
      create_deposit_atomic: {
        Args: {
          p_amount: number
          p_method: string
          p_trx_id: string
          p_username: string
          p_visitor_id: string
        }
        Returns: Json
      }
      create_notification: {
        Args: {
          p_message: string
          p_related_id?: string
          p_title: string
          p_type?: string
          p_visitor_id: string
        }
        Returns: string
      }
      current_wallet_id: { Args: Record<PropertyKey, never>; Returns: string }
      delete_my_notifications: {
        Args: { p_ids?: string[]; p_visitor_id: string }
        Returns: number
      }
      deposit_bonus_amount: { Args: { p_amount: number }; Returns: number }
      email_otp_issue: {
        Args: {
          p_cooldown_seconds?: number
          p_email: string
          p_hash: string
          p_max_per_hour?: number
          p_purpose: string
          p_ttl_seconds?: number
        }
        Returns: Json
      }
      email_otp_verify: {
        Args: {
          p_email: string
          p_hash: string
          p_max_attempts?: number
          p_purpose: string
        }
        Returns: Json
      }
      email_reset_claim: { Args: { p_hash: string }; Returns: Json }
      email_reset_issue: {
        Args: {
          p_cooldown_seconds?: number
          p_email: string
          p_hash: string
          p_max_per_hour?: number
          p_ttl_seconds?: number
          p_user: string
        }
        Returns: Json
      }
      ensure_music_daily_quests: {
        Args: { p_visitor_id: string }
        Returns: {
          created_at: string
          current_value: number
          id: string
          is_claimed: boolean
          is_completed: boolean
          quest_date: string
          quest_type: string
          reward_coins: number
          target_value: number
          visitor_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "music_daily_quests"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      event_discount_cut: { Args: { p_price: number }; Returns: number }
      event_discount_info: {
        Args: { p_kind?: string; p_visitor_id: string }
        Returns: Json
      }
      event_discount_pct: { Args: Record<PropertyKey, never>; Returns: number }
      event_discount_pct_at: { Args: { p_at: string }; Returns: number }
      galau_end_session: {
        Args: { p_session: string; p_visitor: string }
        Returns: undefined
      }
      galau_find_match: {
        Args: { p_mood: string; p_nickname: string; p_visitor: string }
        Returns: {
          partner_mood: string
          partner_nickname: string
          partner_visitor: string
          session_id: string
        }[]
      }
      game_credit_quote: {
        Args: { p_package_id: string; p_visitor_id: string; p_voucher: string }
        Returns: Json
      }
      gem_purchase_pay: {
        Args: {
          p_account_id: string
          p_description: string
          p_gems: number
          p_package_id: string
          p_ref?: string
          p_source: string
          p_total: number
          p_visitor_id: string
        }
        Returns: Json
      }
      generate_follow_voucher: {
        Args: { p_visitor_id: string }
        Returns: {
          already_claimed: boolean
          code: string
          discount_amount: number
          expires_at: string
        }[]
      }
      get_account_ban_info: {
        Args: { p_visitor_id: string }
        Returns: {
          banned_by: string
          banned_until: string
          created_at: string
          id: string
          is_permanent: boolean
          reason: string
        }[]
      }
      get_account_credits: { Args: { p_visitor_id: string }; Returns: number }
      get_account_gems: { Args: { p_visitor_id: string }; Returns: number }
      get_account_music_xp: {
        Args: { p_visitor_id: string }
        Returns: {
          level: string
          total_seconds: number
        }[]
      }
      get_account_status: { Args: { p_visitor_id: string }; Returns: Json }
      get_active_user_balance_id: {
        Args: { p_visitor_id: string }
        Returns: string
      }
      get_admin_response_rate: {
        Args: Record<PropertyKey, never>
        Returns: {
          rate: number
          replied_chats: number
          total_chats: number
        }[]
      }
      get_deposit_bonus_preview: { Args: { p_amount: number }; Returns: Json }
      get_member_deposit_preview: {
        Args: { p_amount: number; p_deposit_id?: string; p_visitor_id: string }
        Returns: Json
      }
      get_music_wrapped: {
        Args: { p_days?: number; p_visitor_id: string }
        Returns: {
          top_artist: string
          top_artist_seconds: number
          top_song_artist: string
          top_song_seconds: number
          top_song_title: string
          total_seconds: number
          unique_songs: number
        }[]
      }
      get_my_notifications: {
        Args: { p_limit?: number; p_visitor_id: string }
        Returns: {
          created_at: string
          id: string
          is_read: boolean
          message: string | null
          related_id: string | null
          title: string
          type: string
          visitor_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "notifications"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_premium_quest_info: {
        Args: { p_visitor_id: string }
        Returns: {
          can_trial: boolean
          expires_at: string
          is_active: boolean
          is_permanent: boolean
          plan_name: string
          seconds_left: number
        }[]
      }
      get_song_top_fans: {
        Args: { p_limit?: number; p_song_id: string; p_song_type?: string }
        Returns: {
          display_name: string
          rank: number
          total_seconds: number
          visitor_id: string
        }[]
      }
      get_song_top_fans_account: {
        Args: { p_limit?: number; p_song_id: string; p_song_type?: string }
        Returns: {
          account_key: string
          display_name: string
          rank: number
          total_seconds: number
          visitor_id: string
        }[]
      }
      get_store_membership_config: { Args: { p_tier: string }; Returns: Json }
      get_store_plus_config: { Args: Record<PropertyKey, never>; Returns: Json }
      get_store_plus_info: { Args: { p_visitor_id: string }; Returns: Json }
      get_store_plus_state: { Args: { p_visitor_id: string }; Returns: Json }
      get_store_premium_benefits: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_store_premium_claims: {
        Args: { p_visitor_id: string }
        Returns: Json
      }
      get_store_premium_info: {
        Args: { p_visitor_id: string }
        Returns: {
          days_left: number
          expires_at: string
          is_locked: boolean
          is_premium: boolean
          lock_reason: string
          locked_until: string
          plan_name: string
        }[]
      }
      get_streak_autoclaim_status: {
        Args: { p_visitor_id: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_sponsor_views: {
        Args: { sponsor_id: string }
        Returns: undefined
      }
      is_account_banned: { Args: { p_visitor_id: string }; Returns: boolean }
      is_admin_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_premium_quest_active: {
        Args: { p_visitor_id: string }
        Returns: boolean
      }
      is_registered_balance_visitor: {
        Args: { p_visitor_id: string }
        Returns: boolean
      }
      is_store_plus: { Args: { p_visitor_id: string }; Returns: boolean }
      is_store_premium: { Args: { p_visitor_id: string }; Returns: boolean }
      log_song_listen: {
        Args: {
          p_seconds: number
          p_song_artist: string
          p_song_id: string
          p_song_title: string
          p_song_type: string
          p_visitor_id: string
        }
        Returns: undefined
      }
      mark_notifications_read: {
        Args: { p_ids: string[]; p_visitor_id: string }
        Returns: undefined
      }
      member_purchase_pct: {
        Args: { p_kind?: string; p_visitor_id: string }
        Returns: number
      }
      music_feed: { Args: { p_limit?: number }; Returns: Json }
      music_home_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      music_storage_quote: {
        Args: { p_package_id: string; p_voucher: string }
        Returns: Json
      }
      my_active_user_balance_id: {
        Args: { p_visitor_id: string }
        Returns: string
      }
      new_year_claim: { Args: { p_kind: string; p_ub: string }; Returns: Json }
      new_year_config: { Args: Record<PropertyKey, never>; Returns: Json }
      new_year_state: { Args: { p_ub: string }; Returns: Json }
      new_year_voucher_sweep: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      pin_account_visitor_id: {
        Args: { p_visitor_id: string }
        Returns: string
      }
      pin_hash_matches: {
        Args: { p_pin: string; p_stored: string }
        Returns: boolean
      }
      pin_linked_visitor_ids: {
        Args: { p_visitor_id: string }
        Returns: string[]
      }
      point_booster_price: {
        Args: { p_duration: string; p_multiplier: number }
        Returns: number
      }
      premium_quest_period_start: {
        Args: { p_period: string }
        Returns: string
      }
      process_deposit_atomic: {
        Args: { p_action: string; p_deposit_id: string; p_reason?: string }
        Returns: Json
      }
      purchase_bundle_atomic: {
        Args: {
          p_package_id: string
          p_ref: string
          p_source: string
          p_visitor_id: string
        }
        Returns: Json
      }
      purchase_discount_preview: {
        Args: { p_kind?: string; p_visitor_id: string }
        Returns: Json
      }
      purchase_game_credits: {
        Args: {
          p_package_id: string
          p_ref: string
          p_source: string
          p_visitor_id: string
          p_voucher: string
        }
        Returns: Json
      }
      purchase_music_storage: {
        Args: {
          p_package_id: string
          p_ref: string
          p_source: string
          p_visitor_id: string
          p_voucher: string
        }
        Returns: Json
      }
      purchase_streak_plan_atomic: {
        Args: {
          p_package_id: string
          p_ref: string
          p_source: string
          p_visitor_id: string
          p_voucher: string
        }
        Returns: Json
      }
      recalc_product_stock: {
        Args: { p_product_id: string }
        Returns: undefined
      }
      refund_main_balance_only: {
        Args: { p_amount: number; p_balance_id: string }
        Returns: number
      }
      register_comment_violation: {
        Args: { p_reason: string; p_visitor_id: string }
        Returns: {
          restricted_until: string
          violation_count: number
        }[]
      }
      report_chat_violation: {
        Args: { p_detail: string; p_kind: string; p_visitor_id: string }
        Returns: number
      }
      roll_streak_lucky_bonus: {
        Args: { p_ref: string; p_visitor_id: string }
        Returns: Json
      }
      royale_leaderboard: {
        Args: { p_limit?: number; p_metric?: string; p_visitor_id?: string }
        Returns: Json
      }
      royale_mask_name: { Args: { p: string }; Returns: string }
      royale_my_summary: {
        Args: { p_limit?: number; p_visitor_id: string }
        Returns: Json
      }
      royale_pool_add: {
        Args: { p_amount: number; p_seed?: number }
        Returns: number
      }
      royale_pool_take: {
        Args: { p_min: number; p_pct: number; p_seed?: number }
        Returns: number
      }
      royale_try_lock: {
        Args: { p_key: string; p_seconds?: number }
        Returns: boolean
      }
      royale_unlock: { Args: { p_key: string }; Returns: undefined }
      sc_context: {
        Args: { p_thread_id: string; p_visitor_id: string }
        Returns: Json
      }
      sc_delete: {
        Args: { p_message_id: string; p_visitor_id: string }
        Returns: undefined
      }
      sc_edit: {
        Args: { p_message: string; p_message_id: string; p_visitor_id: string }
        Returns: undefined
      }
      sc_list: { Args: { p_role: string; p_visitor_id: string }; Returns: Json }
      sc_messages: {
        Args: { p_thread_id: string; p_visitor_id: string }
        Returns: Json
      }
      sc_note_save: {
        Args: { p_note: string; p_thread_id: string; p_visitor_id: string }
        Returns: undefined
      }
      sc_report: {
        Args: {
          p_description: string
          p_order_id: string
          p_thread_id: string
          p_visitor_id: string
        }
        Returns: number
      }
      sc_require_seller: {
        Args: { p_thread_id: string; p_visitor_id: string }
        Returns: string
      }
      sc_role: {
        Args: { p_thread_id: string; p_visitor_id: string }
        Returns: string
      }
      sc_send: {
        Args: {
          p_attachment_mime?: string
          p_attachment_name?: string
          p_attachment_path?: string
          p_image_url?: string
          p_kind?: string
          p_message: string
          p_order_ref?: string
          p_payload?: Json
          p_reply_to?: string
          p_thread_id: string
          p_visitor_id: string
        }
        Returns: string
      }
      sc_start: {
        Args: {
          p_buyer_name?: string
          p_product_id?: string
          p_store_id: string
          p_visitor_id: string
        }
        Returns: string
      }
      sc_store_tool_save: {
        Args: {
          p_action: string
          p_data: Json
          p_kind: string
          p_visitor_id: string
        }
        Returns: undefined
      }
      sc_store_tools: { Args: { p_visitor_id: string }; Returns: Json }
      sc_thread_update: {
        Args: {
          p_field: string
          p_thread_id: string
          p_value: Json
          p_visitor_id: string
        }
        Returns: undefined
      }
      seed_premium_quest_defaults: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      seller_analytics: {
        Args: { p_days?: number; p_visitor_id: string }
        Returns: Json
      }
      seller_auto_release: { Args: Record<PropertyKey, never>; Returns: number }
      seller_bundle_save: {
        Args: { p: Json; p_visitor_id: string }
        Returns: string
      }
      seller_cart_quote: {
        Args: { p_code?: string; p_visitor_id: string }
        Returns: Json
      }
      seller_dashboard_stats: {
        Args: { p_days?: number; p_visitor_id: string }
        Returns: Json
      }
      seller_dispute_sweep: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      seller_finance: { Args: { p_visitor_id: string }; Returns: Json }
      seller_flash_release: {
        Args: { p_flash_id: string; p_qty: number }
        Returns: undefined
      }
      seller_flash_reserve: {
        Args: { p_flash_id: string; p_qty: number }
        Returns: boolean
      }
      seller_flash_save: {
        Args: { p: Json; p_visitor_id: string }
        Returns: string
      }
      seller_mark_notifications: {
        Args: { p_ids?: string[]; p_visitor_id: string }
        Returns: undefined
      }
      seller_performance: { Args: { p_visitor_id: string }; Returns: Json }
      seller_product_bulk: {
        Args: {
          p_action: string
          p_category?: string
          p_ids: string[]
          p_visitor_id: string
        }
        Returns: number
      }
      seller_product_duplicate: {
        Args: { p_id: string; p_visitor_id: string }
        Returns: string
      }
      seller_products_tick: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      seller_promo_delete: {
        Args: { p_id: string; p_kind: string; p_visitor_id: string }
        Returns: boolean
      }
      seller_refund_order: { Args: { p_order_id: string }; Returns: boolean }
      seller_release_order: { Args: { p_order_id: string }; Returns: boolean }
      seller_release_stock: {
        Args: { p_product_id: string; p_qty: number }
        Returns: undefined
      }
      seller_request_verification: {
        Args: { p_visitor_id: string }
        Returns: boolean
      }
      seller_reserve_stock: {
        Args: { p_product_id: string; p_qty: number }
        Returns: boolean
      }
      seller_review_reply: {
        Args: { p_reply: string; p_review_id: string; p_visitor_id: string }
        Returns: boolean
      }
      seller_store_is_open: { Args: { p_store_id: string }; Returns: boolean }
      seller_store_of: { Args: { p_visitor_id: string }; Returns: string }
      seller_store_settings: {
        Args: { p: Json; p_visitor_id: string }
        Returns: boolean
      }
      seller_track: {
        Args: {
          p_kind: string
          p_product_id?: string
          p_store_id?: string
          p_visitor_id: string
        }
        Returns: undefined
      }
      seller_voucher_list: { Args: { p_visitor_id: string }; Returns: Json }
      seller_voucher_redeem: {
        Args: { p_buyer: string; p_discount: number; p_voucher_id: string }
        Returns: string
      }
      seller_voucher_release: { Args: { p_use_id: string }; Returns: undefined }
      seller_voucher_save: {
        Args: { p: Json; p_visitor_id: string }
        Returns: string
      }
      send_streak_expiry_reminders: {
        Args: { p_now?: string }
        Returns: number
      }
      set_account_avatar: {
        Args: { p_avatar_url: string; p_visitor_id: string }
        Returns: boolean
      }
      set_account_pin: {
        Args: { p_pin: string; p_visitor_id: string }
        Returns: boolean
      }
      spend_account_gems: {
        Args: { p_amount: number; p_visitor_id: string }
        Returns: number
      }
      store_member_send_gift: {
        Args: {
          p_buyer: string
          p_code: string
          p_kind: string
          p_quantity: number
          p_recipient: string
          p_ref: string
        }
        Returns: Json
      }
      store_member_skip_weekly: {
        Args: {
          p_quest: string
          p_ub: string
          p_visitor_id: string
          p_week: string
        }
        Returns: Json
      }
      store_member_use_perk: {
        Args: { p_kind: string; p_note: string; p_ref: string; p_ub: string }
        Returns: Json
      }
      store_membership_benefits_tick: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      store_membership_claim: {
        Args: { p_kind: string; p_visitor_id: string }
        Returns: Json
      }
      store_membership_expiry_tick: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      store_membership_extras: { Args: { p_ub: string }; Returns: Json }
      store_membership_firepass_sync: {
        Args: { p_progress: string }
        Returns: Json
      }
      store_membership_grant: { Args: { p_ub: string }; Returns: Json }
      store_membership_price: {
        Args: {
          p_buyer: string
          p_plan: string
          p_qty?: number
          p_voucher?: string
        }
        Returns: Json
      }
      store_membership_purchase: {
        Args: {
          p_ack?: boolean
          p_buyer: string
          p_expected?: number
          p_plan: string
          p_qty?: number
          p_recipient: string
          p_ref: string
          p_voucher?: string
        }
        Returns: Json
      }
      store_membership_state: { Args: { p_visitor_id: string }; Returns: Json }
      store_membership_storage_mb: {
        Args: { p_visitor_id: string }
        Returns: number
      }
      streak_coin_pay: {
        Args: {
          p_amount: number
          p_balance_id: string
          p_description: string
          p_ref: string
        }
        Returns: Json
      }
      streak_freeze_price: { Args: Record<PropertyKey, never>; Returns: number }
      streak_plan_quote: {
        Args: { p_package_id: string; p_voucher?: string }
        Returns: Json
      }
      streak_reminder_kind: { Args: { p_left: string }; Returns: string }
      support_admin_last_seen: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      support_admin_online: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      support_admin_presence: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      tg_category_for_notification: {
        Args: { p_title: string; p_type: string }
        Returns: string
      }
      tg_testimoni_notify: { Args: { payload: Json }; Returns: undefined }
      ticket_support_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      ticket_user_action: {
        Args: {
          p_action: string
          p_note?: string
          p_owner_id: string
          p_rating?: number
          p_ticket_id: string
        }
        Returns: Json
      }
      ticket_user_heartbeat: {
        Args: { p_owner_id: string; p_ticket_id: string }
        Returns: Json
      }
      ticket_user_message_action: {
        Args: {
          p_action: string
          p_message_ids: string[]
          p_owner_id: string
          p_ticket_id: string
          p_viewer_id?: string
        }
        Returns: Json
      }
      touch_anon_chat_profile:
        | {
            Args: {
              p_avatar_preset?: string
              p_avatar_url?: string
              p_nickname?: string
              p_show_last_seen?: boolean
              p_visitor_id: string
            }
            Returns: {
              avatar_preset: string
              avatar_url: string | null
              bio: string | null
              last_seen_at: string
              nickname: string | null
              show_last_seen: boolean
              updated_at: string
              visitor_id: string
              who_can_call: string
            }
            SetofOptions: {
              from: "*"
              to: "anon_chat_profiles"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: {
              p_avatar_preset?: string
              p_avatar_url?: string
              p_nickname?: string
              p_show_last_seen?: boolean
              p_visitor_id: string
              p_who_can_call?: string
            }
            Returns: {
              avatar_preset: string
              avatar_url: string | null
              bio: string | null
              last_seen_at: string
              nickname: string | null
              show_last_seen: boolean
              updated_at: string
              visitor_id: string
              who_can_call: string
            }
            SetofOptions: {
              from: "*"
              to: "anon_chat_profiles"
              isOneToOne: true
              isSetofReturn: false
            }
          }
      touch_user_presence: {
        Args: { p_visitor_id: string }
        Returns: undefined
      }
      txmail_claim: {
        Args: { p_limit?: number }
        Returns: {
          attempts: number
          audience: string
          class: string
          created_at: string
          event: string
          event_key: string
          gmail_message_id: string | null
          id: string
          last_error: string | null
          payload: NonNullable<Json>
          recipient: string | null
          sent_at: string | null
          status: string
          updated_at: string
          visitor_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "transaction_email_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      txmail_claim_activity: {
        Args: { p_gap_minutes?: number; p_min_age_seconds?: number }
        Returns: {
          attempts: number
          audience: string
          class: string
          created_at: string
          event: string
          event_key: string
          gmail_message_id: string | null
          id: string
          last_error: string | null
          payload: NonNullable<Json>
          recipient: string | null
          sent_at: string | null
          status: string
          updated_at: string
          visitor_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "transaction_email_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      txmail_enqueue: {
        Args: {
          p_audience: string
          p_event: string
          p_key: string
          p_payload: Json
          p_visitor: string
        }
        Returns: undefined
      }
      txmail_enqueue_activity: {
        Args: { p_key: string; p_payload: Json; p_visitor: string }
        Returns: undefined
      }
      txmail_kick: { Args: Record<PropertyKey, never>; Returns: undefined }
      verify_account_pin: {
        Args: { p_pin: string; p_visitor_id: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "super_admin" | "admin" | "moderator" | "user"
      flash_sale_mode: "discount_percent" | "fixed_price"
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
      app_role: ["super_admin", "admin", "moderator", "user"],
      flash_sale_mode: ["discount_percent", "fixed_price"],
    },
  },
} as const
