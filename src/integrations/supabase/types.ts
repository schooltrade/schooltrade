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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      bids: {
        Row: {
          bid_amount: number
          created_at: string
          id: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          bid_amount: number
          created_at?: string
          id?: string
          post_id: string
        }
        Update: {
          bid_amount?: number
          created_at?: string
          id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bids_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      books: {
        Row: {
          author_code: string
          author_name: string
          content: string
          created_at: string
          id: string
          is_official: boolean
          is_public: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_code: string
          author_name: string
          content: string
          created_at?: string
          id?: string
          is_official?: boolean
          is_public?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          author_code?: string
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          is_official?: boolean
          is_public?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      chat_group_members: {
        Row: {
          group_id: string
          id: string
          is_admin: boolean
          joined_at: string
          user_code: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          id?: string
          is_admin?: boolean
          joined_at?: string
          user_code: string
          user_name: string
        }
        Update: {
          group_id?: string
          id?: string
          is_admin?: boolean
          joined_at?: string
          user_code?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "chat_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_group_messages: {
        Row: {
          content: string
          created_at: string
          deleted_at: string | null
          group_id: string
          id: string
          sender_code: string
          sender_name: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          deleted_at?: string | null
          group_id: string
          id?: string
          sender_code: string
          sender_name: string
        }
        Update: {
          content?: string
          created_at?: string
          deleted_at?: string | null
          group_id?: string
          id?: string
          sender_code?: string
          sender_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_group_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "chat_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_groups: {
        Row: {
          avatar_emoji: string
          created_at: string
          created_by_code: string
          id: string
          last_message_at: string
          name: string
        }
        ComputedFields: never
        Insert: {
          avatar_emoji?: string
          created_at?: string
          created_by_code: string
          id?: string
          last_message_at?: string
          name: string
        }
        Update: {
          avatar_emoji?: string
          created_at?: string
          created_by_code?: string
          id?: string
          last_message_at?: string
          name?: string
        }
        Relationships: []
      }
      chat_message_hides: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          message_id: string
          user_code: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          message_id: string
          user_code: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          message_id?: string
          user_code?: string
        }
        Relationships: []
      }
      chat_voice_listens: {
        Row: {
          conversation_id: string
          id: string
          listened_at: string
          listener_code: string
          message_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          id?: string
          listened_at?: string
          listener_code: string
          message_id: string
        }
        Update: {
          conversation_id?: string
          id?: string
          listened_at?: string
          listener_code?: string
          message_id?: string
        }
        Relationships: []
      }
      chat_voice_playbacks: {
        Row: {
          conversation_id: string
          expires_at: string
          listener_code: string
          message_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          expires_at?: string
          listener_code: string
          message_id: string
          token?: string
        }
        Update: {
          conversation_id?: string
          expires_at?: string
          listener_code?: string
          message_id?: string
          token?: string
        }
        Relationships: []
      }
      comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string
          user_code: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          post_id: string
          user_code: string
          user_name: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          post_id?: string
          user_code?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      content_violations: {
        Row: {
          content_type: string
          created_at: string | null
          id: string
          ip_address: string | null
          original_content: string
          severity: string
          user_code: string | null
          violation_reason: string
        }
        ComputedFields: never
        Insert: {
          content_type: string
          created_at?: string | null
          id?: string
          ip_address?: string | null
          original_content: string
          severity: string
          user_code?: string | null
          violation_reason: string
        }
        Update: {
          content_type?: string
          created_at?: string | null
          id?: string
          ip_address?: string | null
          original_content?: string
          severity?: string
          user_code?: string | null
          violation_reason?: string
        }
        Relationships: []
      }
      crypto_game_ledger: {
        Row: {
          action: string
          balance_after: number
          balance_delta: number
          created_at: string
          id: number
          request_id: string
          revision: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          balance_after: number
          balance_delta: number
          created_at?: string
          id?: never
          request_id: string
          revision: number
          user_id: string
        }
        Update: {
          action?: string
          balance_after?: number
          balance_delta?: number
          created_at?: string
          id?: never
          request_id?: string
          revision?: number
          user_id?: string
        }
        Relationships: []
      }
      crypto_game_requests: {
        Row: {
          action: string
          created_at: string
          request_id: string
          response: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          request_id: string
          response: NonNullable<Json>
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          request_id?: string
          response?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      crypto_game_states: {
        Row: {
          balance: number
          created_at: string
          game_state: NonNullable<Json>
          imported_at: string | null
          legacy_state: Json | null
          legacy_status: string
          reviewed_at: string | null
          revision: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          game_state: NonNullable<Json>
          imported_at?: string | null
          legacy_state?: Json | null
          legacy_status?: string
          reviewed_at?: string | null
          revision?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          game_state?: NonNullable<Json>
          imported_at?: string | null
          legacy_state?: Json | null
          legacy_status?: string
          reviewed_at?: string | null
          revision?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      equipped_skins: {
        Row: {
          updated_at: string
          user_code: string
          user_skin_id: string
        }
        ComputedFields: never
        Insert: {
          updated_at?: string
          user_code: string
          user_skin_id: string
        }
        Update: {
          updated_at?: string
          user_code?: string
          user_skin_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipped_skins_user_code_fkey"
            columns: ["user_code"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "equipped_skins_user_skin_id_fkey"
            columns: ["user_skin_id"]
            isOneToOne: false
            referencedRelation: "user_skins"
            referencedColumns: ["id"]
          },
        ]
      }
      game_scores: {
        Row: {
          created_at: string
          game_key: string
          id: string
          score: number
          user_code: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_key: string
          id?: string
          score?: number
          user_code: string
          user_name: string
        }
        Update: {
          created_at?: string
          game_key?: string
          id?: string
          score?: number
          user_code?: string
          user_name?: string
        }
        Relationships: []
      }
      keif_balances: {
        Row: {
          converted_arcade: number
          converted_crypto: number
          converted_english: number
          converted_hebrew: number
          converted_math: number
          created_at: string
          id: string
          total_keif: number
          updated_at: string
          user_code: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          converted_arcade?: number
          converted_crypto?: number
          converted_english?: number
          converted_hebrew?: number
          converted_math?: number
          created_at?: string
          id?: string
          total_keif?: number
          updated_at?: string
          user_code: string
          user_name: string
        }
        Update: {
          converted_arcade?: number
          converted_crypto?: number
          converted_english?: number
          converted_hebrew?: number
          converted_math?: number
          created_at?: string
          id?: string
          total_keif?: number
          updated_at?: string
          user_code?: string
          user_name?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          auction_active: boolean | null
          comments: Json | null
          created_at: string | null
          current_bid_price: number | null
          description: string
          id: string
          max_bid_limit: number | null
          original_price: string | null
          owner_code: string
          owner_name: string
          photo_path: string | null
          photo_url: string | null
          posting_mode: string
          price: string
        }
        ComputedFields: never
        Insert: {
          auction_active?: boolean | null
          comments?: Json | null
          created_at?: string | null
          current_bid_price?: number | null
          description: string
          id?: string
          max_bid_limit?: number | null
          original_price?: string | null
          owner_code: string
          owner_name: string
          photo_path?: string | null
          photo_url?: string | null
          posting_mode?: string
          price: string
        }
        Update: {
          auction_active?: boolean | null
          comments?: Json | null
          created_at?: string | null
          current_bid_price?: number | null
          description?: string
          id?: string
          max_bid_limit?: number | null
          original_price?: string | null
          owner_code?: string
          owner_name?: string
          photo_path?: string | null
          photo_url?: string | null
          posting_mode?: string
          price?: string
        }
        Relationships: []
      }
      private_chat_limits: {
        Row: {
          chat_id: string
          id: string
          message_count: number
          month_year: string
          user_code: string
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          id?: string
          message_count?: number
          month_year?: string
          user_code: string
        }
        Update: {
          chat_id?: string
          id?: string
          message_count?: number
          month_year?: string
          user_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "private_chat_limits_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "private_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      private_chats: {
        Row: {
          created_at: string
          id: string
          is_active: boolean | null
          last_message_at: string | null
          user1_code: string
          user1_name: string
          user2_code: string
          user2_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          last_message_at?: string | null
          user1_code: string
          user1_name: string
          user2_code: string
          user2_name: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          last_message_at?: string | null
          user1_code?: string
          user1_name?: string
          user2_code?: string
          user2_name?: string
        }
        Relationships: []
      }
      private_messages: {
        Row: {
          chat_id: string
          content: string
          created_at: string
          deleted_at: string | null
          id: string
          month_year: string
          sender_code: string
          sender_name: string
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          content: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          month_year?: string
          sender_code: string
          sender_name: string
        }
        Update: {
          chat_id?: string
          content?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          month_year?: string
          sender_code?: string
          sender_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "private_messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "private_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limits: {
        Row: {
          action_type: string
          blocked_until: string | null
          created_at: string | null
          id: string
          identifier: string
          request_count: number | null
          window_start: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          blocked_until?: string | null
          created_at?: string | null
          id?: string
          identifier: string
          request_count?: number | null
          window_start?: string | null
        }
        Update: {
          action_type?: string
          blocked_until?: string | null
          created_at?: string | null
          id?: string
          identifier?: string
          request_count?: number | null
          window_start?: string | null
        }
        Relationships: []
      }
      school_codes: {
        Row: {
          code_hash: string
          code_salt: string
          created_at: string
          id: string
          school_name: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          code_salt: string
          created_at?: string
          id?: string
          school_name: string
        }
        Update: {
          code_hash?: string
          code_salt?: string
          created_at?: string
          id?: string
          school_name?: string
        }
        Relationships: []
      }
      school_news: {
        Row: {
          author_code: string
          author_name: string
          content: string
          created_at: string
          id: string
          image_url: string | null
        }
        ComputedFields: never
        Insert: {
          author_code: string
          author_name: string
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
        }
        Update: {
          author_code?: string
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
        }
        Relationships: []
      }
      school_passes: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          token_hash?: string
        }
        Relationships: []
      }
      security_logs: {
        Row: {
          created_at: string | null
          details: Json | null
          event_type: string
          id: string
          ip_address: string | null
          severity: string
          user_agent: string | null
          user_code: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          details?: Json | null
          event_type: string
          id?: string
          ip_address?: string | null
          severity: string
          user_agent?: string | null
          user_code?: string | null
        }
        Update: {
          created_at?: string | null
          details?: Json | null
          event_type?: string
          id?: string
          ip_address?: string | null
          severity?: string
          user_agent?: string | null
          user_code?: string | null
        }
        Relationships: []
      }
      skin_offers: {
        Row: {
          comment: string
          created_at: string
          id: string
          price: number
          seller_code: string
          status: string
          updated_at: string
          user_skin_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          id?: string
          price: number
          seller_code: string
          status?: string
          updated_at?: string
          user_skin_id: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          price?: number
          seller_code?: string
          status?: string
          updated_at?: string
          user_skin_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "skin_offers_user_skin_id_fkey"
            columns: ["user_skin_id"]
            isOneToOne: false
            referencedRelation: "user_skins"
            referencedColumns: ["id"]
          },
        ]
      }
      skin_transactions: {
        Row: {
          buyer_code: string
          created_at: string
          id: string
          offer_id: string | null
          price: number
          seller_code: string | null
          skin_id: number
        }
        ComputedFields: never
        Insert: {
          buyer_code: string
          created_at?: string
          id?: string
          offer_id?: string | null
          price: number
          seller_code?: string | null
          skin_id: number
        }
        Update: {
          buyer_code?: string
          created_at?: string
          id?: string
          offer_id?: string | null
          price?: number
          seller_code?: string | null
          skin_id?: number
        }
        Relationships: []
      }
      skins: {
        Row: {
          available_until: string | null
          category: string
          id: number
          name: string
          price: number
          tier: number
        }
        ComputedFields: never
        Insert: {
          available_until?: string | null
          category?: string
          id: number
          name: string
          price: number
          tier: number
        }
        Update: {
          available_until?: string | null
          category?: string
          id?: number
          name?: string
          price?: number
          tier?: number
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          expires_at: string
          id: string
          payment_provider: string
          started_at: string | null
          status: string
          transaction_id: string | null
          user_code: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          id?: string
          payment_provider: string
          started_at?: string | null
          status?: string
          transaction_id?: string | null
          user_code: string
        }
        Update: {
          expires_at?: string
          id?: string
          payment_provider?: string
          started_at?: string | null
          status?: string
          transaction_id?: string | null
          user_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_user_code"
            columns: ["user_code"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["code"]
          },
        ]
      }
      user_avatars: {
        Row: {
          avatar_url: string
          created_at: string
          id: string
          updated_at: string
          user_code: string
        }
        ComputedFields: never
        Insert: {
          avatar_url: string
          created_at?: string
          id?: string
          updated_at?: string
          user_code: string
        }
        Update: {
          avatar_url?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_code?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          granted_at: string | null
          granted_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_code: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_code: string
        }
        Update: {
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_code_fkey"
            columns: ["user_code"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["code"]
          },
        ]
      }
      user_skins: {
        Row: {
          acquired_at: string
          id: string
          owner_code: string
          skin_id: number
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          id?: string
          owner_code: string
          skin_id: number
        }
        Update: {
          acquired_at?: string
          id?: string
          owner_code?: string
          skin_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_skins_owner_code_fkey"
            columns: ["owner_code"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "user_skins_skin_id_fkey"
            columns: ["skin_id"]
            isOneToOne: false
            referencedRelation: "skins"
            referencedColumns: ["id"]
          },
        ]
      }
      user_streaks: {
        Row: {
          created_at: string
          current_streak: number
          id: string
          last_visit_date: string
          longest_streak: number
          updated_at: string
          user_code: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_streak?: number
          id?: string
          last_visit_date?: string
          longest_streak?: number
          updated_at?: string
          user_code: string
        }
        Update: {
          created_at?: string
          current_streak?: number
          id?: string
          last_visit_date?: string
          longest_streak?: number
          updated_at?: string
          user_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_streaks_user_code_fkey"
            columns: ["user_code"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["code"]
          },
        ]
      }
      users: {
        Row: {
          code: string
          created_at: string | null
          id: string
          is_premium: boolean | null
          last_photo_reset: string | null
          name: string
          photo_count: number | null
          policy_accepted: boolean | null
          role: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          id?: string
          is_premium?: boolean | null
          last_photo_reset?: string | null
          name: string
          photo_count?: number | null
          policy_accepted?: boolean | null
          role?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          id?: string
          is_premium?: boolean | null
          last_photo_reset?: string | null
          name?: string
          photo_count?: number | null
          policy_accepted?: boolean | null
          role?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _group_member: {
        Args: { _code: string; _group: string }
        Returns: {
          group_id: string
          id: string
          is_admin: boolean
          joined_at: string
          user_code: string
          user_name: string
        }
        SetofOptions: {
          from: "*"
          to: "chat_group_members"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      _shop_debit: {
        Args: { _amount: number; _code: string }
        Returns: undefined
      }
      chat_delete_for_everyone: {
        Args: { _code: string; _convo: string; _message: string }
        Returns: Json
      }
      chat_voice_complete: {
        Args: { _code: string; _message: string; _token: string }
        Returns: boolean
      }
      chat_voice_reserve: {
        Args: { _code: string; _convo: string; _message: string }
        Returns: string
      }
      check_rate_limit: {
        Args: {
          _action_type: string
          _identifier: string
          _max_requests: number
          _window_minutes: number
        }
        Returns: boolean
      }
      crypto_game_commit: {
        Args: {
          _action: string
          _expected_revision: number
          _game_state: Json
          _request_id: string
          _result: Json
          _user_id: string
        }
        Returns: Json
      }
      crypto_game_new_state: { Args: Record<PropertyKey, never>; Returns: Json }
      crypto_game_review_legacy: {
        Args: { _approve: boolean; _user_id: string }
        Returns: undefined
      }
      expire_old_subscriptions: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      group_add_members: {
        Args: { _code: string; _group: string; _members: string[] }
        Returns: undefined
      }
      group_create: {
        Args: {
          _code: string
          _emoji: string
          _members: string[]
          _name: string
        }
        Returns: string
      }
      group_leave: {
        Args: { _code: string; _group: string }
        Returns: undefined
      }
      group_list: {
        Args: { _code: string }
        Returns: {
          avatar_emoji: string
          created_at: string
          group_id: string
          is_admin: boolean
          last_message_at: string
          member_count: number
          name: string
        }[]
      }
      group_members: {
        Args: { _code: string; _group: string }
        Returns: {
          is_admin: boolean
          is_me: boolean
          member_id: string
          user_name: string
        }[]
      }
      group_messages: {
        Args: { _code: string; _group: string }
        Returns: {
          content: string
          created_at: string
          id: string
          is_mine: boolean
          sender_name: string
        }[]
      }
      group_remove_member: {
        Args: { _code: string; _group: string; _member: string }
        Returns: undefined
      }
      group_send: {
        Args: { _code: string; _content: string; _group: string }
        Returns: undefined
      }
      group_set_admin: {
        Args: {
          _admin: boolean
          _code: string
          _group: string
          _member: string
        }
        Returns: undefined
      }
      group_update: {
        Args: { _code: string; _emoji: string; _group: string; _name: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_code: string
        }
        Returns: boolean
      }
      keif_convert: {
        Args: {
          _amount: number
          _converted: Json
          _user_code: string
          _user_name: string
        }
        Returns: string
      }
      reset_monthly_photo_counts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      shop_balance: { Args: { _user_code: string }; Returns: string }
      shop_buy_catalog: {
        Args: { _skin_id: number; _user_code: string }
        Returns: undefined
      }
      shop_buy_offer: {
        Args: { _offer_id: string; _user_code: string }
        Returns: undefined
      }
      shop_cancel_offer: {
        Args: { _offer_id: string; _user_code: string }
        Returns: undefined
      }
      shop_create_offer: {
        Args: {
          _comment: string
          _price: number
          _user_code: string
          _user_skin_id: string
        }
        Returns: undefined
      }
      shop_equip: {
        Args: { _user_code: string; _user_skin_id: string }
        Returns: undefined
      }
      shop_equipped_skin: { Args: { _user_code: string }; Returns: number }
      shop_my_skins: {
        Args: { _user_code: string }
        Returns: {
          balance: number
          equipped: boolean
          on_sale: boolean
          skin_id: number
          user_skin_id: string
        }[]
      }
      shop_offers: {
        Args: { _user_code: string }
        Returns: {
          comment: string
          created_at: string
          is_mine: boolean
          offer_id: string
          price: string
          seller_name: string
          skin_id: number
        }[]
      }
      shop_server_now: { Args: Record<PropertyKey, never>; Returns: string }
      shop_user_skins: {
        Args: { _user_id: string }
        Returns: {
          skin_id: number
        }[]
      }
      shop_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          equipped_skin_id: number
          skin_count: number
          user_id: string
          user_name: string
        }[]
      }
      streak_check_in: {
        Args: { _user_code: string }
        Returns: {
          current_streak: number
          days_missed: number
          last_visit_date: string
          longest_streak: number
          server_date: string
        }[]
      }
      streak_status: {
        Args: { _user_code: string }
        Returns: {
          current_streak: number
          days_missed: number
          last_visit_date: string
          longest_streak: number
          server_date: string
        }[]
      }
      verify_school_code: { Args: { _code: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
