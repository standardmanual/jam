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
      abusing_logs: {
        Row: {
          created_at: string
          detail: Json | null
          event_type: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          detail?: Json | null
          event_type: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          detail?: Json | null
          event_type?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "abusing_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      abusing_policy: {
        Row: {
          gps_daily_distance_cap_km: number
          gps_max_speed_kmh: number
          id: number
          mismatch_cycling_min_speed_kmh: number
          mismatch_run_min_speed_kmh: number
          poi_block_hours: number
          transit_cycling_max_speed_kmh: number
          transit_ratio_filter_pct: number
          transit_run_max_speed_kmh: number
          transit_segment_min_duration_sec: number
          transit_walk_max_speed_kmh: number
          updated_at: string
          vehicle_speed_filter_kmh: number
          walk_avg_max_speed_kmh: number
        }
        Insert: {
          gps_daily_distance_cap_km?: number
          gps_max_speed_kmh?: number
          id?: number
          mismatch_cycling_min_speed_kmh?: number
          mismatch_run_min_speed_kmh?: number
          poi_block_hours?: number
          transit_cycling_max_speed_kmh?: number
          transit_ratio_filter_pct?: number
          transit_run_max_speed_kmh?: number
          transit_segment_min_duration_sec?: number
          transit_walk_max_speed_kmh?: number
          updated_at?: string
          vehicle_speed_filter_kmh?: number
          walk_avg_max_speed_kmh?: number
        }
        Update: {
          gps_daily_distance_cap_km?: number
          gps_max_speed_kmh?: number
          id?: number
          mismatch_cycling_min_speed_kmh?: number
          mismatch_run_min_speed_kmh?: number
          poi_block_hours?: number
          transit_cycling_max_speed_kmh?: number
          transit_ratio_filter_pct?: number
          transit_run_max_speed_kmh?: number
          transit_segment_min_duration_sec?: number
          transit_walk_max_speed_kmh?: number
          updated_at?: string
          vehicle_speed_filter_kmh?: number
          walk_avg_max_speed_kmh?: number
        }
        Relationships: []
      }
      activity_badge_templates: {
        Row: {
          class_key: string
          created_at: string
          default_params: Json
          slots: Json
          svg: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          class_key: string
          created_at?: string
          default_params?: Json
          slots?: Json
          svg: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          class_key?: string
          created_at?: string
          default_params?: Json
          slots?: Json
          svg?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      admin_badge_bulk_runs: {
        Row: {
          action: string
          admin_email: string | null
          admin_user_id: string | null
          affected_count: number
          created_at: string
          detail: Json
          id: string
          target_count: number
        }
        Insert: {
          action: string
          admin_email?: string | null
          admin_user_id?: string | null
          affected_count?: number
          created_at?: string
          detail?: Json
          id?: string
          target_count?: number
        }
        Update: {
          action?: string
          admin_email?: string | null
          admin_user_id?: string | null
          affected_count?: number
          created_at?: string
          detail?: Json
          id?: string
          target_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "admin_badge_bulk_runs_admin_user_id_fkey"
            columns: ["admin_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      ambient_drop_config: {
        Row: {
          auto_enabled: boolean
          batch_size: number
          category_mode: string
          category_slug: string | null
          collection_ids: string[]
          collection_mode: string
          exclusion_window_minutes: number
          id: number
          last_auto_run_on: string | null
          max_active_per_poi: number
          rarity_common: number
          rarity_epic: number
          rarity_mode: string
          rarity_mystic: number
          rarity_rare: number
          schedule_hour_kst: number
          updated_at: string
        }
        Insert: {
          auto_enabled?: boolean
          batch_size?: number
          category_mode?: string
          category_slug?: string | null
          collection_ids?: string[]
          collection_mode?: string
          exclusion_window_minutes?: number
          id?: number
          last_auto_run_on?: string | null
          max_active_per_poi?: number
          rarity_common?: number
          rarity_epic?: number
          rarity_mode?: string
          rarity_mystic?: number
          rarity_rare?: number
          schedule_hour_kst?: number
          updated_at?: string
        }
        Update: {
          auto_enabled?: boolean
          batch_size?: number
          category_mode?: string
          category_slug?: string | null
          collection_ids?: string[]
          collection_mode?: string
          exclusion_window_minutes?: number
          id?: number
          last_auto_run_on?: string | null
          max_active_per_poi?: number
          rarity_common?: number
          rarity_epic?: number
          rarity_mode?: string
          rarity_mystic?: number
          rarity_rare?: number
          schedule_hour_kst?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ambient_drop_config_category_slug_fkey"
            columns: ["category_slug"]
            isOneToOne: false
            referencedRelation: "poi_categories"
            referencedColumns: ["slug"]
          },
        ]
      }
      ambient_drop_schedules: {
        Row: {
          badge_ids: string[]
          canceled_at: string | null
          claimed_at: string | null
          collection_ids: string[]
          created_at: string
          created_by: string | null
          finished_at: string | null
          id: string
          item_mode: string
          per_poi_count: number | null
          poi_category: string | null
          poi_ids: string[]
          poi_mode: string
          result: Json | null
          scheduled_at: string
          status: string
          title: string | null
          total_count: number | null
          updated_at: string
        }
        Insert: {
          badge_ids?: string[]
          canceled_at?: string | null
          claimed_at?: string | null
          collection_ids?: string[]
          created_at?: string
          created_by?: string | null
          finished_at?: string | null
          id?: string
          item_mode: string
          per_poi_count?: number | null
          poi_category?: string | null
          poi_ids?: string[]
          poi_mode: string
          result?: Json | null
          scheduled_at: string
          status?: string
          title?: string | null
          total_count?: number | null
          updated_at?: string
        }
        Update: {
          badge_ids?: string[]
          canceled_at?: string | null
          claimed_at?: string | null
          collection_ids?: string[]
          created_at?: string
          created_by?: string | null
          finished_at?: string | null
          id?: string
          item_mode?: string
          per_poi_count?: number | null
          poi_category?: string | null
          poi_ids?: string[]
          poi_mode?: string
          result?: Json | null
          scheduled_at?: string
          status?: string
          title?: string | null
          total_count?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      asset_presets: {
        Row: {
          created_at: string
          created_by: string
          engine_state: Json | null
          id: string
          layers: Json
          name: string
          stage_ratio: string
          target_type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          engine_state?: Json | null
          id?: string
          layers?: Json
          name: string
          stage_ratio: string
          target_type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          engine_state?: Json | null
          id?: string
          layers?: Json
          name?: string
          stage_ratio?: string
          target_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      asset_presets_layers_backup_20261121: {
        Row: {
          backed_up_at: string
          id: string
          layers: Json
          name: string
          stage_ratio: string
          target_type: string
        }
        Insert: {
          backed_up_at?: string
          id: string
          layers: Json
          name: string
          stage_ratio: string
          target_type: string
        }
        Update: {
          backed_up_at?: string
          id?: string
          layers?: Json
          name?: string
          stage_ratio?: string
          target_type?: string
        }
        Relationships: []
      }
      badge_copy_backup_20261116: {
        Row: {
          backed_up_at: string
          badge_id: string
          field: string
          new_value: string
          old_value: string
        }
        Insert: {
          backed_up_at?: string
          badge_id: string
          field: string
          new_value: string
          old_value: string
        }
        Update: {
          backed_up_at?: string
          badge_id?: string
          field?: string
          new_value?: string
          old_value?: string
        }
        Relationships: []
      }
      badge_image_generations: {
        Row: {
          applied_at: string | null
          applied_index: number | null
          applied_url: string | null
          candidate_urls: string[]
          created_at: string
          created_by: string | null
          edit_instruction: string | null
          edit_plan: Json | null
          error: string | null
          feedback: string | null
          id: string
          item_book_id: string
          item_name: string
          kind: string
          parent_generation_id: string | null
          preset_id: string | null
          preset_version: number
          previous_image_url: string | null
          prompt: string
          request_json: Json
          status: string
        }
        Insert: {
          applied_at?: string | null
          applied_index?: number | null
          applied_url?: string | null
          candidate_urls?: string[]
          created_at?: string
          created_by?: string | null
          edit_instruction?: string | null
          edit_plan?: Json | null
          error?: string | null
          feedback?: string | null
          id?: string
          item_book_id: string
          item_name: string
          kind?: string
          parent_generation_id?: string | null
          preset_id?: string | null
          preset_version: number
          previous_image_url?: string | null
          prompt: string
          request_json: Json
          status?: string
        }
        Update: {
          applied_at?: string | null
          applied_index?: number | null
          applied_url?: string | null
          candidate_urls?: string[]
          created_at?: string
          created_by?: string | null
          edit_instruction?: string | null
          edit_plan?: Json | null
          error?: string | null
          feedback?: string | null
          id?: string
          item_book_id?: string
          item_name?: string
          kind?: string
          parent_generation_id?: string | null
          preset_id?: string | null
          preset_version?: number
          previous_image_url?: string | null
          prompt?: string
          request_json?: Json
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "badge_image_generations_item_book_id_fkey"
            columns: ["item_book_id"]
            isOneToOne: false
            referencedRelation: "item_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "badge_image_generations_parent_generation_id_fkey"
            columns: ["parent_generation_id"]
            isOneToOne: false
            referencedRelation: "badge_image_generations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "badge_image_generations_preset_id_fkey"
            columns: ["preset_id"]
            isOneToOne: false
            referencedRelation: "badge_image_presets"
            referencedColumns: ["id"]
          },
        ]
      }
      badge_image_item_prompts: {
        Row: {
          description_en: string
          id: string
          item_book_id: string
          item_name: string
          source: string
          source_hash: string
          updated_at: string
        }
        Insert: {
          description_en: string
          id?: string
          item_book_id: string
          item_name: string
          source: string
          source_hash: string
          updated_at?: string
        }
        Update: {
          description_en?: string
          id?: string
          item_book_id?: string
          item_name?: string
          source?: string
          source_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "badge_image_item_prompts_item_book_id_fkey"
            columns: ["item_book_id"]
            isOneToOne: false
            referencedRelation: "item_books"
            referencedColumns: ["id"]
          },
        ]
      }
      badge_image_presets: {
        Row: {
          background_color: string
          composition_text: string
          created_at: string
          forbid_text: string
          id: string
          is_active: boolean
          model: string
          name: string
          negative_prompt: string
          style_id: string
          updated_at: string
          version: number
        }
        Insert: {
          background_color?: string
          composition_text: string
          created_at?: string
          forbid_text: string
          id?: string
          is_active?: boolean
          model?: string
          name: string
          negative_prompt?: string
          style_id: string
          updated_at?: string
          version?: number
        }
        Update: {
          background_color?: string
          composition_text?: string
          created_at?: string
          forbid_text?: string
          id?: string
          is_active?: boolean
          model?: string
          name?: string
          negative_prompt?: string
          style_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      badge_metric_labels: {
        Row: {
          label_ko: string
          metric_key: string
          unit_ko: string | null
          updated_at: string
        }
        Insert: {
          label_ko: string
          metric_key: string
          unit_ko?: string | null
          updated_at?: string
        }
        Update: {
          label_ko?: string
          metric_key?: string
          unit_ko?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      badge_point_backup_289: {
        Row: {
          after_point: number
          backed_up_at: string
          badge_id: string
          before_point: number
        }
        Insert: {
          after_point: number
          backed_up_at?: string
          badge_id: string
          before_point: number
        }
        Update: {
          after_point?: number
          backed_up_at?: string
          badge_id?: string
          before_point?: number
        }
        Relationships: []
      }
      badge_point_backup_290: {
        Row: {
          after_point: number
          backed_up_at: string
          badge_id: string
          before_point: number
        }
        Insert: {
          after_point: number
          backed_up_at?: string
          badge_id: string
          before_point: number
        }
        Update: {
          after_point?: number
          backed_up_at?: string
          badge_id?: string
          before_point?: number
        }
        Relationships: []
      }
      badge_point_policy: {
        Row: {
          common_points: number
          epic_points: number
          id: number
          leveled_points: number
          mystic_points: number
          rare_points: number
          updated_at: string
        }
        Insert: {
          common_points?: number
          epic_points?: number
          id?: number
          leveled_points?: number
          mystic_points?: number
          rare_points?: number
          updated_at?: string
        }
        Update: {
          common_points?: number
          epic_points?: number
          id?: number
          leveled_points?: number
          mystic_points?: number
          rare_points?: number
          updated_at?: string
        }
        Relationships: []
      }
      badges: {
        Row: {
          activity_types: string[]
          admin_category: string | null
          always_locked: boolean
          background_animation: Json | null
          background_color: string | null
          background_image_url: string | null
          background_shader_id: string | null
          background_video_url: string | null
          bg_colors: Json | null
          branch_key: string | null
          category: string | null
          condition_json: Json | null
          created_at: string
          deleted_at: string | null
          description: string
          drop_condition_json: Json | null
          drop_excluded: boolean
          drop_weight: number
          family_key: string | null
          form_description: string | null
          gaze_motion: string | null
          id: string
          image_gen_params: Json | null
          image_source: string | null
          image_url: string | null
          is_hidden: boolean
          item_book_id: string | null
          level: number | null
          name: string
          patch_available: boolean
          patch_price_krw: number | null
          point_reward: number
          rarity: Database["public"]["Enums"]["badge_rarity"] | null
          show_on_map: boolean
          sort_order: number
          tribe_id: string | null
          type: Database["public"]["Enums"]["badge_type"]
          unlock_required: number | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          activity_types?: string[]
          admin_category?: string | null
          always_locked?: boolean
          background_animation?: Json | null
          background_color?: string | null
          background_image_url?: string | null
          background_shader_id?: string | null
          background_video_url?: string | null
          bg_colors?: Json | null
          branch_key?: string | null
          category?: string | null
          condition_json?: Json | null
          created_at?: string
          deleted_at?: string | null
          description: string
          drop_condition_json?: Json | null
          drop_excluded?: boolean
          drop_weight?: number
          family_key?: string | null
          form_description?: string | null
          gaze_motion?: string | null
          id?: string
          image_gen_params?: Json | null
          image_source?: string | null
          image_url?: string | null
          is_hidden?: boolean
          item_book_id?: string | null
          level?: number | null
          name: string
          patch_available?: boolean
          patch_price_krw?: number | null
          point_reward?: number
          rarity?: Database["public"]["Enums"]["badge_rarity"] | null
          show_on_map?: boolean
          sort_order?: number
          tribe_id?: string | null
          type: Database["public"]["Enums"]["badge_type"]
          unlock_required?: number | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          activity_types?: string[]
          admin_category?: string | null
          always_locked?: boolean
          background_animation?: Json | null
          background_color?: string | null
          background_image_url?: string | null
          background_shader_id?: string | null
          background_video_url?: string | null
          bg_colors?: Json | null
          branch_key?: string | null
          category?: string | null
          condition_json?: Json | null
          created_at?: string
          deleted_at?: string | null
          description?: string
          drop_condition_json?: Json | null
          drop_excluded?: boolean
          drop_weight?: number
          family_key?: string | null
          form_description?: string | null
          gaze_motion?: string | null
          id?: string
          image_gen_params?: Json | null
          image_source?: string | null
          image_url?: string | null
          is_hidden?: boolean
          item_book_id?: string | null
          level?: number | null
          name?: string
          patch_available?: boolean
          patch_price_krw?: number | null
          point_reward?: number
          rarity?: Database["public"]["Enums"]["badge_rarity"] | null
          show_on_map?: boolean
          sort_order?: number
          tribe_id?: string | null
          type?: Database["public"]["Enums"]["badge_type"]
          unlock_required?: number | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "badges_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "poi_categories"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "badges_item_book_id_fkey"
            columns: ["item_book_id"]
            isOneToOne: false
            referencedRelation: "item_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "badges_tribe_id_fkey"
            columns: ["tribe_id"]
            isOneToOne: false
            referencedRelation: "tribes"
            referencedColumns: ["id"]
          },
        ]
      }
      bak20260907_missions_pre_v5_cleanup: {
        Row: {
          condition_json: Json | null
          created_at: string | null
          description: string | null
          ends_at: string | null
          gate_axis: string | null
          gate_stage: string | null
          gated_badge_id: string | null
          id: string | null
          image_url: string | null
          max_completions: number | null
          mission_type: string | null
          reward_badge_ids: string[] | null
          reward_id: string | null
          reward_points: number | null
          reward_type: string | null
          starts_at: string | null
          status_display_type: string | null
          title: string | null
          visibility_rule_json: Json | null
          visible_rank_count: number | null
        }
        Insert: {
          condition_json?: Json | null
          created_at?: string | null
          description?: string | null
          ends_at?: string | null
          gate_axis?: string | null
          gate_stage?: string | null
          gated_badge_id?: string | null
          id?: string | null
          image_url?: string | null
          max_completions?: number | null
          mission_type?: string | null
          reward_badge_ids?: string[] | null
          reward_id?: string | null
          reward_points?: number | null
          reward_type?: string | null
          starts_at?: string | null
          status_display_type?: string | null
          title?: string | null
          visibility_rule_json?: Json | null
          visible_rank_count?: number | null
        }
        Update: {
          condition_json?: Json | null
          created_at?: string | null
          description?: string | null
          ends_at?: string | null
          gate_axis?: string | null
          gate_stage?: string | null
          gated_badge_id?: string | null
          id?: string | null
          image_url?: string | null
          max_completions?: number | null
          mission_type?: string | null
          reward_badge_ids?: string[] | null
          reward_id?: string | null
          reward_points?: number | null
          reward_type?: string | null
          starts_at?: string | null
          status_display_type?: string | null
          title?: string | null
          visibility_rule_json?: Json | null
          visible_rank_count?: number | null
        }
        Relationships: []
      }
      balance_setting_changes: {
        Row: {
          affects_disclosure: boolean
          changed_by: string | null
          changes: Json
          created_at: string
          id: string
          note: string | null
          section_key: string
        }
        Insert: {
          affects_disclosure?: boolean
          changed_by?: string | null
          changes: Json
          created_at?: string
          id?: string
          note?: string | null
          section_key: string
        }
        Update: {
          affects_disclosure?: boolean
          changed_by?: string | null
          changes?: Json
          created_at?: string
          id?: string
          note?: string | null
          section_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "balance_setting_changes_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      capsule_chapter_costs: {
        Row: {
          advance_count: number | null
          chapter_no: number
          fill_amount: number
          fill_amount_v2: number | null
          updated_at: string
        }
        Insert: {
          advance_count?: number | null
          chapter_no: number
          fill_amount: number
          fill_amount_v2?: number | null
          updated_at?: string
        }
        Update: {
          advance_count?: number | null
          chapter_no?: number
          fill_amount?: number
          fill_amount_v2?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      capsule_opens: {
        Row: {
          chapter_no: number | null
          filled: number
          id: string
          items: Json
          opened_at: string
          required: number
          user_id: string
        }
        Insert: {
          chapter_no?: number | null
          filled: number
          id?: string
          items?: Json
          opened_at?: string
          required: number
          user_id: string
        }
        Update: {
          chapter_no?: number | null
          filled?: number
          id?: string
          items?: Json
          opened_at?: string
          required?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "capsule_opens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      capsule_pending_rewards: {
        Row: {
          chapter_no: number | null
          drawn_items: Json | null
          fill_amount: number
          id: string
          reached_at: string
          slot: number
          user_id: string
        }
        Insert: {
          chapter_no?: number | null
          drawn_items?: Json | null
          fill_amount: number
          id?: string
          reached_at?: string
          slot: number
          user_id: string
        }
        Update: {
          chapter_no?: number | null
          drawn_items?: Json | null
          fill_amount?: number
          id?: string
          reached_at?: string
          slot?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "capsule_pending_rewards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      capsule_policy: {
        Row: {
          bonus_count: number
          bonus_probability: number
          guaranteed_count: number
          id: number
          other_tribe_probability: number
          pity_epic_threshold: number
          pre_quest_fill_amount: number
          pre_quest_unlock_required: number
          rarity_common: number
          rarity_epic: number
          rarity_mystic: number
          rarity_rare: number
          updated_at: string
        }
        Insert: {
          bonus_count?: number
          bonus_probability?: number
          guaranteed_count?: number
          id?: number
          other_tribe_probability?: number
          pity_epic_threshold?: number
          pre_quest_fill_amount?: number
          pre_quest_unlock_required?: number
          rarity_common?: number
          rarity_epic?: number
          rarity_mystic?: number
          rarity_rare?: number
          updated_at?: string
        }
        Update: {
          bonus_count?: number
          bonus_probability?: number
          guaranteed_count?: number
          id?: number
          other_tribe_probability?: number
          pity_epic_threshold?: number
          pre_quest_fill_amount?: number
          pre_quest_unlock_required?: number
          rarity_common?: number
          rarity_epic?: number
          rarity_mystic?: number
          rarity_rare?: number
          updated_at?: string
        }
        Relationships: []
      }
      capsule_unseen_results: {
        Row: {
          created_at: string
          id: string
          payload: Json
          seen_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          payload?: Json
          seen_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          payload?: Json
          seen_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "capsule_unseen_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_definitions: {
        Row: {
          chapter_no: number
          required_jam: number | null
          required_score: number
          reward_count: number | null
          updated_at: string
        }
        Insert: {
          chapter_no: number
          required_jam?: number | null
          required_score: number
          reward_count?: number | null
          updated_at?: string
        }
        Update: {
          chapter_no?: number
          required_jam?: number | null
          required_score?: number
          reward_count?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      chapter_jam_backfill: {
        Row: {
          after_chapter_jam: number
          after_chapter_no: number
          before_capsule_full_count: number
          before_chapter_jam: number
          before_chapter_no: number
          computed_jam: number
          created_at: string
          ledger_fills: number
          old_gauge_jam: number | null
          promoted_chapters: number[]
          seeded_event_keys: string[]
          user_id: string
          wallet_balance: number
        }
        Insert: {
          after_chapter_jam: number
          after_chapter_no: number
          before_capsule_full_count: number
          before_chapter_jam: number
          before_chapter_no: number
          computed_jam: number
          created_at?: string
          ledger_fills: number
          old_gauge_jam?: number | null
          promoted_chapters?: number[]
          seeded_event_keys?: string[]
          user_id: string
          wallet_balance: number
        }
        Update: {
          after_chapter_jam?: number
          after_chapter_no?: number
          before_capsule_full_count?: number
          before_chapter_jam?: number
          before_chapter_no?: number
          computed_jam?: number
          created_at?: string
          ledger_fills?: number
          old_gauge_jam?: number | null
          promoted_chapters?: number[]
          seeded_event_keys?: string[]
          user_id?: string
          wallet_balance?: number
        }
        Relationships: [
          {
            foreignKeyName: "chapter_jam_backfill_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_jam_events: {
        Row: {
          amount: number
          created_at: string
          event_key: string
          promoted: boolean
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          event_key: string
          promoted?: boolean
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          event_key?: string
          promoted?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_jam_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_reward_grants: {
        Row: {
          chapter_no: number
          claimed_at: string | null
          created_at: string
          drawn_items: Json
          reward_count: number
          status: string
          user_id: string
        }
        Insert: {
          chapter_no: number
          claimed_at?: string | null
          created_at?: string
          drawn_items?: Json
          reward_count: number
          status?: string
          user_id: string
        }
        Update: {
          chapter_no?: number
          claimed_at?: string | null
          created_at?: string
          drawn_items?: Json
          reward_count?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_reward_grants_chapter_no_fkey"
            columns: ["chapter_no"]
            isOneToOne: false
            referencedRelation: "chapter_definitions"
            referencedColumns: ["chapter_no"]
          },
          {
            foreignKeyName: "chapter_reward_grants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_reward_policy: {
        Row: {
          id: number
          other_tribe_probability: number
          pity_epic_threshold: number
          rarity_common: number
          rarity_epic: number
          rarity_mystic: number
          rarity_rare: number
          updated_at: string
        }
        Insert: {
          id: number
          other_tribe_probability?: number
          pity_epic_threshold?: number
          rarity_common?: number
          rarity_epic?: number
          rarity_mystic?: number
          rarity_rare?: number
          updated_at?: string
        }
        Update: {
          id?: number
          other_tribe_probability?: number
          pity_epic_threshold?: number
          rarity_common?: number
          rarity_epic?: number
          rarity_mystic?: number
          rarity_rare?: number
          updated_at?: string
        }
        Relationships: []
      }
      chapter_ups: {
        Row: {
          chapter_no: number
          reached_at: string
          user_id: string
        }
        Insert: {
          chapter_no: number
          reached_at?: string
          user_id: string
        }
        Update: {
          chapter_no?: number
          reached_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_ups_chapter_no_fkey"
            columns: ["chapter_no"]
            isOneToOne: false
            referencedRelation: "chapter_definitions"
            referencedColumns: ["chapter_no"]
          },
          {
            foreignKeyName: "chapter_ups_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      combination_recipe_slots: {
        Row: {
          allowed_badge_ids: string[]
          badge_type: string
          id: string
          recipe_id: string
          slot_order: number
        }
        Insert: {
          allowed_badge_ids: string[]
          badge_type: string
          id?: string
          recipe_id: string
          slot_order: number
        }
        Update: {
          allowed_badge_ids?: string[]
          badge_type?: string
          id?: string
          recipe_id?: string
          slot_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "combination_recipe_slots_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "combination_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      combination_recipes: {
        Row: {
          allow_no_reward: boolean
          created_at: string
          description: string | null
          first_success_badge_id: string | null
          grade_mode: string
          id: string
          name: string | null
          reward_badge_ids: string[]
          reward_locked: boolean
          reward_points: number
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          allow_no_reward?: boolean
          created_at?: string
          description?: string | null
          first_success_badge_id?: string | null
          grade_mode?: string
          id?: string
          name?: string | null
          reward_badge_ids?: string[]
          reward_locked?: boolean
          reward_points?: number
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          allow_no_reward?: boolean
          created_at?: string
          description?: string | null
          first_success_badge_id?: string | null
          grade_mode?: string
          id?: string
          name?: string | null
          reward_badge_ids?: string[]
          reward_locked?: boolean
          reward_points?: number
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "combination_recipes_first_success_badge_id_fkey"
            columns: ["first_success_badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      combine_pending_results: {
        Row: {
          badge_id: string
          created_at: string
          id: string
          inventory_item_id: string | null
          lock_reason: string | null
          locked: boolean
          recipe_id: string | null
          resolved_at: string | null
          status: string
          unlock_required: number | null
          user_id: string
        }
        Insert: {
          badge_id: string
          created_at?: string
          id?: string
          inventory_item_id?: string | null
          lock_reason?: string | null
          locked?: boolean
          recipe_id?: string | null
          resolved_at?: string | null
          status?: string
          unlock_required?: number | null
          user_id: string
        }
        Update: {
          badge_id?: string
          created_at?: string
          id?: string
          inventory_item_id?: string | null
          lock_reason?: string | null
          locked?: boolean
          recipe_id?: string | null
          resolved_at?: string | null
          status?: string
          unlock_required?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "combine_pending_results_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combine_pending_results_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combine_pending_results_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "combination_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combine_pending_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      combine_policy: {
        Row: {
          fail_reward_points: number
          id: number
          tier_up_probability: number
          updated_at: string
        }
        Insert: {
          fail_reward_points?: number
          id?: number
          tier_up_probability?: number
          updated_at?: string
        }
        Update: {
          fail_reward_points?: number
          id?: number
          tier_up_probability?: number
          updated_at?: string
        }
        Relationships: []
      }
      content_overwrite_backup_20261022: {
        Row: {
          backed_up_at: string
          kind: string
          row_id: string
          snapshot: Json | null
          target_tribe: string
        }
        Insert: {
          backed_up_at?: string
          kind: string
          row_id: string
          snapshot?: Json | null
          target_tribe: string
        }
        Update: {
          backed_up_at?: string
          kind?: string
          row_id?: string
          snapshot?: Json | null
          target_tribe?: string
        }
        Relationships: []
      }
      cross_gate_backup_20261031: {
        Row: {
          backed_up_at: string
          family_key: string
          row_id: string
          snapshot: Json
        }
        Insert: {
          backed_up_at?: string
          family_key: string
          row_id: string
          snapshot: Json
        }
        Update: {
          backed_up_at?: string
          family_key?: string
          row_id?: string
          snapshot?: Json
        }
        Relationships: []
      }
      custody_events: {
        Row: {
          actor_user_id: string | null
          actor_username: string | null
          created_at: string
          event_type: string
          from_user_id: string | null
          from_username: string | null
          id: string
          inventory_item_id: string
          poi_id: string | null
          to_user_id: string | null
          to_username: string | null
        }
        Insert: {
          actor_user_id?: string | null
          actor_username?: string | null
          created_at?: string
          event_type: string
          from_user_id?: string | null
          from_username?: string | null
          id?: string
          inventory_item_id: string
          poi_id?: string | null
          to_user_id?: string | null
          to_username?: string | null
        }
        Update: {
          actor_user_id?: string | null
          actor_username?: string | null
          created_at?: string
          event_type?: string
          from_user_id?: string | null
          from_username?: string | null
          id?: string
          inventory_item_id?: string
          poi_id?: string | null
          to_user_id?: string | null
          to_username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "custody_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custody_events_from_user_id_fkey"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custody_events_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custody_events_poi_id_fkey"
            columns: ["poi_id"]
            isOneToOne: false
            referencedRelation: "poi"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custody_events_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      engine_decision_log: {
        Row: {
          created_at: string
          engine: string
          event: string
          id: string
          payload: Json
          user_id: string | null
        }
        Insert: {
          created_at?: string
          engine: string
          event: string
          id?: string
          payload?: Json
          user_id?: string | null
        }
        Update: {
          created_at?: string
          engine?: string
          event?: string
          id?: string
          payload?: Json
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "engine_decision_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      external_input_daily: {
        Row: {
          date_kst: string
          fetched_at: string
          kind: string
          value: Json
        }
        Insert: {
          date_kst: string
          fetched_at?: string
          kind: string
          value: Json
        }
        Update: {
          date_kst?: string
          fetched_at?: string
          kind?: string
          value?: Json
        }
        Relationships: []
      }
      extra_mission_backup_20261031: {
        Row: {
          backed_up_at: string
          kind: string
          row_id: string
          snapshot: Json
        }
        Insert: {
          backed_up_at?: string
          kind: string
          row_id: string
          snapshot: Json
        }
        Update: {
          backed_up_at?: string
          kind?: string
          row_id?: string
          snapshot?: Json
        }
        Relationships: []
      }
      feed_color_overrides: {
        Row: {
          color_key: string
          hex: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          color_key: string
          hex: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          color_key?: string
          hex?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      gate_key_backup_20261031: {
        Row: {
          cross_between_axis: Json | null
          gate_mission_badge: Json | null
          id: string | null
        }
        Insert: {
          cross_between_axis?: Json | null
          gate_mission_badge?: Json | null
          id?: string | null
        }
        Update: {
          cross_between_axis?: Json | null
          gate_mission_badge?: Json | null
          id?: string | null
        }
        Relationships: []
      }
      gate_mission_backup_20261028: {
        Row: {
          backed_up_at: string
          kind: string
          row_id: string
          snapshot: Json
        }
        Insert: {
          backed_up_at?: string
          kind: string
          row_id: string
          snapshot: Json
        }
        Update: {
          backed_up_at?: string
          kind?: string
          row_id?: string
          snapshot?: Json
        }
        Relationships: []
      }
      inventory: {
        Row: {
          created_at: string
          id: string
          max_slots: number
          slot_alert_stage: number
          used_slots: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          max_slots?: number
          slot_alert_stage?: number
          used_slots?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          max_slots?: number
          slot_alert_stage?: number
          used_slots?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_item_events: {
        Row: {
          amount: number | null
          badge_id: string | null
          created_at: string
          event_type: string
          filled_after: number | null
          id: string
          inventory_item_id: string | null
          points_awarded: number | null
          serial_number: number | null
          user_id: string
        }
        Insert: {
          amount?: number | null
          badge_id?: string | null
          created_at?: string
          event_type: string
          filled_after?: number | null
          id?: string
          inventory_item_id?: string | null
          points_awarded?: number | null
          serial_number?: number | null
          user_id: string
        }
        Update: {
          amount?: number | null
          badge_id?: string | null
          created_at?: string
          event_type?: string
          filled_after?: number | null
          id?: string
          inventory_item_id?: string | null
          points_awarded?: number | null
          serial_number?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_item_events_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_item_events_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_item_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          badge_id: string
          destroyed_at: string | null
          drop_id: string | null
          dropped_at: string | null
          expires_at: string | null
          id: string
          inventory_id: string | null
          lock_reason: string | null
          locked: boolean
          obtained_at: string
          obtained_by: string
          point_awarded_at: string | null
          serial_number: number
          serial_prefix: string | null
          slotted_in: string | null
          unlock_filled: number
          unlock_points_required: number | null
          unlock_required: number | null
          unlocked_at: string | null
        }
        Insert: {
          badge_id: string
          destroyed_at?: string | null
          drop_id?: string | null
          dropped_at?: string | null
          expires_at?: string | null
          id?: string
          inventory_id?: string | null
          lock_reason?: string | null
          locked?: boolean
          obtained_at?: string
          obtained_by?: string
          point_awarded_at?: string | null
          serial_number: number
          serial_prefix?: string | null
          slotted_in?: string | null
          unlock_filled?: number
          unlock_points_required?: number | null
          unlock_required?: number | null
          unlocked_at?: string | null
        }
        Update: {
          badge_id?: string
          destroyed_at?: string | null
          drop_id?: string | null
          dropped_at?: string | null
          expires_at?: string | null
          id?: string
          inventory_id?: string | null
          lock_reason?: string | null
          locked?: boolean
          obtained_at?: string
          obtained_by?: string
          point_awarded_at?: string | null
          serial_number?: number
          serial_prefix?: string | null
          slotted_in?: string | null
          unlock_filled?: number
          unlock_points_required?: number | null
          unlock_required?: number | null
          unlocked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "poi_drops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "inventory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_slotted_in_fkey"
            columns: ["slotted_in"]
            isOneToOne: false
            referencedRelation: "user_item_book_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_policy: {
        Row: {
          id: number
          max_slots: number
          updated_at: string
        }
        Insert: {
          id?: number
          max_slots?: number
          updated_at?: string
        }
        Update: {
          id?: number
          max_slots?: number
          updated_at?: string
        }
        Relationships: []
      }
      issued_item_badges: {
        Row: {
          badge_id: string
          first_issued_at: string
        }
        Insert: {
          badge_id: string
          first_issued_at?: string
        }
        Update: {
          badge_id?: string
          first_issued_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "issued_item_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: true
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      issued_item_books: {
        Row: {
          first_issued_at: string
          item_book_id: string
        }
        Insert: {
          first_issued_at?: string
          item_book_id: string
        }
        Update: {
          first_issued_at?: string
          item_book_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "issued_item_books_item_book_id_fkey"
            columns: ["item_book_id"]
            isOneToOne: true
            referencedRelation: "item_books"
            referencedColumns: ["id"]
          },
        ]
      }
      item_badge_img_backup_20261111: {
        Row: {
          id: string | null
          old_image_url: string | null
        }
        Insert: {
          id?: string | null
          old_image_url?: string | null
        }
        Update: {
          id?: string | null
          old_image_url?: string | null
        }
        Relationships: []
      }
      item_book_img_backup_20261111: {
        Row: {
          id: string | null
          old_image_url: string | null
        }
        Insert: {
          id?: string | null
          old_image_url?: string | null
        }
        Update: {
          id?: string | null
          old_image_url?: string | null
        }
        Relationships: []
      }
      item_book_tier_default_rewards: {
        Row: {
          reward_points: number
          tier: Database["public"]["Enums"]["badge_rarity"]
          updated_at: string
        }
        Insert: {
          reward_points: number
          tier: Database["public"]["Enums"]["badge_rarity"]
          updated_at?: string
        }
        Update: {
          reward_points?: number
          tier?: Database["public"]["Enums"]["badge_rarity"]
          updated_at?: string
        }
        Relationships: []
      }
      item_book_tier_rewards: {
        Row: {
          item_book_id: string
          reward_badge_id: string | null
          reward_points: number | null
          tier: Database["public"]["Enums"]["badge_rarity"]
          updated_at: string
        }
        Insert: {
          item_book_id: string
          reward_badge_id?: string | null
          reward_points?: number | null
          tier: Database["public"]["Enums"]["badge_rarity"]
          updated_at?: string
        }
        Update: {
          item_book_id?: string
          reward_badge_id?: string | null
          reward_points?: number | null
          tier?: Database["public"]["Enums"]["badge_rarity"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "item_book_tier_rewards_item_book_id_fkey"
            columns: ["item_book_id"]
            isOneToOne: false
            referencedRelation: "item_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_book_tier_rewards_reward_badge_id_fkey"
            columns: ["reward_badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      item_books: {
        Row: {
          background_animation: Json | null
          background_color: string | null
          background_image_url: string | null
          background_shader_id: string | null
          background_video_url: string | null
          cover_params: Json | null
          created_at: string
          description: string
          drop_condition_json: Json | null
          drop_excluded: boolean
          gaze_motion: string | null
          id: string
          image_source: string | null
          image_url: string | null
          is_active: boolean
          name: string
          name_en: string | null
          required_activity_badge_id: string | null
          reward_badge_id: string | null
          reward_points: number
          story_text: string | null
          tier_mode: boolean
          tribe_id: string | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          background_animation?: Json | null
          background_color?: string | null
          background_image_url?: string | null
          background_shader_id?: string | null
          background_video_url?: string | null
          cover_params?: Json | null
          created_at?: string
          description: string
          drop_condition_json?: Json | null
          drop_excluded?: boolean
          gaze_motion?: string | null
          id?: string
          image_source?: string | null
          image_url?: string | null
          is_active?: boolean
          name: string
          name_en?: string | null
          required_activity_badge_id?: string | null
          reward_badge_id?: string | null
          reward_points?: number
          story_text?: string | null
          tier_mode?: boolean
          tribe_id?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          background_animation?: Json | null
          background_color?: string | null
          background_image_url?: string | null
          background_shader_id?: string | null
          background_video_url?: string | null
          cover_params?: Json | null
          created_at?: string
          description?: string
          drop_condition_json?: Json | null
          drop_excluded?: boolean
          gaze_motion?: string | null
          id?: string
          image_source?: string | null
          image_url?: string | null
          is_active?: boolean
          name?: string
          name_en?: string | null
          required_activity_badge_id?: string | null
          reward_badge_id?: string | null
          reward_points?: number
          story_text?: string | null
          tier_mode?: boolean
          tribe_id?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "item_books_required_activity_badge_id_fkey"
            columns: ["required_activity_badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_books_reward_badge_id_fkey"
            columns: ["reward_badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_books_tribe_id_fkey"
            columns: ["tribe_id"]
            isOneToOne: false
            referencedRelation: "tribes"
            referencedColumns: ["id"]
          },
        ]
      }
      item_books_cover_backup_20261118: {
        Row: {
          id: string | null
          new_image_url: string | null
          old_image_url: string | null
          picked_badge_id: string | null
        }
        Insert: {
          id?: string | null
          new_image_url?: string | null
          old_image_url?: string | null
          picked_badge_id?: string | null
        }
        Update: {
          id?: string | null
          new_image_url?: string | null
          old_image_url?: string | null
          picked_badge_id?: string | null
        }
        Relationships: []
      }
      item_issue_log: {
        Row: {
          badge_id: string | null
          created_at: string
          id: string
          inventory_item_id: string | null
          locked: boolean
          rarity: Database["public"]["Enums"]["badge_rarity"] | null
          rolled_rarity: Database["public"]["Enums"]["badge_rarity"] | null
          route: string
          serial_number: number | null
          source_activity_id: string | null
          user_id: string
        }
        Insert: {
          badge_id?: string | null
          created_at?: string
          id?: string
          inventory_item_id?: string | null
          locked?: boolean
          rarity?: Database["public"]["Enums"]["badge_rarity"] | null
          rolled_rarity?: Database["public"]["Enums"]["badge_rarity"] | null
          route: string
          serial_number?: number | null
          source_activity_id?: string | null
          user_id: string
        }
        Update: {
          badge_id?: string | null
          created_at?: string
          id?: string
          inventory_item_id?: string | null
          locked?: boolean
          rarity?: Database["public"]["Enums"]["badge_rarity"] | null
          rolled_rarity?: Database["public"]["Enums"]["badge_rarity"] | null
          route?: string
          serial_number?: number | null
          source_activity_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "item_issue_log_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_issue_log_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_issue_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      jam_daily_earned: {
        Row: {
          amount: number
          earned_on: string
          user_id: string
        }
        Insert: {
          amount?: number
          earned_on: string
          user_id: string
        }
        Update: {
          amount?: number
          earned_on?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jam_daily_earned_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      jam_policy: {
        Row: {
          common_streak_threshold: number
          id: number
          intensity_hard: number
          intensity_light: number
          intensity_normal: number
          locked_min_common: number
          locked_min_epic: number
          locked_min_mystic: number
          locked_min_rare: number
          locked_points_common: number
          locked_points_epic: number
          locked_points_mystic: number
          locked_points_rare: number
          locked_roll_probability: number
          mass_earn_alert_multiplier: number
          mass_earn_alert_no_history_amount: number
          mass_earn_alert_weeks: number
          service_jam_daily_cap: number
          service_jam_weekly_cap: number
          sync_item_bonus_jam_divisor: number
          sync_item_bonus_max_probability: number
          sync_item_bonus_rolls: number
          sync_item_guaranteed: number
          sync_item_guaranteed_hiking: number
          sync_rarity_common: number
          sync_rarity_epic: number
          sync_rarity_mystic: number
          sync_rarity_rare: number
          updated_at: string
        }
        Insert: {
          common_streak_threshold?: number
          id?: number
          intensity_hard?: number
          intensity_light?: number
          intensity_normal?: number
          locked_min_common?: number
          locked_min_epic?: number
          locked_min_mystic?: number
          locked_min_rare?: number
          locked_points_common?: number
          locked_points_epic?: number
          locked_points_mystic?: number
          locked_points_rare?: number
          locked_roll_probability?: number
          mass_earn_alert_multiplier?: number
          mass_earn_alert_no_history_amount?: number
          mass_earn_alert_weeks?: number
          service_jam_daily_cap?: number
          service_jam_weekly_cap?: number
          sync_item_bonus_jam_divisor?: number
          sync_item_bonus_max_probability?: number
          sync_item_bonus_rolls?: number
          sync_item_guaranteed?: number
          sync_item_guaranteed_hiking?: number
          sync_rarity_common?: number
          sync_rarity_epic?: number
          sync_rarity_mystic?: number
          sync_rarity_rare?: number
          updated_at?: string
        }
        Update: {
          common_streak_threshold?: number
          id?: number
          intensity_hard?: number
          intensity_light?: number
          intensity_normal?: number
          locked_min_common?: number
          locked_min_epic?: number
          locked_min_mystic?: number
          locked_min_rare?: number
          locked_points_common?: number
          locked_points_epic?: number
          locked_points_mystic?: number
          locked_points_rare?: number
          locked_roll_probability?: number
          mass_earn_alert_multiplier?: number
          mass_earn_alert_no_history_amount?: number
          mass_earn_alert_weeks?: number
          service_jam_daily_cap?: number
          service_jam_weekly_cap?: number
          sync_item_bonus_jam_divisor?: number
          sync_item_bonus_max_probability?: number
          sync_item_bonus_rolls?: number
          sync_item_guaranteed?: number
          sync_item_guaranteed_hiking?: number
          sync_rarity_common?: number
          sync_rarity_epic?: number
          sync_rarity_mystic?: number
          sync_rarity_rare?: number
          updated_at?: string
        }
        Relationships: []
      }
      jam_service_daily: {
        Row: {
          amount: number
          kst_date: string
          user_id: string
        }
        Insert: {
          amount?: number
          kst_date: string
          user_id: string
        }
        Update: {
          amount?: number
          kst_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jam_service_daily_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      jam_transactions: {
        Row: {
          admin_reason_label: string | null
          admin_reason_note: string | null
          admin_user_id: string | null
          amount: number
          created_at: string
          id: string
          reason: string
          source_activity_id: string | null
          source_event_key: string | null
          user_id: string
        }
        Insert: {
          admin_reason_label?: string | null
          admin_reason_note?: string | null
          admin_user_id?: string | null
          amount: number
          created_at?: string
          id?: string
          reason: string
          source_activity_id?: string | null
          source_event_key?: string | null
          user_id: string
        }
        Update: {
          admin_reason_label?: string | null
          admin_reason_note?: string | null
          admin_user_id?: string | null
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          source_activity_id?: string | null
          source_event_key?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jam_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      jam_wallets: {
        Row: {
          balance: number
          total_earned: number
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          total_earned?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          total_earned?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jam_wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      launch_backup_20261026: {
        Row: {
          backed_up_at: string
          kind: string
          row_id: string
          snapshot: Json
        }
        Insert: {
          backed_up_at?: string
          kind: string
          row_id: string
          snapshot: Json
        }
        Update: {
          backed_up_at?: string
          kind?: string
          row_id?: string
          snapshot?: Json
        }
        Relationships: []
      }
      launch_backup_20261106: {
        Row: {
          backed_up_at: string
          kind: string
          row_id: string | null
          snapshot: Json
        }
        Insert: {
          backed_up_at?: string
          kind: string
          row_id?: string | null
          snapshot: Json
        }
        Update: {
          backed_up_at?: string
          kind?: string
          row_id?: string | null
          snapshot?: Json
        }
        Relationships: []
      }
      mission_allowed_tribes: {
        Row: {
          created_at: string
          mission_id: string
          tribe_id: string
        }
        Insert: {
          created_at?: string
          mission_id: string
          tribe_id: string
        }
        Update: {
          created_at?: string
          mission_id?: string
          tribe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_allowed_tribes_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mission_allowed_tribes_tribe_id_fkey"
            columns: ["tribe_id"]
            isOneToOne: false
            referencedRelation: "tribes"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_copy_backup_20261104: {
        Row: {
          backed_up_at: string
          kind: string
          row_id: string
          snapshot: Json
        }
        Insert: {
          backed_up_at?: string
          kind: string
          row_id: string
          snapshot: Json
        }
        Update: {
          backed_up_at?: string
          kind?: string
          row_id?: string
          snapshot?: Json
        }
        Relationships: []
      }
      mission_item_rewards: {
        Row: {
          badge_id: string
          created_at: string
          id: string
          inventory_item_id: string | null
          lock_reason: string | null
          locked: boolean
          mission_id: string
          resolved_at: string | null
          status: string
          unlock_required: number | null
          user_id: string
        }
        Insert: {
          badge_id: string
          created_at?: string
          id?: string
          inventory_item_id?: string | null
          lock_reason?: string | null
          locked?: boolean
          mission_id: string
          resolved_at?: string | null
          status?: string
          unlock_required?: number | null
          user_id: string
        }
        Update: {
          badge_id?: string
          created_at?: string
          id?: string
          inventory_item_id?: string | null
          lock_reason?: string | null
          locked?: boolean
          mission_id?: string
          resolved_at?: string | null
          status?: string
          unlock_required?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_item_rewards_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mission_item_rewards_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mission_item_rewards_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mission_item_rewards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_participation_cancellations: {
        Row: {
          cancelled_at: string
          id: string
          joined_at: string
          mission_id: string
          new_tribe_id: string | null
          progress_value: number
          reason: string
          user_id: string
          was_completed: boolean
        }
        Insert: {
          cancelled_at?: string
          id?: string
          joined_at: string
          mission_id: string
          new_tribe_id?: string | null
          progress_value?: number
          reason?: string
          user_id: string
          was_completed?: boolean
        }
        Update: {
          cancelled_at?: string
          id?: string
          joined_at?: string
          mission_id?: string
          new_tribe_id?: string | null
          progress_value?: number
          reason?: string
          user_id?: string
          was_completed?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "mission_participation_cancellations_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mission_participation_cancellations_new_tribe_id_fkey"
            columns: ["new_tribe_id"]
            isOneToOne: false
            referencedRelation: "tribes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mission_participation_cancellations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_rank_snapshots: {
        Row: {
          captured_at: string
          mission_id: string
          rank: number
          user_id: string
        }
        Insert: {
          captured_at?: string
          mission_id: string
          rank: number
          user_id: string
        }
        Update: {
          captured_at?: string
          mission_id?: string
          rank?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_rank_snapshots_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mission_rank_snapshots_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      missions: {
        Row: {
          condition_json: Json
          condition_text: string | null
          created_at: string
          description: string | null
          ends_at: string | null
          exposure_at: string | null
          exposure_mode: string
          gate_axis: string | null
          gate_stage: string | null
          gated_badge_id: string | null
          id: string
          image_source: string | null
          image_url: string | null
          max_completions: number | null
          mission_type: string
          reward_badge_ids: string[]
          reward_id: string | null
          reward_points: number | null
          reward_type: string | null
          starts_at: string
          status_display_type: string
          title: string
          visibility_rule_json: Json | null
          visible_rank_count: number | null
        }
        Insert: {
          condition_json: Json
          condition_text?: string | null
          created_at?: string
          description?: string | null
          ends_at?: string | null
          exposure_at?: string | null
          exposure_mode?: string
          gate_axis?: string | null
          gate_stage?: string | null
          gated_badge_id?: string | null
          id?: string
          image_source?: string | null
          image_url?: string | null
          max_completions?: number | null
          mission_type: string
          reward_badge_ids?: string[]
          reward_id?: string | null
          reward_points?: number | null
          reward_type?: string | null
          starts_at: string
          status_display_type?: string
          title: string
          visibility_rule_json?: Json | null
          visible_rank_count?: number | null
        }
        Update: {
          condition_json?: Json
          condition_text?: string | null
          created_at?: string
          description?: string | null
          ends_at?: string | null
          exposure_at?: string | null
          exposure_mode?: string
          gate_axis?: string | null
          gate_stage?: string | null
          gated_badge_id?: string | null
          id?: string
          image_source?: string | null
          image_url?: string | null
          max_completions?: number | null
          mission_type?: string
          reward_badge_ids?: string[]
          reward_id?: string | null
          reward_points?: number | null
          reward_type?: string | null
          starts_at?: string
          status_display_type?: string
          title?: string
          visibility_rule_json?: Json | null
          visible_rank_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "missions_gated_badge_id_fkey"
            columns: ["gated_badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      missions_backup_20261126: {
        Row: {
          condition_json: Json | null
          condition_text: string | null
          created_at: string | null
          description: string | null
          ends_at: string | null
          exposure_at: string | null
          exposure_mode: string | null
          gate_axis: string | null
          gate_stage: string | null
          gated_badge_id: string | null
          id: string | null
          image_source: string | null
          image_url: string | null
          max_completions: number | null
          mission_type: string | null
          reward_badge_ids: string[] | null
          reward_id: string | null
          reward_points: number | null
          reward_type: string | null
          starts_at: string | null
          status_display_type: string | null
          title: string | null
          visibility_rule_json: Json | null
          visible_rank_count: number | null
        }
        Insert: {
          condition_json?: Json | null
          condition_text?: string | null
          created_at?: string | null
          description?: string | null
          ends_at?: string | null
          exposure_at?: string | null
          exposure_mode?: string | null
          gate_axis?: string | null
          gate_stage?: string | null
          gated_badge_id?: string | null
          id?: string | null
          image_source?: string | null
          image_url?: string | null
          max_completions?: number | null
          mission_type?: string | null
          reward_badge_ids?: string[] | null
          reward_id?: string | null
          reward_points?: number | null
          reward_type?: string | null
          starts_at?: string | null
          status_display_type?: string | null
          title?: string | null
          visibility_rule_json?: Json | null
          visible_rank_count?: number | null
        }
        Update: {
          condition_json?: Json | null
          condition_text?: string | null
          created_at?: string | null
          description?: string | null
          ends_at?: string | null
          exposure_at?: string | null
          exposure_mode?: string | null
          gate_axis?: string | null
          gate_stage?: string | null
          gated_badge_id?: string | null
          id?: string | null
          image_source?: string | null
          image_url?: string | null
          max_completions?: number | null
          mission_type?: string | null
          reward_badge_ids?: string[] | null
          reward_id?: string | null
          reward_points?: number | null
          reward_type?: string | null
          starts_at?: string | null
          status_display_type?: string | null
          title?: string | null
          visibility_rule_json?: Json | null
          visible_rank_count?: number | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          actor_count: number
          actor_user_id: string | null
          bumps_badge: boolean
          created_at: string
          group_key: string | null
          id: string
          payload: Json
          type: Database["public"]["Enums"]["notification_type"]
          updated_at: string
          user_id: string
        }
        Insert: {
          actor_count?: number
          actor_user_id?: string | null
          bumps_badge?: boolean
          created_at?: string
          group_key?: string | null
          id?: string
          payload?: Json
          type: Database["public"]["Enums"]["notification_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          actor_count?: number
          actor_user_id?: string | null
          bumps_badge?: boolean
          created_at?: string
          group_key?: string | null
          id?: string
          payload?: Json
          type?: Database["public"]["Enums"]["notification_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_bundle_items: {
        Row: {
          bundle_id: string
          created_at: string
          created_resource: Json | null
          edited: Json | null
          ends_at: string | null
          format_errors: Json
          id: string
          item_key: string | null
          kind: string | null
          original: Json
          pattern_no: string | null
          position: number
          starts_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          bundle_id: string
          created_at?: string
          created_resource?: Json | null
          edited?: Json | null
          ends_at?: string | null
          format_errors?: Json
          id?: string
          item_key?: string | null
          kind?: string | null
          original: Json
          pattern_no?: string | null
          position: number
          starts_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          bundle_id?: string
          created_at?: string
          created_resource?: Json | null
          edited?: Json | null
          ends_at?: string | null
          format_errors?: Json
          id?: string
          item_key?: string | null
          kind?: string | null
          original?: Json
          pattern_no?: string | null
          position?: number
          starts_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ops_bundle_items_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "ops_bundles"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_bundle_items_backup_20261101: {
        Row: {
          bundle_id: string | null
          created_at: string | null
          created_resource: Json | null
          edited: Json | null
          ends_at: string | null
          format_errors: Json | null
          id: string | null
          item_key: string | null
          kind: string | null
          original: Json | null
          pattern_no: string | null
          position: number | null
          starts_at: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          bundle_id?: string | null
          created_at?: string | null
          created_resource?: Json | null
          edited?: Json | null
          ends_at?: string | null
          format_errors?: Json | null
          id?: string | null
          item_key?: string | null
          kind?: string | null
          original?: Json | null
          pattern_no?: string | null
          position?: number | null
          starts_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          bundle_id?: string | null
          created_at?: string | null
          created_resource?: Json | null
          edited?: Json | null
          ends_at?: string | null
          format_errors?: Json | null
          id?: string | null
          item_key?: string | null
          kind?: string | null
          original?: Json | null
          pattern_no?: string | null
          position?: number | null
          starts_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ops_bundle_items_backup_20261102: {
        Row: {
          bundle_id: string | null
          created_at: string | null
          created_resource: Json | null
          edited: Json | null
          ends_at: string | null
          format_errors: Json | null
          id: string | null
          item_key: string | null
          kind: string | null
          original: Json | null
          pattern_no: string | null
          position: number | null
          starts_at: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          bundle_id?: string | null
          created_at?: string | null
          created_resource?: Json | null
          edited?: Json | null
          ends_at?: string | null
          format_errors?: Json | null
          id?: string | null
          item_key?: string | null
          kind?: string | null
          original?: Json | null
          pattern_no?: string | null
          position?: number | null
          starts_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          bundle_id?: string | null
          created_at?: string | null
          created_resource?: Json | null
          edited?: Json | null
          ends_at?: string | null
          format_errors?: Json | null
          id?: string | null
          item_key?: string | null
          kind?: string | null
          original?: Json | null
          pattern_no?: string | null
          position?: number | null
          starts_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ops_bundle_items_backup_20261102b: {
        Row: {
          bundle_id: string | null
          created_at: string | null
          created_resource: Json | null
          edited: Json | null
          ends_at: string | null
          format_errors: Json | null
          id: string | null
          item_key: string | null
          kind: string | null
          original: Json | null
          pattern_no: string | null
          position: number | null
          starts_at: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          bundle_id?: string | null
          created_at?: string | null
          created_resource?: Json | null
          edited?: Json | null
          ends_at?: string | null
          format_errors?: Json | null
          id?: string | null
          item_key?: string | null
          kind?: string | null
          original?: Json | null
          pattern_no?: string | null
          position?: number | null
          starts_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          bundle_id?: string | null
          created_at?: string | null
          created_resource?: Json | null
          edited?: Json | null
          ends_at?: string | null
          format_errors?: Json | null
          id?: string | null
          item_key?: string | null
          kind?: string | null
          original?: Json | null
          pattern_no?: string | null
          position?: number | null
          starts_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ops_bundle_items_backup_20261126: {
        Row: {
          bundle_id: string | null
          created_at: string | null
          created_resource: Json | null
          edited: Json | null
          ends_at: string | null
          format_errors: Json | null
          id: string | null
          item_key: string | null
          kind: string | null
          original: Json | null
          pattern_no: string | null
          position: number | null
          starts_at: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          bundle_id?: string | null
          created_at?: string | null
          created_resource?: Json | null
          edited?: Json | null
          ends_at?: string | null
          format_errors?: Json | null
          id?: string | null
          item_key?: string | null
          kind?: string | null
          original?: Json | null
          pattern_no?: string | null
          position?: number | null
          starts_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          bundle_id?: string | null
          created_at?: string | null
          created_resource?: Json | null
          edited?: Json | null
          ends_at?: string | null
          format_errors?: Json | null
          id?: string | null
          item_key?: string | null
          kind?: string | null
          original?: Json | null
          pattern_no?: string | null
          position?: number | null
          starts_at?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ops_bundles: {
        Row: {
          author: string
          bundle_id: string
          color_rationale_link: string | null
          format_errors: Json
          hypothesis: string | null
          id: string
          is_sample: boolean
          raw: Json
          raw_hash: string
          received_at: string
          routine_run: Json | null
          title: string | null
          trends: Json | null
          week: string | null
        }
        Insert: {
          author: string
          bundle_id: string
          color_rationale_link?: string | null
          format_errors?: Json
          hypothesis?: string | null
          id?: string
          is_sample?: boolean
          raw: Json
          raw_hash: string
          received_at?: string
          routine_run?: Json | null
          title?: string | null
          trends?: Json | null
          week?: string | null
        }
        Update: {
          author?: string
          bundle_id?: string
          color_rationale_link?: string | null
          format_errors?: Json
          hypothesis?: string | null
          id?: string
          is_sample?: boolean
          raw?: Json
          raw_hash?: string
          received_at?: string
          routine_run?: Json | null
          title?: string | null
          trends?: Json | null
          week?: string | null
        }
        Relationships: []
      }
      ops_bundles_backup_20261101: {
        Row: {
          author: string | null
          bundle_id: string | null
          color_rationale_link: string | null
          format_errors: Json | null
          hypothesis: string | null
          id: string | null
          is_sample: boolean | null
          raw: Json | null
          raw_hash: string | null
          received_at: string | null
          routine_run: Json | null
          title: string | null
          trends: Json | null
          week: string | null
        }
        Insert: {
          author?: string | null
          bundle_id?: string | null
          color_rationale_link?: string | null
          format_errors?: Json | null
          hypothesis?: string | null
          id?: string | null
          is_sample?: boolean | null
          raw?: Json | null
          raw_hash?: string | null
          received_at?: string | null
          routine_run?: Json | null
          title?: string | null
          trends?: Json | null
          week?: string | null
        }
        Update: {
          author?: string | null
          bundle_id?: string | null
          color_rationale_link?: string | null
          format_errors?: Json | null
          hypothesis?: string | null
          id?: string | null
          is_sample?: boolean | null
          raw?: Json | null
          raw_hash?: string | null
          received_at?: string | null
          routine_run?: Json | null
          title?: string | null
          trends?: Json | null
          week?: string | null
        }
        Relationships: []
      }
      ops_bundles_backup_20261102: {
        Row: {
          author: string | null
          bundle_id: string | null
          color_rationale_link: string | null
          format_errors: Json | null
          hypothesis: string | null
          id: string | null
          is_sample: boolean | null
          raw: Json | null
          raw_hash: string | null
          received_at: string | null
          routine_run: Json | null
          title: string | null
          trends: Json | null
          week: string | null
        }
        Insert: {
          author?: string | null
          bundle_id?: string | null
          color_rationale_link?: string | null
          format_errors?: Json | null
          hypothesis?: string | null
          id?: string | null
          is_sample?: boolean | null
          raw?: Json | null
          raw_hash?: string | null
          received_at?: string | null
          routine_run?: Json | null
          title?: string | null
          trends?: Json | null
          week?: string | null
        }
        Update: {
          author?: string | null
          bundle_id?: string | null
          color_rationale_link?: string | null
          format_errors?: Json | null
          hypothesis?: string | null
          id?: string | null
          is_sample?: boolean | null
          raw?: Json | null
          raw_hash?: string | null
          received_at?: string | null
          routine_run?: Json | null
          title?: string | null
          trends?: Json | null
          week?: string | null
        }
        Relationships: []
      }
      ops_bundles_backup_20261102b: {
        Row: {
          author: string | null
          bundle_id: string | null
          color_rationale_link: string | null
          format_errors: Json | null
          hypothesis: string | null
          id: string | null
          is_sample: boolean | null
          raw: Json | null
          raw_hash: string | null
          received_at: string | null
          routine_run: Json | null
          title: string | null
          trends: Json | null
          week: string | null
        }
        Insert: {
          author?: string | null
          bundle_id?: string | null
          color_rationale_link?: string | null
          format_errors?: Json | null
          hypothesis?: string | null
          id?: string | null
          is_sample?: boolean | null
          raw?: Json | null
          raw_hash?: string | null
          received_at?: string | null
          routine_run?: Json | null
          title?: string | null
          trends?: Json | null
          week?: string | null
        }
        Update: {
          author?: string | null
          bundle_id?: string | null
          color_rationale_link?: string | null
          format_errors?: Json | null
          hypothesis?: string | null
          id?: string | null
          is_sample?: boolean | null
          raw?: Json | null
          raw_hash?: string | null
          received_at?: string | null
          routine_run?: Json | null
          title?: string | null
          trends?: Json | null
          week?: string | null
        }
        Relationships: []
      }
      ops_decisions: {
        Row: {
          action: string
          actor: string
          batch_id: string | null
          bundle_id: string
          created_at: string
          diff: Json | null
          id: string
          item_id: string | null
          reason: string | null
          slack_result: Json | null
        }
        Insert: {
          action: string
          actor: string
          batch_id?: string | null
          bundle_id: string
          created_at?: string
          diff?: Json | null
          id?: string
          item_id?: string | null
          reason?: string | null
          slack_result?: Json | null
        }
        Update: {
          action?: string
          actor?: string
          batch_id?: string | null
          bundle_id?: string
          created_at?: string
          diff?: Json | null
          id?: string
          item_id?: string | null
          reason?: string | null
          slack_result?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "ops_decisions_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "ops_bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ops_decisions_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "ops_bundle_items"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_decisions_backup_20261101: {
        Row: {
          action: string | null
          actor: string | null
          batch_id: string | null
          bundle_id: string | null
          created_at: string | null
          diff: Json | null
          id: string | null
          item_id: string | null
          reason: string | null
          slack_result: Json | null
        }
        Insert: {
          action?: string | null
          actor?: string | null
          batch_id?: string | null
          bundle_id?: string | null
          created_at?: string | null
          diff?: Json | null
          id?: string | null
          item_id?: string | null
          reason?: string | null
          slack_result?: Json | null
        }
        Update: {
          action?: string | null
          actor?: string | null
          batch_id?: string | null
          bundle_id?: string | null
          created_at?: string | null
          diff?: Json | null
          id?: string | null
          item_id?: string | null
          reason?: string | null
          slack_result?: Json | null
        }
        Relationships: []
      }
      ops_decisions_backup_20261102: {
        Row: {
          action: string | null
          actor: string | null
          batch_id: string | null
          bundle_id: string | null
          created_at: string | null
          diff: Json | null
          id: string | null
          item_id: string | null
          reason: string | null
          slack_result: Json | null
        }
        Insert: {
          action?: string | null
          actor?: string | null
          batch_id?: string | null
          bundle_id?: string | null
          created_at?: string | null
          diff?: Json | null
          id?: string | null
          item_id?: string | null
          reason?: string | null
          slack_result?: Json | null
        }
        Update: {
          action?: string | null
          actor?: string | null
          batch_id?: string | null
          bundle_id?: string | null
          created_at?: string | null
          diff?: Json | null
          id?: string | null
          item_id?: string | null
          reason?: string | null
          slack_result?: Json | null
        }
        Relationships: []
      }
      ops_decisions_backup_20261102b: {
        Row: {
          action: string | null
          actor: string | null
          batch_id: string | null
          bundle_id: string | null
          created_at: string | null
          diff: Json | null
          id: string | null
          item_id: string | null
          reason: string | null
          slack_result: Json | null
        }
        Insert: {
          action?: string | null
          actor?: string | null
          batch_id?: string | null
          bundle_id?: string | null
          created_at?: string | null
          diff?: Json | null
          id?: string | null
          item_id?: string | null
          reason?: string | null
          slack_result?: Json | null
        }
        Update: {
          action?: string | null
          actor?: string | null
          batch_id?: string | null
          bundle_id?: string | null
          created_at?: string | null
          diff?: Json | null
          id?: string | null
          item_id?: string | null
          reason?: string | null
          slack_result?: Json | null
        }
        Relationships: []
      }
      ops_dev_requests: {
        Row: {
          created_at: string
          created_by: string | null
          detail: string
          id: string
          no: number
          origin: string
          policy_id: string | null
          status: string
          ticket_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          detail?: string
          id?: string
          no?: never
          origin: string
          policy_id?: string | null
          status?: string
          ticket_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          detail?: string
          id?: string
          no?: never
          origin?: string
          policy_id?: string | null
          status?: string
          ticket_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      ops_pattern_common_rules: {
        Row: {
          body: string
          created_at: string
          rule_no: number
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          body: string
          created_at?: string
          rule_no: number
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          rule_no?: number
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ops_pattern_taste_signals: {
        Row: {
          basis: string
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          evidence_decision_id: string | null
          id: string
          name: string
          pattern_no: string | null
          reason: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          basis?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          evidence_decision_id?: string | null
          id?: string
          name: string
          pattern_no?: string | null
          reason: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          basis?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          evidence_decision_id?: string | null
          id?: string
          name?: string
          pattern_no?: string | null
          reason?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ops_pattern_taste_signals_evidence_decision_id_fkey"
            columns: ["evidence_decision_id"]
            isOneToOne: false
            referencedRelation: "ops_decisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ops_pattern_taste_signals_pattern_no_fkey"
            columns: ["pattern_no"]
            isOneToOne: false
            referencedRelation: "ops_patterns"
            referencedColumns: ["pattern_no"]
          },
        ]
      }
      ops_patterns: {
        Row: {
          angles: Json
          card_shapes: Json
          created_at: string
          knobs: Json
          menus: string[]
          name: string
          origin: string
          origin_item_id: string | null
          pattern_no: string
          pause_reason: string | null
          pitfalls: string
          principle: string
          samples: Json
          status: string
          topic: string | null
          updated_at: string
          updated_by: string | null
          user_experience: string
        }
        Insert: {
          angles?: Json
          card_shapes?: Json
          created_at?: string
          knobs?: Json
          menus?: string[]
          name: string
          origin?: string
          origin_item_id?: string | null
          pattern_no: string
          pause_reason?: string | null
          pitfalls?: string
          principle: string
          samples?: Json
          status?: string
          topic?: string | null
          updated_at?: string
          updated_by?: string | null
          user_experience: string
        }
        Update: {
          angles?: Json
          card_shapes?: Json
          created_at?: string
          knobs?: Json
          menus?: string[]
          name?: string
          origin?: string
          origin_item_id?: string | null
          pattern_no?: string
          pause_reason?: string | null
          pitfalls?: string
          principle?: string
          samples?: Json
          status?: string
          topic?: string | null
          updated_at?: string
          updated_by?: string | null
          user_experience?: string
        }
        Relationships: [
          {
            foreignKeyName: "ops_patterns_origin_item_id_fkey"
            columns: ["origin_item_id"]
            isOneToOne: false
            referencedRelation: "ops_bundle_items"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_patterns_backup_20261031: {
        Row: {
          card_shapes: Json | null
          created_at: string | null
          knobs: Json | null
          menus: string[] | null
          name: string | null
          origin: string | null
          origin_item_id: string | null
          pattern_no: string | null
          pause_reason: string | null
          pitfalls: string | null
          principle: string | null
          samples: Json | null
          status: string | null
          updated_at: string | null
          updated_by: string | null
          user_experience: string | null
        }
        Insert: {
          card_shapes?: Json | null
          created_at?: string | null
          knobs?: Json | null
          menus?: string[] | null
          name?: string | null
          origin?: string | null
          origin_item_id?: string | null
          pattern_no?: string | null
          pause_reason?: string | null
          pitfalls?: string | null
          principle?: string | null
          samples?: Json | null
          status?: string | null
          updated_at?: string | null
          updated_by?: string | null
          user_experience?: string | null
        }
        Update: {
          card_shapes?: Json | null
          created_at?: string | null
          knobs?: Json | null
          menus?: string[] | null
          name?: string | null
          origin?: string | null
          origin_item_id?: string | null
          pattern_no?: string | null
          pause_reason?: string | null
          pitfalls?: string | null
          principle?: string | null
          samples?: Json | null
          status?: string | null
          updated_at?: string | null
          updated_by?: string | null
          user_experience?: string | null
        }
        Relationships: []
      }
      ops_patterns_backup_372: {
        Row: {
          angles: Json | null
          card_shapes: Json | null
          created_at: string | null
          knobs: Json | null
          menus: string[] | null
          name: string | null
          origin: string | null
          origin_item_id: string | null
          pattern_no: string | null
          pause_reason: string | null
          pitfalls: string | null
          principle: string | null
          samples: Json | null
          status: string | null
          topic: string | null
          updated_at: string | null
          updated_by: string | null
          user_experience: string | null
        }
        Insert: {
          angles?: Json | null
          card_shapes?: Json | null
          created_at?: string | null
          knobs?: Json | null
          menus?: string[] | null
          name?: string | null
          origin?: string | null
          origin_item_id?: string | null
          pattern_no?: string | null
          pause_reason?: string | null
          pitfalls?: string | null
          principle?: string | null
          samples?: Json | null
          status?: string | null
          topic?: string | null
          updated_at?: string | null
          updated_by?: string | null
          user_experience?: string | null
        }
        Update: {
          angles?: Json | null
          card_shapes?: Json | null
          created_at?: string | null
          knobs?: Json | null
          menus?: string[] | null
          name?: string | null
          origin?: string | null
          origin_item_id?: string | null
          pattern_no?: string | null
          pause_reason?: string | null
          pitfalls?: string | null
          principle?: string | null
          samples?: Json | null
          status?: string | null
          topic?: string | null
          updated_at?: string | null
          updated_by?: string | null
          user_experience?: string | null
        }
        Relationships: []
      }
      ops_patterns_card_shapes_backup_20261122: {
        Row: {
          card_shapes: Json | null
          pattern_no: string | null
        }
        Insert: {
          card_shapes?: Json | null
          pattern_no?: string | null
        }
        Update: {
          card_shapes?: Json | null
          pattern_no?: string | null
        }
        Relationships: []
      }
      ops_routine_starts: {
        Row: {
          agents: Json
          author: string
          bundle_id: string | null
          id: string
          run_key: string
          started_at: string
          week: string | null
        }
        Insert: {
          agents?: Json
          author: string
          bundle_id?: string | null
          id?: string
          run_key: string
          started_at?: string
          week?: string | null
        }
        Update: {
          agents?: Json
          author?: string
          bundle_id?: string | null
          id?: string
          run_key?: string
          started_at?: string
          week?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ops_routine_starts_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "ops_bundles"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_routine_starts_backup_20261101: {
        Row: {
          agents: Json | null
          author: string | null
          bundle_id: string | null
          id: string | null
          run_key: string | null
          started_at: string | null
          week: string | null
        }
        Insert: {
          agents?: Json | null
          author?: string | null
          bundle_id?: string | null
          id?: string | null
          run_key?: string | null
          started_at?: string | null
          week?: string | null
        }
        Update: {
          agents?: Json | null
          author?: string | null
          bundle_id?: string | null
          id?: string | null
          run_key?: string | null
          started_at?: string | null
          week?: string | null
        }
        Relationships: []
      }
      ops_rules: {
        Row: {
          enabled: boolean
          level: string
          previous_value: Json | null
          rule_group: string
          rule_key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          enabled?: boolean
          level: string
          previous_value?: Json | null
          rule_group: string
          rule_key: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          enabled?: boolean
          level?: string
          previous_value?: Json | null
          rule_group?: string
          rule_key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      ops_trend_sources: {
        Row: {
          created_at: string
          created_by: string | null
          enabled: boolean
          id: string
          kind: string
          location: string
          name: string
          no: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          id?: string
          kind: string
          location?: string
          name: string
          no?: never
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          id?: string
          kind?: string
          location?: string
          name?: string
          no?: never
          updated_at?: string
        }
        Relationships: []
      }
      ops_w49_retry_merge_backup_20261124: {
        Row: {
          id: string
          kind: string
          row_data: Json
        }
        Insert: {
          id: string
          kind: string
          row_data: Json
        }
        Update: {
          id?: string
          kind?: string
          row_data?: Json
        }
        Relationships: []
      }
      poi: {
        Row: {
          category: string
          created_at: string
          gu: string | null
          id: string
          is_active: boolean
          latitude: number
          linked_badge_id: string | null
          longitude: number
          name: string
          naver_category: string | null
          naver_id: string | null
          naver_keyword: string | null
          osm_id: string | null
          pending_review: boolean
          poi_tier: number
          radius_meters: number
          sido: string | null
        }
        Insert: {
          category?: string
          created_at?: string
          gu?: string | null
          id?: string
          is_active?: boolean
          latitude: number
          linked_badge_id?: string | null
          longitude: number
          name: string
          naver_category?: string | null
          naver_id?: string | null
          naver_keyword?: string | null
          osm_id?: string | null
          pending_review?: boolean
          poi_tier?: number
          radius_meters?: number
          sido?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          gu?: string | null
          id?: string
          is_active?: boolean
          latitude?: number
          linked_badge_id?: string | null
          longitude?: number
          name?: string
          naver_category?: string | null
          naver_id?: string | null
          naver_keyword?: string | null
          osm_id?: string | null
          pending_review?: boolean
          poi_tier?: number
          radius_meters?: number
          sido?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "poi_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "poi_categories"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "poi_linked_badge_id_fkey"
            columns: ["linked_badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      poi_backup_144: {
        Row: {
          category: string | null
          created_at: string | null
          id: string | null
          is_active: boolean | null
          latitude: number | null
          linked_badge_id: string | null
          longitude: number | null
          name: string | null
          naver_category: string | null
          naver_id: string | null
          naver_keyword: string | null
          osm_id: string | null
          pending_review: boolean | null
          poi_tier: number | null
          radius_meters: number | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          latitude?: number | null
          linked_badge_id?: string | null
          longitude?: number | null
          name?: string | null
          naver_category?: string | null
          naver_id?: string | null
          naver_keyword?: string | null
          osm_id?: string | null
          pending_review?: boolean | null
          poi_tier?: number | null
          radius_meters?: number | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          latitude?: number | null
          linked_badge_id?: string | null
          longitude?: number | null
          name?: string | null
          naver_category?: string | null
          naver_id?: string | null
          naver_keyword?: string | null
          osm_id?: string | null
          pending_review?: boolean | null
          poi_tier?: number | null
          radius_meters?: number | null
        }
        Relationships: []
      }
      poi_blocks: {
        Row: {
          blocked_until: string
          created_at: string
          id: string
          poi_id: string
          reason: string
          user_id: string
        }
        Insert: {
          blocked_until: string
          created_at?: string
          id?: string
          poi_id: string
          reason?: string
          user_id: string
        }
        Update: {
          blocked_until?: string
          created_at?: string
          id?: string
          poi_id?: string
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poi_blocks_poi_id_fkey"
            columns: ["poi_id"]
            isOneToOne: false
            referencedRelation: "poi"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poi_blocks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      poi_categories: {
        Row: {
          created_at: string
          display_on_map: boolean
          keywords: Json
          label: string
          pipeline_linked: boolean
          requires_review: boolean
          slug: string
          tier: number | null
        }
        Insert: {
          created_at?: string
          display_on_map?: boolean
          keywords?: Json
          label: string
          pipeline_linked?: boolean
          requires_review?: boolean
          slug: string
          tier?: number | null
        }
        Update: {
          created_at?: string
          display_on_map?: boolean
          keywords?: Json
          label?: string
          pipeline_linked?: boolean
          requires_review?: boolean
          slug?: string
          tier?: number | null
        }
        Relationships: []
      }
      poi_drops: {
        Row: {
          badge_id: string
          dropped_at: string
          dropper_user_id: string | null
          expires_at: string | null
          id: string
          inventory_item_id: string | null
          is_available: boolean
          picked_up_at: string | null
          picked_up_by: string | null
          poi_id: string
          source: string
        }
        Insert: {
          badge_id: string
          dropped_at?: string
          dropper_user_id?: string | null
          expires_at?: string | null
          id?: string
          inventory_item_id?: string | null
          is_available?: boolean
          picked_up_at?: string | null
          picked_up_by?: string | null
          poi_id: string
          source?: string
        }
        Update: {
          badge_id?: string
          dropped_at?: string
          dropper_user_id?: string | null
          expires_at?: string | null
          id?: string
          inventory_item_id?: string | null
          is_available?: boolean
          picked_up_at?: string | null
          picked_up_by?: string | null
          poi_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "poi_drops_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poi_drops_dropper_user_id_fkey"
            columns: ["dropper_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poi_drops_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poi_drops_picked_up_by_fkey"
            columns: ["picked_up_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poi_drops_poi_id_fkey"
            columns: ["poi_id"]
            isOneToOne: false
            referencedRelation: "poi"
            referencedColumns: ["id"]
          },
        ]
      }
      poi_search_cache: {
        Row: {
          category: string
          grid_key: string
          had_results: boolean
          searched_at: string
        }
        Insert: {
          category: string
          grid_key: string
          had_results?: boolean
          searched_at?: string
        }
        Update: {
          category?: string
          grid_key?: string
          had_results?: boolean
          searched_at?: string
        }
        Relationships: []
      }
      poi_views: {
        Row: {
          id: string
          poi_id: string
          user_id: string
          viewed_at: string
          viewed_on: string
        }
        Insert: {
          id?: string
          poi_id: string
          user_id: string
          viewed_at?: string
          viewed_on: string
        }
        Update: {
          id?: string
          poi_id?: string
          user_id?: string
          viewed_at?: string
          viewed_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "poi_views_poi_id_fkey"
            columns: ["poi_id"]
            isOneToOne: false
            referencedRelation: "poi"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poi_views_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      point_transactions: {
        Row: {
          admin_reason_label: string | null
          admin_reason_note: string | null
          amount: number
          created_at: string
          id: string
          reason: string
          source_badge_id: string | null
          source_inventory_item_id: string | null
          source_item_book_id: string | null
          source_mission_id: string | null
          user_id: string
        }
        Insert: {
          admin_reason_label?: string | null
          admin_reason_note?: string | null
          amount: number
          created_at?: string
          id?: string
          reason: string
          source_badge_id?: string | null
          source_inventory_item_id?: string | null
          source_item_book_id?: string | null
          source_mission_id?: string | null
          user_id: string
        }
        Update: {
          admin_reason_label?: string | null
          admin_reason_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          source_badge_id?: string | null
          source_inventory_item_id?: string | null
          source_item_book_id?: string | null
          source_mission_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_transactions_source_badge_id_fkey"
            columns: ["source_badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_transactions_source_inventory_item_id_fkey"
            columns: ["source_inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_transactions_source_item_book_id_fkey"
            columns: ["source_item_book_id"]
            isOneToOne: false
            referencedRelation: "item_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_transactions_source_mission_id_fkey"
            columns: ["source_mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      point_treasury: {
        Row: {
          id: number
          total_minted: number
          total_reclaimed: number
          updated_at: string
        }
        Insert: {
          id?: number
          total_minted?: number
          total_reclaimed?: number
          updated_at?: string
        }
        Update: {
          id?: number
          total_minted?: number
          total_reclaimed?: number
          updated_at?: string
        }
        Relationships: []
      }
      point_wallets: {
        Row: {
          balance: number
          updated_at: string
          user_id: string
        }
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
        Relationships: [
          {
            foreignKeyName: "point_wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      post_release_cleanup_backup_20261130: {
        Row: {
          backed_up_at: string
          payload: Json
          row_key: string
          source: string
        }
        Insert: {
          backed_up_at?: string
          payload: Json
          row_key: string
          source: string
        }
        Update: {
          backed_up_at?: string
          payload?: Json
          row_key?: string
          source?: string
        }
        Relationships: []
      }
      ranking_modes: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          metric_badge_type: string | null
          metric_field_key: string | null
          metric_type: string
          starts_at: string
          target_mission_id: string | null
          target_type: string
          target_user_ids: string[]
          title: string
          visible_rank_count: number | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          metric_badge_type?: string | null
          metric_field_key?: string | null
          metric_type: string
          starts_at: string
          target_mission_id?: string | null
          target_type: string
          target_user_ids?: string[]
          title: string
          visible_rank_count?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          metric_badge_type?: string | null
          metric_field_key?: string | null
          metric_type?: string
          starts_at?: string
          target_mission_id?: string | null
          target_type?: string
          target_user_ids?: string[]
          title?: string
          visible_rank_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ranking_modes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranking_modes_target_mission_id_fkey"
            columns: ["target_mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_merge_backup_20261114_cards: {
        Row: {
          id: string | null
          recipe_id: string | null
        }
        Insert: {
          id?: string | null
          recipe_id?: string | null
        }
        Update: {
          id?: string | null
          recipe_id?: string | null
        }
        Relationships: []
      }
      recipe_merge_backup_20261114_pending: {
        Row: {
          id: string | null
          recipe_id: string | null
        }
        Insert: {
          id?: string | null
          recipe_id?: string | null
        }
        Update: {
          id?: string | null
          recipe_id?: string | null
        }
        Relationships: []
      }
      recipe_merge_backup_20261114_recipes: {
        Row: {
          allow_no_reward: boolean
          created_at: string
          description: string | null
          first_success_badge_id: string | null
          grade_mode: string
          id: string
          name: string | null
          reward_badge_ids: string[]
          reward_locked: boolean
          reward_points: number
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          allow_no_reward: boolean
          created_at: string
          description?: string | null
          first_success_badge_id?: string | null
          grade_mode: string
          id: string
          name?: string | null
          reward_badge_ids: string[]
          reward_locked: boolean
          reward_points: number
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          allow_no_reward?: boolean
          created_at?: string
          description?: string | null
          first_success_badge_id?: string | null
          grade_mode?: string
          id?: string
          name?: string | null
          reward_badge_ids?: string[]
          reward_locked?: boolean
          reward_points?: number
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      recipe_merge_backup_20261114_slots: {
        Row: {
          allowed_badge_ids: string[]
          badge_type: string
          id: string
          recipe_id: string
          slot_order: number
        }
        Insert: {
          allowed_badge_ids: string[]
          badge_type: string
          id: string
          recipe_id: string
          slot_order: number
        }
        Update: {
          allowed_badge_ids?: string[]
          badge_type?: string
          id?: string
          recipe_id?: string
          slot_order?: number
        }
        Relationships: []
      }
      recipe_merge_backup_20261114_success_logs: {
        Row: {
          id: string | null
          is_recipe_first: boolean | null
          recipe_id: string | null
        }
        Insert: {
          id?: string | null
          is_recipe_first?: boolean | null
          recipe_id?: string | null
        }
        Update: {
          id?: string | null
          is_recipe_first?: boolean | null
          recipe_id?: string | null
        }
        Relationships: []
      }
      retained_records: {
        Row: {
          created_at: string
          detail: Json
          id: string
          kind: string
          occurred_at: string
          retained_until: string
          source_id: string
          subject_user_id: string
        }
        Insert: {
          created_at?: string
          detail?: Json
          id?: string
          kind: string
          occurred_at: string
          retained_until: string
          source_id: string
          subject_user_id: string
        }
        Update: {
          created_at?: string
          detail?: Json
          id?: string
          kind?: string
          occurred_at?: string
          retained_until?: string
          source_id?: string
          subject_user_id?: string
        }
        Relationships: []
      }
      retire_backup_20261022: {
        Row: {
          backed_up_at: string
          kind: string
          row_id: string
          snapshot: Json
        }
        Insert: {
          backed_up_at?: string
          kind: string
          row_id: string
          snapshot: Json
        }
        Update: {
          backed_up_at?: string
          kind?: string
          row_id?: string
          snapshot?: Json
        }
        Relationships: []
      }
      sample_seed_232_backup_20261031: {
        Row: {
          backed_up_at: string
          row_id: string
          snapshot: Json | null
          tbl: string
        }
        Insert: {
          backed_up_at?: string
          row_id: string
          snapshot?: Json | null
          tbl: string
        }
        Update: {
          backed_up_at?: string
          row_id?: string
          snapshot?: Json | null
          tbl?: string
        }
        Relationships: []
      }
      sample_seed_232_slot_fix_backup_20261109: {
        Row: {
          backed_up_at: string
          row_id: string
          snapshot: Json
        }
        Insert: {
          backed_up_at?: string
          row_id: string
          snapshot: Json
        }
        Update: {
          backed_up_at?: string
          row_id?: string
          snapshot?: Json
        }
        Relationships: []
      }
      service_jam_rules: {
        Row: {
          amount: number
          kind: string
          updated_at: string
        }
        Insert: {
          amount: number
          kind: string
          updated_at?: string
        }
        Update: {
          amount?: number
          kind?: string
          updated_at?: string
        }
        Relationships: []
      }
      strava_activities: {
        Row: {
          created_at: string
          distance_km: number | null
          filter_reason: string | null
          id: string
          jam_activity_type: string | null
          normalized: Json
          processed_at: string
          processed_via: string
          source_meta: Json | null
          start_date: string
          strava_id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          distance_km?: number | null
          filter_reason?: string | null
          id?: string
          jam_activity_type?: string | null
          normalized?: Json
          processed_at?: string
          processed_via?: string
          source_meta?: Json | null
          start_date: string
          strava_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          distance_km?: number | null
          filter_reason?: string | null
          id?: string
          jam_activity_type?: string | null
          normalized?: Json
          processed_at?: string
          processed_via?: string
          source_meta?: Json | null
          start_date?: string
          strava_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "strava_activities_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      strava_connections: {
        Row: {
          access_token: string
          backfill_completed: boolean
          created_at: string
          disconnect_reason: string | null
          disconnected_at: string | null
          first_sync_pending: boolean
          id: string
          last_synced_at: string | null
          refresh_token: string
          strava_athlete_id: number
          token_expires_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token: string
          backfill_completed?: boolean
          created_at?: string
          disconnect_reason?: string | null
          disconnected_at?: string | null
          first_sync_pending?: boolean
          id?: string
          last_synced_at?: string | null
          refresh_token: string
          strava_athlete_id: number
          token_expires_at: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          backfill_completed?: boolean
          created_at?: string
          disconnect_reason?: string | null
          disconnected_at?: string | null
          first_sync_pending?: boolean
          id?: string
          last_synced_at?: string | null
          refresh_token?: string
          strava_athlete_id?: number
          token_expires_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "strava_connections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      strava_sync_failures: {
        Row: {
          error_message: string | null
          failure_type: string
          id: string
          occurred_at: string
          user_id: string
        }
        Insert: {
          error_message?: string | null
          failure_type: string
          id?: string
          occurred_at?: string
          user_id: string
        }
        Update: {
          error_message?: string | null
          failure_type?: string
          id?: string
          occurred_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "strava_sync_failures_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_pending_items: {
        Row: {
          badge_id: string
          created_at: string
          id: string
          inventory_item_id: string | null
          lock_reason: string | null
          locked: boolean
          rarity: Database["public"]["Enums"]["badge_rarity"]
          resolved_at: string | null
          rolled_rarity: Database["public"]["Enums"]["badge_rarity"] | null
          source_activity_id: string | null
          status: string
          unlock_required: number | null
          user_id: string
        }
        Insert: {
          badge_id: string
          created_at?: string
          id?: string
          inventory_item_id?: string | null
          lock_reason?: string | null
          locked?: boolean
          rarity: Database["public"]["Enums"]["badge_rarity"]
          resolved_at?: string | null
          rolled_rarity?: Database["public"]["Enums"]["badge_rarity"] | null
          source_activity_id?: string | null
          status?: string
          unlock_required?: number | null
          user_id: string
        }
        Update: {
          badge_id?: string
          created_at?: string
          id?: string
          inventory_item_id?: string | null
          lock_reason?: string | null
          locked?: boolean
          rarity?: Database["public"]["Enums"]["badge_rarity"]
          resolved_at?: string | null
          rolled_rarity?: Database["public"]["Enums"]["badge_rarity"] | null
          source_activity_id?: string | null
          status?: string
          unlock_required?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sync_pending_items_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sync_pending_items_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sync_pending_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      theme_presets: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          main_color: string
          name: string
          sub_color: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          main_color: string
          name: string
          sub_color: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          main_color?: string
          name?: string
          sub_color?: string
        }
        Relationships: []
      }
      today_card_events: {
        Row: {
          card_id: string | null
          card_shape: string | null
          content_type_id: string | null
          event: string
          followup_action: string | null
          id: number
          occurred_at: string
          pattern_no: string | null
        }
        Insert: {
          card_id?: string | null
          card_shape?: string | null
          content_type_id?: string | null
          event: string
          followup_action?: string | null
          id?: number
          occurred_at?: string
          pattern_no?: string | null
        }
        Update: {
          card_id?: string | null
          card_shape?: string | null
          content_type_id?: string | null
          event?: string
          followup_action?: string | null
          id?: number
          occurred_at?: string
          pattern_no?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "today_card_events_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "today_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      today_card_events_backup_20261102b: {
        Row: {
          card_id: string | null
          card_shape: string | null
          content_type_id: string | null
          event: string | null
          followup_action: string | null
          id: number | null
          occurred_at: string | null
          pattern_no: string | null
        }
        Insert: {
          card_id?: string | null
          card_shape?: string | null
          content_type_id?: string | null
          event?: string | null
          followup_action?: string | null
          id?: number | null
          occurred_at?: string | null
          pattern_no?: string | null
        }
        Update: {
          card_id?: string | null
          card_shape?: string | null
          content_type_id?: string | null
          event?: string | null
          followup_action?: string | null
          id?: number | null
          occurred_at?: string | null
          pattern_no?: string | null
        }
        Relationships: []
      }
      today_cards: {
        Row: {
          badge_ids: string[]
          bg_color_key: string | null
          body_markdown: string | null
          box_color_key: string | null
          box_kind: string | null
          box_shape: string | null
          chip_color_key: string | null
          chips: Json | null
          collection_burst: Json | null
          content_type_id: string | null
          cover_colors: Json | null
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          ends_at: string
          exposure_tags: string[]
          feed_seed: number | null
          feed_type: string | null
          id: string
          image_source: string | null
          is_active: boolean
          item_book_id: string | null
          layout_type: string
          list_items: Json | null
          list_more_href: string | null
          mission_id: string | null
          pattern_no: string | null
          ranking_mode_id: string | null
          recipe_id: string | null
          region_label: string | null
          shape: string | null
          show_description: boolean | null
          sort_order: number
          stamp_enabled: boolean | null
          stamp_slot: string | null
          starts_at: string
          subtitle: string | null
          target_href: string | null
          template_type: string
          title: string
          title_chip_words: string[] | null
          title_in_image: boolean | null
        }
        Insert: {
          badge_ids?: string[]
          bg_color_key?: string | null
          body_markdown?: string | null
          box_color_key?: string | null
          box_kind?: string | null
          box_shape?: string | null
          chip_color_key?: string | null
          chips?: Json | null
          collection_burst?: Json | null
          content_type_id?: string | null
          cover_colors?: Json | null
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at: string
          exposure_tags?: string[]
          feed_seed?: number | null
          feed_type?: string | null
          id?: string
          image_source?: string | null
          is_active?: boolean
          item_book_id?: string | null
          layout_type?: string
          list_items?: Json | null
          list_more_href?: string | null
          mission_id?: string | null
          pattern_no?: string | null
          ranking_mode_id?: string | null
          recipe_id?: string | null
          region_label?: string | null
          shape?: string | null
          show_description?: boolean | null
          sort_order?: number
          stamp_enabled?: boolean | null
          stamp_slot?: string | null
          starts_at: string
          subtitle?: string | null
          target_href?: string | null
          template_type: string
          title: string
          title_chip_words?: string[] | null
          title_in_image?: boolean | null
        }
        Update: {
          badge_ids?: string[]
          bg_color_key?: string | null
          body_markdown?: string | null
          box_color_key?: string | null
          box_kind?: string | null
          box_shape?: string | null
          chip_color_key?: string | null
          chips?: Json | null
          collection_burst?: Json | null
          content_type_id?: string | null
          cover_colors?: Json | null
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string
          exposure_tags?: string[]
          feed_seed?: number | null
          feed_type?: string | null
          id?: string
          image_source?: string | null
          is_active?: boolean
          item_book_id?: string | null
          layout_type?: string
          list_items?: Json | null
          list_more_href?: string | null
          mission_id?: string | null
          pattern_no?: string | null
          ranking_mode_id?: string | null
          recipe_id?: string | null
          region_label?: string | null
          shape?: string | null
          show_description?: boolean | null
          sort_order?: number
          stamp_enabled?: boolean | null
          stamp_slot?: string | null
          starts_at?: string
          subtitle?: string | null
          target_href?: string | null
          template_type?: string
          title?: string
          title_chip_words?: string[] | null
          title_in_image?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "today_cards_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "today_cards_item_book_id_fkey"
            columns: ["item_book_id"]
            isOneToOne: false
            referencedRelation: "item_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "today_cards_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "today_cards_ranking_mode_id_fkey"
            columns: ["ranking_mode_id"]
            isOneToOne: false
            referencedRelation: "ranking_modes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "today_cards_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "combination_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      today_cards_backup_20261102: {
        Row: {
          badge_ids: string[] | null
          body_markdown: string | null
          content_type_id: string | null
          cover_image_url: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          ends_at: string | null
          exposure_tags: string[] | null
          id: string | null
          image_source: string | null
          is_active: boolean | null
          item_book_id: string | null
          layout_type: string | null
          mission_id: string | null
          pattern_no: string | null
          ranking_mode_id: string | null
          recipe_id: string | null
          region_label: string | null
          shape: string | null
          sort_order: number | null
          starts_at: string | null
          subtitle: string | null
          target_href: string | null
          template_type: string | null
          title: string | null
          title_in_image: boolean | null
        }
        Insert: {
          badge_ids?: string[] | null
          body_markdown?: string | null
          content_type_id?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          exposure_tags?: string[] | null
          id?: string | null
          image_source?: string | null
          is_active?: boolean | null
          item_book_id?: string | null
          layout_type?: string | null
          mission_id?: string | null
          pattern_no?: string | null
          ranking_mode_id?: string | null
          recipe_id?: string | null
          region_label?: string | null
          shape?: string | null
          sort_order?: number | null
          starts_at?: string | null
          subtitle?: string | null
          target_href?: string | null
          template_type?: string | null
          title?: string | null
          title_in_image?: boolean | null
        }
        Update: {
          badge_ids?: string[] | null
          body_markdown?: string | null
          content_type_id?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          exposure_tags?: string[] | null
          id?: string | null
          image_source?: string | null
          is_active?: boolean | null
          item_book_id?: string | null
          layout_type?: string | null
          mission_id?: string | null
          pattern_no?: string | null
          ranking_mode_id?: string | null
          recipe_id?: string | null
          region_label?: string | null
          shape?: string | null
          sort_order?: number | null
          starts_at?: string | null
          subtitle?: string | null
          target_href?: string | null
          template_type?: string | null
          title?: string | null
          title_in_image?: boolean | null
        }
        Relationships: []
      }
      today_cards_backup_20261102b: {
        Row: {
          badge_ids: string[] | null
          body_markdown: string | null
          content_type_id: string | null
          cover_image_url: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          ends_at: string | null
          exposure_tags: string[] | null
          id: string | null
          image_source: string | null
          is_active: boolean | null
          item_book_id: string | null
          layout_type: string | null
          mission_id: string | null
          pattern_no: string | null
          ranking_mode_id: string | null
          recipe_id: string | null
          region_label: string | null
          shape: string | null
          sort_order: number | null
          starts_at: string | null
          subtitle: string | null
          target_href: string | null
          template_type: string | null
          title: string | null
          title_in_image: boolean | null
        }
        Insert: {
          badge_ids?: string[] | null
          body_markdown?: string | null
          content_type_id?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          exposure_tags?: string[] | null
          id?: string | null
          image_source?: string | null
          is_active?: boolean | null
          item_book_id?: string | null
          layout_type?: string | null
          mission_id?: string | null
          pattern_no?: string | null
          ranking_mode_id?: string | null
          recipe_id?: string | null
          region_label?: string | null
          shape?: string | null
          sort_order?: number | null
          starts_at?: string | null
          subtitle?: string | null
          target_href?: string | null
          template_type?: string | null
          title?: string | null
          title_in_image?: boolean | null
        }
        Update: {
          badge_ids?: string[] | null
          body_markdown?: string | null
          content_type_id?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          exposure_tags?: string[] | null
          id?: string | null
          image_source?: string | null
          is_active?: boolean | null
          item_book_id?: string | null
          layout_type?: string | null
          mission_id?: string | null
          pattern_no?: string | null
          ranking_mode_id?: string | null
          recipe_id?: string | null
          region_label?: string | null
          shape?: string | null
          sort_order?: number | null
          starts_at?: string | null
          subtitle?: string | null
          target_href?: string | null
          template_type?: string | null
          title?: string | null
          title_in_image?: boolean | null
        }
        Relationships: []
      }
      today_cards_backup_20261126: {
        Row: {
          badge_ids: string[] | null
          bg_color_key: string | null
          body_markdown: string | null
          box_color_key: string | null
          box_kind: string | null
          box_shape: string | null
          chip_color_key: string | null
          chips: Json | null
          collection_burst: Json | null
          content_type_id: string | null
          cover_colors: Json | null
          cover_image_url: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          ends_at: string | null
          exposure_tags: string[] | null
          feed_seed: number | null
          feed_type: string | null
          id: string | null
          image_source: string | null
          is_active: boolean | null
          item_book_id: string | null
          layout_type: string | null
          list_items: Json | null
          list_more_href: string | null
          mission_id: string | null
          pattern_no: string | null
          ranking_mode_id: string | null
          recipe_id: string | null
          region_label: string | null
          shape: string | null
          show_description: boolean | null
          sort_order: number | null
          stamp_enabled: boolean | null
          stamp_slot: string | null
          starts_at: string | null
          subtitle: string | null
          target_href: string | null
          template_type: string | null
          title: string | null
          title_chip_words: string[] | null
          title_in_image: boolean | null
        }
        Insert: {
          badge_ids?: string[] | null
          bg_color_key?: string | null
          body_markdown?: string | null
          box_color_key?: string | null
          box_kind?: string | null
          box_shape?: string | null
          chip_color_key?: string | null
          chips?: Json | null
          collection_burst?: Json | null
          content_type_id?: string | null
          cover_colors?: Json | null
          cover_image_url?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          exposure_tags?: string[] | null
          feed_seed?: number | null
          feed_type?: string | null
          id?: string | null
          image_source?: string | null
          is_active?: boolean | null
          item_book_id?: string | null
          layout_type?: string | null
          list_items?: Json | null
          list_more_href?: string | null
          mission_id?: string | null
          pattern_no?: string | null
          ranking_mode_id?: string | null
          recipe_id?: string | null
          region_label?: string | null
          shape?: string | null
          show_description?: boolean | null
          sort_order?: number | null
          stamp_enabled?: boolean | null
          stamp_slot?: string | null
          starts_at?: string | null
          subtitle?: string | null
          target_href?: string | null
          template_type?: string | null
          title?: string | null
          title_chip_words?: string[] | null
          title_in_image?: boolean | null
        }
        Update: {
          badge_ids?: string[] | null
          bg_color_key?: string | null
          body_markdown?: string | null
          box_color_key?: string | null
          box_kind?: string | null
          box_shape?: string | null
          chip_color_key?: string | null
          chips?: Json | null
          collection_burst?: Json | null
          content_type_id?: string | null
          cover_colors?: Json | null
          cover_image_url?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          exposure_tags?: string[] | null
          feed_seed?: number | null
          feed_type?: string | null
          id?: string | null
          image_source?: string | null
          is_active?: boolean | null
          item_book_id?: string | null
          layout_type?: string | null
          list_items?: Json | null
          list_more_href?: string | null
          mission_id?: string | null
          pattern_no?: string | null
          ranking_mode_id?: string | null
          recipe_id?: string | null
          region_label?: string | null
          shape?: string | null
          show_description?: boolean | null
          sort_order?: number | null
          stamp_enabled?: boolean | null
          stamp_slot?: string | null
          starts_at?: string | null
          subtitle?: string | null
          target_href?: string | null
          template_type?: string | null
          title?: string | null
          title_chip_words?: string[] | null
          title_in_image?: boolean | null
        }
        Relationships: []
      }
      today_cards_feed_backup_20261122: {
        Row: {
          bg_color_key: string | null
          box_color_key: string | null
          chip_color_key: string | null
          feed_seed: number | null
          feed_type: string | null
          id: string | null
        }
        Insert: {
          bg_color_key?: string | null
          box_color_key?: string | null
          chip_color_key?: string | null
          feed_seed?: number | null
          feed_type?: string | null
          id?: string | null
        }
        Update: {
          bg_color_key?: string | null
          box_color_key?: string | null
          chip_color_key?: string | null
          feed_seed?: number | null
          feed_type?: string | null
          id?: string | null
        }
        Relationships: []
      }
      trades: {
        Row: {
          created_at: string
          id: string
          offer_item_id: string
          receiver_id: string
          request_item_id: string
          sender_id: string
          status: Database["public"]["Enums"]["trade_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          offer_item_id: string
          receiver_id: string
          request_item_id: string
          sender_id: string
          status?: Database["public"]["Enums"]["trade_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          offer_item_id?: string
          receiver_id?: string
          request_item_id?: string
          sender_id?: string
          status?: Database["public"]["Enums"]["trade_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trades_offer_item_id_fkey"
            columns: ["offer_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trades_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trades_request_item_id_fkey"
            columns: ["request_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trades_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      tribe_adjacency: {
        Row: {
          adjacent_tribe_id: string
          tribe_id: string
        }
        Insert: {
          adjacent_tribe_id: string
          tribe_id: string
        }
        Update: {
          adjacent_tribe_id?: string
          tribe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tribe_adjacency_adjacent_tribe_id_fkey"
            columns: ["adjacent_tribe_id"]
            isOneToOne: false
            referencedRelation: "tribes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tribe_adjacency_tribe_id_fkey"
            columns: ["tribe_id"]
            isOneToOne: false
            referencedRelation: "tribes"
            referencedColumns: ["id"]
          },
        ]
      }
      tribe_retire_backup_20261031: {
        Row: {
          backed_up_at: string
          row_id: string
          snapshot: Json
        }
        Insert: {
          backed_up_at?: string
          row_id: string
          snapshot: Json
        }
        Update: {
          backed_up_at?: string
          row_id?: string
          snapshot?: Json
        }
        Relationships: []
      }
      tribes: {
        Row: {
          background_animation: Json | null
          background_color: string | null
          background_image_url: string | null
          background_shader_id: string | null
          background_video_url: string | null
          created_at: string
          description: string | null
          drop_condition_json: Json | null
          drop_weight: number
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          name_en: string | null
          sort_order: number
          tagline: string | null
        }
        Insert: {
          background_animation?: Json | null
          background_color?: string | null
          background_image_url?: string | null
          background_shader_id?: string | null
          background_video_url?: string | null
          created_at?: string
          description?: string | null
          drop_condition_json?: Json | null
          drop_weight?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          name_en?: string | null
          sort_order?: number
          tagline?: string | null
        }
        Update: {
          background_animation?: Json | null
          background_color?: string | null
          background_image_url?: string | null
          background_shader_id?: string | null
          background_video_url?: string | null
          created_at?: string
          description?: string | null
          drop_condition_json?: Json | null
          drop_weight?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          name_en?: string | null
          sort_order?: number
          tagline?: string | null
        }
        Relationships: []
      }
      user_activity_badges: {
        Row: {
          badge_id: string
          condition_snapshot: Json | null
          earn_count: number
          earn_history: Json
          earned_at: string
          id: string
          share_card_url: string | null
          triggered_by: string | null
          triggered_by_activity_date: string | null
          triggered_by_activity_name: string | null
          triggered_by_distance_km: number | null
          triggered_by_poi_id: string | null
          triggered_by_strava_id: number | null
          user_id: string
        }
        Insert: {
          badge_id: string
          condition_snapshot?: Json | null
          earn_count?: number
          earn_history?: Json
          earned_at?: string
          id?: string
          share_card_url?: string | null
          triggered_by?: string | null
          triggered_by_activity_date?: string | null
          triggered_by_activity_name?: string | null
          triggered_by_distance_km?: number | null
          triggered_by_poi_id?: string | null
          triggered_by_strava_id?: number | null
          user_id: string
        }
        Update: {
          badge_id?: string
          condition_snapshot?: Json | null
          earn_count?: number
          earn_history?: Json
          earned_at?: string
          id?: string
          share_card_url?: string | null
          triggered_by?: string | null
          triggered_by_activity_date?: string | null
          triggered_by_activity_name?: string | null
          triggered_by_distance_km?: number | null
          triggered_by_poi_id?: string | null
          triggered_by_strava_id?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_activity_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_activity_badges_triggered_by_poi_id_fkey"
            columns: ["triggered_by_poi_id"]
            isOneToOne: false
            referencedRelation: "poi"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_activity_badges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_activity_badges_backup_20261116: {
        Row: {
          badge_id: string | null
          condition_snapshot: Json | null
          earn_count: number | null
          earn_history: Json | null
          earned_at: string | null
          id: string | null
          share_card_url: string | null
          triggered_by: string | null
          triggered_by_activity_date: string | null
          triggered_by_activity_name: string | null
          triggered_by_distance_km: number | null
          triggered_by_poi_id: string | null
          triggered_by_strava_id: number | null
          user_id: string | null
        }
        Insert: {
          badge_id?: string | null
          condition_snapshot?: Json | null
          earn_count?: number | null
          earn_history?: Json | null
          earned_at?: string | null
          id?: string | null
          share_card_url?: string | null
          triggered_by?: string | null
          triggered_by_activity_date?: string | null
          triggered_by_activity_name?: string | null
          triggered_by_distance_km?: number | null
          triggered_by_poi_id?: string | null
          triggered_by_strava_id?: number | null
          user_id?: string | null
        }
        Update: {
          badge_id?: string | null
          condition_snapshot?: Json | null
          earn_count?: number | null
          earn_history?: Json | null
          earned_at?: string | null
          id?: string | null
          share_card_url?: string | null
          triggered_by?: string | null
          triggered_by_activity_date?: string | null
          triggered_by_activity_name?: string | null
          triggered_by_distance_km?: number | null
          triggered_by_poi_id?: string | null
          triggered_by_strava_id?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_activity_feed: {
        Row: {
          created_at: string
          event_at: string
          event_type: Database["public"]["Enums"]["feed_event_type"]
          id: string
          metadata: Json
          strava_activity_id: number | null
          user_id: string
        }
        Insert: {
          created_at?: string
          event_at?: string
          event_type: Database["public"]["Enums"]["feed_event_type"]
          id?: string
          metadata?: Json
          strava_activity_id?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          event_at?: string
          event_type?: Database["public"]["Enums"]["feed_event_type"]
          id?: string
          metadata?: Json
          strava_activity_id?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_activity_feed_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_capsules: {
        Row: {
          alert_stage: number
          chapter_no: number | null
          created_at: string
          filled: number
          required: number
          updated_at: string
          user_id: string
        }
        Insert: {
          alert_stage?: number
          chapter_no?: number | null
          created_at?: string
          filled?: number
          required: number
          updated_at?: string
          user_id: string
        }
        Update: {
          alert_stage?: number
          chapter_no?: number | null
          created_at?: string
          filled?: number
          required?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_capsules_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_chapters: {
        Row: {
          capsule_full_count: number
          chapter_jam: number
          chapter_no: number | null
          total_score: number
          updated_at: string
          user_id: string
        }
        Insert: {
          capsule_full_count?: number
          chapter_jam?: number
          chapter_no?: number | null
          total_score?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          capsule_full_count?: number
          chapter_jam?: number
          chapter_no?: number | null
          total_score?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_chapters_chapter_no_fkey"
            columns: ["chapter_no"]
            isOneToOne: false
            referencedRelation: "chapter_definitions"
            referencedColumns: ["chapter_no"]
          },
          {
            foreignKeyName: "user_chapters_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_checkin_badge_earns: {
        Row: {
          badge_id: string
          earned_at: string
          id: string
          poi_id: string
          triggered_by_activity_date: string | null
          triggered_by_activity_name: string | null
          triggered_by_distance_km: number | null
          triggered_by_strava_id: number | null
          user_id: string
        }
        Insert: {
          badge_id: string
          earned_at?: string
          id?: string
          poi_id: string
          triggered_by_activity_date?: string | null
          triggered_by_activity_name?: string | null
          triggered_by_distance_km?: number | null
          triggered_by_strava_id?: number | null
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: string
          poi_id?: string
          triggered_by_activity_date?: string | null
          triggered_by_activity_name?: string | null
          triggered_by_distance_km?: number | null
          triggered_by_strava_id?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_checkin_badge_earns_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_checkin_badge_earns_poi_id_fkey"
            columns: ["poi_id"]
            isOneToOne: false
            referencedRelation: "poi"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_checkin_badge_earns_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_combine_fail_logs: {
        Row: {
          attempted_at: string
          fail_reason: string
          id: string
          ingredient_badge_ids: string[]
          points_awarded: number
          user_id: string
        }
        Insert: {
          attempted_at?: string
          fail_reason: string
          id?: string
          ingredient_badge_ids?: string[]
          points_awarded?: number
          user_id: string
        }
        Update: {
          attempted_at?: string
          fail_reason?: string
          id?: string
          ingredient_badge_ids?: string[]
          points_awarded?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_combine_fail_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_combine_success_logs: {
        Row: {
          attempted_at: string
          id: string
          ingredient_badge_ids: string[]
          is_recipe_first: boolean
          points_awarded: number
          recipe_id: string
          result_badge_ids: string[]
          user_id: string
        }
        Insert: {
          attempted_at?: string
          id?: string
          ingredient_badge_ids?: string[]
          is_recipe_first?: boolean
          points_awarded?: number
          recipe_id: string
          result_badge_ids?: string[]
          user_id: string
        }
        Update: {
          attempted_at?: string
          id?: string
          ingredient_badge_ids?: string[]
          is_recipe_first?: boolean
          points_awarded?: number
          recipe_id?: string
          result_badge_ids?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_combine_success_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_daily_sync_counts: {
        Row: {
          count: number
          sync_date: string
          updated_at: string
          user_id: string
        }
        Insert: {
          count?: number
          sync_date: string
          updated_at?: string
          user_id: string
        }
        Update: {
          count?: number
          sync_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_daily_sync_counts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_drop_state: {
        Row: {
          capsule_epic_miss: number
          common_streak: number
          updated_at: string
          user_id: string
        }
        Insert: {
          capsule_epic_miss?: number
          common_streak?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          capsule_epic_miss?: number
          common_streak?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_drop_state_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_follows: {
        Row: {
          created_at: string | null
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string | null
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string | null
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_item_book_completions: {
        Row: {
          completed_at: string
          item_book_id: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          item_book_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          item_book_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_item_book_completions_item_book_id_fkey"
            columns: ["item_book_id"]
            isOneToOne: false
            referencedRelation: "item_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_item_book_completions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_item_book_slots: {
        Row: {
          badge_id: string
          id: string
          inventory_item_id: string
          item_book_id: string
          slotted_at: string
          user_id: string
        }
        Insert: {
          badge_id: string
          id?: string
          inventory_item_id: string
          item_book_id: string
          slotted_at?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          id?: string
          inventory_item_id?: string
          item_book_id?: string
          slotted_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_item_book_slots_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_item_book_slots_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_item_book_slots_item_book_id_fkey"
            columns: ["item_book_id"]
            isOneToOne: false
            referencedRelation: "item_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_item_book_slots_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_item_book_tier_completions: {
        Row: {
          completed_at: string
          item_book_id: string
          tier: Database["public"]["Enums"]["badge_rarity"]
          user_id: string
        }
        Insert: {
          completed_at?: string
          item_book_id: string
          tier: Database["public"]["Enums"]["badge_rarity"]
          user_id: string
        }
        Update: {
          completed_at?: string
          item_book_id?: string
          tier?: Database["public"]["Enums"]["badge_rarity"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_item_book_tier_completions_item_book_id_fkey"
            columns: ["item_book_id"]
            isOneToOne: false
            referencedRelation: "item_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_item_book_tier_completions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_mission_completions: {
        Row: {
          completed_at: string
          id: string
          mission_id: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          id?: string
          mission_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          id?: string
          mission_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_mission_completions_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_mission_completions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_mission_participations: {
        Row: {
          id: string
          joined_at: string
          mission_id: string
          progress_value: number
          user_id: string
        }
        Insert: {
          id?: string
          joined_at?: string
          mission_id: string
          progress_value?: number
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          mission_id?: string
          progress_value?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_mission_participations_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_mission_participations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_onboarding_quests_backup_20261115: {
        Row: {
          completed_at: string | null
          created_at: string | null
          reward_granted_at: string | null
          skipped_at: string | null
          step_progress: Json | null
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          reward_granted_at?: string | null
          skipped_at?: string | null
          step_progress?: Json | null
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          reward_granted_at?: string | null
          skipped_at?: string | null
          step_progress?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_suspensions: {
        Row: {
          id: string
          lift_note: string | null
          lifted_at: string | null
          lifted_by: string | null
          reason: string
          suspended_at: string
          suspended_by: string
          user_id: string
        }
        Insert: {
          id?: string
          lift_note?: string | null
          lifted_at?: string | null
          lifted_by?: string | null
          reason: string
          suspended_at?: string
          suspended_by: string
          user_id: string
        }
        Update: {
          id?: string
          lift_note?: string | null
          lifted_at?: string | null
          lifted_by?: string | null
          reason?: string
          suspended_at?: string
          suspended_by?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_suspensions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_sync_events: {
        Row: {
          id: number
          synced_at: string
          user_id: string
        }
        Insert: {
          id?: never
          synced_at?: string
          user_id: string
        }
        Update: {
          id?: never
          synced_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_sync_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_tribe_changes: {
        Row: {
          cancelled_mission_count: number
          changed_by: string | null
          created_at: string
          from_tribe_id: string
          id: string
          memo: string | null
          reason_code: string
          to_tribe_id: string
          user_id: string
        }
        Insert: {
          cancelled_mission_count?: number
          changed_by?: string | null
          created_at?: string
          from_tribe_id: string
          id?: string
          memo?: string | null
          reason_code: string
          to_tribe_id: string
          user_id: string
        }
        Update: {
          cancelled_mission_count?: number
          changed_by?: string | null
          created_at?: string
          from_tribe_id?: string
          id?: string
          memo?: string | null
          reason_code?: string
          to_tribe_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_tribe_changes_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_tribe_changes_from_tribe_id_fkey"
            columns: ["from_tribe_id"]
            isOneToOne: false
            referencedRelation: "tribes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_tribe_changes_to_tribe_id_fkey"
            columns: ["to_tribe_id"]
            isOneToOne: false
            referencedRelation: "tribes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_tribe_changes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          email: string
          gps_daily_distance_date: string | null
          gps_daily_distance_km: number
          id: string
          initial_sync_done: boolean
          is_admin: boolean
          last_location_at: string | null
          last_location_lat: number | null
          last_location_lng: number | null
          notifications_seen_at: string | null
          onboarding_completed_at: string | null
          tribe_id: string | null
          updated_at: string
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email: string
          gps_daily_distance_date?: string | null
          gps_daily_distance_km?: number
          id: string
          initial_sync_done?: boolean
          is_admin?: boolean
          last_location_at?: string | null
          last_location_lat?: number | null
          last_location_lng?: number | null
          notifications_seen_at?: string | null
          onboarding_completed_at?: string | null
          tribe_id?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string
          gps_daily_distance_date?: string | null
          gps_daily_distance_km?: number
          id?: string
          initial_sync_done?: boolean
          is_admin?: boolean
          last_location_at?: string | null
          last_location_lat?: number | null
          last_location_lng?: number | null
          notifications_seen_at?: string | null
          onboarding_completed_at?: string | null
          tribe_id?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "users_tribe_id_fkey"
            columns: ["tribe_id"]
            isOneToOne: false
            referencedRelation: "tribes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      jam_forfeit_weekly: {
        Row: {
          forfeited_amount: number | null
          user_count: number | null
          week_start_kst: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      activate_theme_preset: {
        Args: { p_preset_id: string }
        Returns: undefined
      }
      admin_change_user_tribe: {
        Args: {
          p_admin_id: string
          p_memo?: string
          p_new_tribe_id: string
          p_reason_code: string
          p_user_id: string
        }
        Returns: Json
      }
      admin_deduct_points: {
        Args: {
          p_admin_reason_label?: string
          p_admin_reason_note?: string
          p_amount: number
          p_user_id: string
        }
        Returns: Json
      }
      admin_destroy_orphaned_item: {
        Args: { p_admin_id: string; p_item_id: string }
        Returns: Json
      }
      admin_reassign_orphaned_item: {
        Args: {
          p_admin_id: string
          p_item_id: string
          p_target_user_id: string
        }
        Returns: Json
      }
      award_points: {
        Args: {
          p_admin_reason_label?: string
          p_admin_reason_note?: string
          p_amount: number
          p_reason: string
          p_source_badge_id?: string
          p_source_inventory_item_id?: string
          p_source_item_book_id?: string
          p_source_mission_id?: string
          p_user_id: string
        }
        Returns: {
          admin_reason_label: string | null
          admin_reason_note: string | null
          amount: number
          created_at: string
          id: string
          reason: string
          source_badge_id: string | null
          source_inventory_item_id: string | null
          source_item_book_id: string | null
          source_mission_id: string | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "point_transactions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      capsule_auto_fill: { Args: { p_user_id: string }; Returns: Json }
      capsule_claim_pending: {
        Args: { p_items: Json; p_pending_id: string; p_user_id: string }
        Returns: Json
      }
      capsule_get_or_create: {
        Args: { p_user_id: string }
        Returns: {
          alert_stage: number
          chapter_no: number | null
          created_at: string
          filled: number
          required: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "user_capsules"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      capsule_hold_reward: { Args: { p_user_id: string }; Returns: Json }
      capsule_hold_rolled: {
        Args: { p_items: Json; p_user_id: string }
        Returns: Json
      }
      capsule_next_required: {
        Args: { p_user_id: string }
        Returns: {
          chapter_no: number
          required: number
        }[]
      }
      capsule_next_required_v2: {
        Args: { p_user_id: string }
        Returns: {
          chapter_no: number
          required: number
        }[]
      }
      capsule_open: {
        Args: { p_items: Json; p_user_id: string }
        Returns: Json
      }
      capsule_open_counted: {
        Args: { p_items: Json; p_user_id: string }
        Returns: Json
      }
      capsule_receive_blocked: { Args: { p_user_id: string }; Returns: Json }
      chapter_jam_apply: {
        Args: {
          p_amount: number
          p_event_key: string
          p_promote?: boolean
          p_user_id: string
        }
        Returns: Json
      }
      chapter_jam_backfill_chunk: {
        Args: { p_apply?: boolean; p_limit?: number }
        Returns: Json
      }
      chapter_reward_claim: {
        Args: { p_chapter_no: number; p_user_id: string }
        Returns: Json
      }
      chapter_reward_issue: {
        Args: { p_chapter_no: number; p_items: Json; p_user_id: string }
        Returns: Json
      }
      chapter_start: {
        Args: { p_user_id: string }
        Returns: {
          current_chapter: number
          reached_chapters: number[]
          score_added: number
        }[]
      }
      combine_claim_pending: { Args: { p_user_id: string }; Returns: Json }
      combine_grant_first_success: {
        Args: { p_badge_id: string; p_force_pending?: boolean; p_locked?: boolean; p_recipe_id: string | null; p_user_id: string }
        Returns: Json
      }
      combine_grant_results: {
        Args: { p_badge_ids: string[]; p_locked?: boolean; p_recipe_id: string | null; p_user_id: string }
        Returns: Json
      }
      create_notification: {
        Args: {
          p_actor_user_id?: string
          p_append_keys?: string[]
          p_bumps_badge?: boolean
          p_group_key?: string
          p_mode?: string
          p_payload?: Json
          p_sum_keys?: string[]
          p_type: Database["public"]["Enums"]["notification_type"]
          p_user_id: string
        }
        Returns: {
          actor_count: number
          actor_user_id: string | null
          bumps_badge: boolean
          created_at: string
          group_key: string | null
          id: string
          payload: Json
          type: Database["public"]["Enums"]["notification_type"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "notifications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_user_drop: {
        Args: {
          p_dropper_id: string
          p_inventory_item_id: string
          p_poi_id: string
        }
        Returns: Json
      }
      expire_stale_poi_drops: { Args: never; Returns: Json }
      grant_inventory_item: {
        Args: {
          p_badge_id: string
          p_expires_at?: string | null
          p_inventory_id: string
          p_obtained_by: string
        }
        Returns: Json
      }
      grant_inventory_item_locked: {
        Args: {
          p_badge_id: string
          p_expires_at?: string | null
          p_inventory_id: string
          p_lock_reason?: string | null
          p_locked?: boolean
          p_obtained_by: string
          p_unlock_required?: number | null
        }
        Returns: Json
      }
      increment_activity_badge_earn: {
        Args: {
          p_badge_id: string
          p_entries: Json
          p_history_limit?: number
          p_user_id: string
        }
        Returns: number
      }
      increment_daily_sync_count: {
        Args: { p_sync_date: string; p_user_id: string }
        Returns: number
      }
      inventory_slot_alert_step: { Args: { p_user_id: string }; Returns: Json }
      jam_apply: {
        Args: {
          p_admin_reason_label?: string
          p_admin_reason_note?: string
          p_admin_user_id?: string
          p_amount: number
          p_earned_on?: string
          p_reason: string
          p_source_activity_id?: string
          p_user_id: string
        }
        Returns: {
          admin_reason_label: string | null
          admin_reason_note: string | null
          admin_user_id: string | null
          amount: number
          created_at: string
          id: string
          reason: string
          source_activity_id: string | null
          source_event_key: string | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "jam_transactions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      jam_apply_service_activity: {
        Args: { p_event_key: string; p_kind: string; p_user_id: string }
        Returns: Json
      }
      jsonb_as_array: { Args: { p_value: Json }; Returns: Json }
      jsonb_merge_sum: {
        Args: {
          p_append_keys?: string[]
          p_new: Json
          p_old: Json
          p_sum_keys: string[]
        }
        Returns: Json
      }
      locked_item_open_points: {
        Args: { p_item_id: string; p_user_id: string }
        Returns: Json
      }
      mint_and_place_ambient_drop: {
        Args: { p_badge_id: string; p_poi_id: string }
        Returns: Json
      }
      mint_and_place_ambient_drop_locked: {
        Args: {
          p_badge_id: string
          p_lock_reason: string
          p_poi_id: string
          p_unlock_required: number
        }
        Returns: Json
      }
      mission_cancel_for_tribe_change: {
        Args: { p_user_id: string }
        Returns: {
          out_mission_id: string
          out_mission_title: string
        }[]
      }
      mission_claim_item_rewards: {
        Args: { p_mission_id: string; p_user_id: string }
        Returns: Json
      }
      mission_complete: {
        Args: { p_mission_id: string; p_user_id: string }
        Returns: Json
      }
      mission_grant_item_rewards: {
        Args: { p_badge_ids: string[]; p_mission_id: string; p_user_id: string }
        Returns: Json
      }
      pickup_drop: {
        Args: { p_drop_id: string; p_inventory_id: string; p_picker_id: string }
        Returns: Json
      }
      prepare_account_deletion: { Args: { p_user_id: string }; Returns: Json }
      purge_expired_retained_records: { Args: never; Returns: number }
      record_checkin_earn: {
        Args: {
          p_activity_date: string
          p_activity_name: string
          p_badge_id: string
          p_distance_km: number
          p_poi_id: string
          p_strava_id: number
          p_user_id: string
        }
        Returns: Json
      }
      record_combine_success_with_id: {
        Args: {
          p_ingredient_badge_ids: string[]
          p_points_awarded: number
          p_recipe_id: string
          p_result_badge_ids: string[]
          p_user_id: string
        }
        Returns: Json
      }
      release_inventory_slots: {
        Args: { p_count: number; p_inventory_id: string }
        Returns: Json
      }
      resolve_sync_pending_items: {
        Args: { p_chosen_ids: string[]; p_user_id: string }
        Returns: Json
      }
      scrub_user_location: { Args: { p_user_id: string }; Returns: Json }
      set_inventory_max_slots: {
        Args: { p_max_slots: number }
        Returns: number
      }
      slot_item_into_book: {
        Args: {
          p_inventory_item_id: string
          p_item_book_id: string
          p_user_id: string
        }
        Returns: Json
      }
      slot_item_into_book_tiered: {
        Args: {
          p_inventory_item_id: string
          p_item_book_id: string
          p_user_id: string
        }
        Returns: Json
      }
      swap_item_in_book: {
        Args: {
          p_item_book_id: string
          p_new_inventory_item_id: string
          p_slot_id: string
          p_user_id: string
        }
        Returns: Json
      }
      swap_item_in_book_tiered: {
        Args: {
          p_item_book_id: string
          p_new_inventory_item_id: string
          p_slot_id: string
          p_user_id: string
        }
        Returns: Json
      }
      today_cards_burst_valid: { Args: { c: Json }; Returns: boolean }
      today_cards_chips_valid: { Args: { c: Json }; Returns: boolean }
      today_cards_cover_colors_valid: { Args: { c: Json }; Returns: boolean }
      today_cards_list_items_valid: { Args: { c: Json }; Returns: boolean }
      today_cards_title_words_valid: { Args: { w: string[] }; Returns: boolean }
      unslot_item_from_book: {
        Args: { p_slot_id: string; p_user_id: string }
        Returns: Json
      }
    }
    Enums: {
      badge_rarity: "common" | "rare" | "epic" | "mystic"
      badge_type: "activity" | "item" | "checkin"
      feed_event_type:
        | "badge_earned"
        | "item_dropped"
        | "item_picked_up"
        | "mission_joined"
        | "mission_completed"
        | "mission_cancelled"
        | "chapter_up"
        | "collection_tier_completed"
      notification_type:
        | "badge_earned"
        | "rare_badge_earned"
        | "item_badge_earned"
        | "checkin_badge_earned"
        | "points_earned"
        | "first_badge"
        | "collection_slottable"
        | "collection_near_complete"
        | "collection_completable"
        | "drop_picked_up"
        | "drop_spot_active"
        | "mission_milestone"
        | "mission_deadline"
        | "mission_completed"
        | "mission_rank_up"
        | "mission_ended"
        | "followed"
        | "mutual_follow"
        | "following_rare_badge"
        | "following_collection_complete"
        | "following_mission_complete"
        | "following_nearby_drop"
        | "nearby_drops"
        | "strava_disconnected"
        | "sync_stalled"
        | "inventory_full"
        | "admin_points_changed"
        | "announcement"
        | "activity_recap"
        | "inventory_slots_low"
        | "mission_participation_cancelled"
        | "chapter_up"
        | "tribe_changed"
        | "suspension_started"
        | "suspension_lifted"
        | "reward_pending"
        | "capsule_nearly_full"
        | "capsule_jam_blocked"
      trade_status: "pending" | "accepted" | "rejected" | "expired"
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
      badge_rarity: ["common", "rare", "epic", "mystic"],
      badge_type: ["activity", "item", "checkin"],
      feed_event_type: [
        "badge_earned",
        "item_dropped",
        "item_picked_up",
        "mission_joined",
        "mission_completed",
        "mission_cancelled",
        "chapter_up",
        "collection_tier_completed",
      ],
      notification_type: [
        "badge_earned",
        "rare_badge_earned",
        "item_badge_earned",
        "checkin_badge_earned",
        "points_earned",
        "first_badge",
        "collection_slottable",
        "collection_near_complete",
        "collection_completable",
        "drop_picked_up",
        "drop_spot_active",
        "mission_milestone",
        "mission_deadline",
        "mission_completed",
        "mission_rank_up",
        "mission_ended",
        "followed",
        "mutual_follow",
        "following_rare_badge",
        "following_collection_complete",
        "following_mission_complete",
        "following_nearby_drop",
        "nearby_drops",
        "strava_disconnected",
        "sync_stalled",
        "inventory_full",
        "admin_points_changed",
        "announcement",
        "activity_recap",
        "inventory_slots_low",
        "mission_participation_cancelled",
        "chapter_up",
        "tribe_changed",
        "suspension_started",
        "suspension_lifted",
        "reward_pending",
        "capsule_nearly_full",
        "capsule_jam_blocked",
      ],
      trade_status: ["pending", "accepted", "rejected", "expired"],
    },
  },
} as const
