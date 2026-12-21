// Généré depuis le schéma Supabase (projet preau). Ne pas modifier à la main :
// régénérer après chaque migration.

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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      agenda_events: {
        Row: {
          created_by: string | null
          class_id: string | null
          ends_on: string | null
          id: string
          is_holiday: boolean
          school_id: string
          starts_on: string
          title: string
          tone: Database["public"]["Enums"]["tone"]
        }
        Insert: {
          created_by?: string | null
          class_id?: string | null
          ends_on?: string | null
          id?: string
          is_holiday?: boolean
          school_id: string
          starts_on: string
          title: string
          tone?: Database["public"]["Enums"]["tone"]
        }
        Update: {
          created_by?: string | null
          class_id?: string | null
          ends_on?: string | null
          id?: string
          is_holiday?: boolean
          school_id?: string
          starts_on?: string
          title?: string
          tone?: Database["public"]["Enums"]["tone"]
        }
        Relationships: [
          {
            foreignKeyName: "agenda_events_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_events_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_results: {
        Row: {
          assessment_id: string
          comment: string | null
          level: Database["public"]["Enums"]["eval_value"]
          score: number | null
          skill_levels: Database["public"]["Enums"]["eval_value"][]
          student_id: string
          updated_at: string
        }
        Insert: {
          assessment_id: string
          comment?: string | null
          level?: Database["public"]["Enums"]["eval_value"]
          score?: number | null
          skill_levels?: Database["public"]["Enums"]["eval_value"][]
          student_id: string
          updated_at?: string
        }
        Update: {
          assessment_id?: string
          comment?: string | null
          level?: Database["public"]["Enums"]["eval_value"]
          score?: number | null
          skill_levels?: Database["public"]["Enums"]["eval_value"][]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_results_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_results_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      assessments: {
        Row: {
          class_id: string
          held_on: string
          id: string
          published_at: string | null
          skills: string[]
          /** Évaluation individuelle (bilan de rendez-vous) : le seul élève concerné. */
          student_id: string | null
          subject_id: string
          teacher_id: string
          term: number
          title: string
        }
        Insert: {
          class_id: string
          held_on: string
          id?: string
          published_at?: string | null
          skills: string[]
          subject_id: string
          teacher_id: string
          term: number
          title: string
        }
        Update: {
          class_id?: string
          held_on?: string
          id?: string
          published_at?: string | null
          skills?: string[]
          subject_id?: string
          teacher_id?: string
          term?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          lesson_id: string
          recorded_at: string
          recorded_by: string | null
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
        }
        Insert: {
          lesson_id: string
          recorded_at?: string
          recorded_by?: string | null
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
        }
        Update: {
          lesson_id?: string
          recorded_at?: string
          recorded_by?: string | null
          status?: Database["public"]["Enums"]["attendance_status"]
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      canteen_adjustments: {
        Row: { amount_cents: number; created_at: string; created_by: string | null; id: string; reason: string; student_id: string }
        Insert: { amount_cents: number; created_at?: string; created_by?: string | null; id?: string; reason: string; student_id: string }
        Update: { amount_cents?: number; created_at?: string; created_by?: string | null; id?: string; reason?: string; student_id?: string }
        Relationships: []
      }
      canteen_accounts: {
        Row: {
          balance_cents: number
          meal_price_cents: number
          student_id: string
        }
        Insert: {
          balance_cents?: number
          meal_price_cents?: number
          student_id: string
        }
        Update: {
          balance_cents?: number
          meal_price_cents?: number
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "canteen_accounts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      class_groups: {
        Row: { class_id: string; family: string; id: string; name: string }
        Insert: { class_id: string; family?: string; id?: string; name: string }
        Update: { class_id?: string; family?: string; id?: string; name?: string }
        Relationships: [
          {
            foreignKeyName: "class_groups_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      student_class_groups: {
        Row: { class_id: string; family: string; group_id: string | null; student_id: string }
        Insert: { class_id: string; family?: string; group_id?: string | null; student_id: string }
        Update: { class_id?: string; family?: string; group_id?: string | null; student_id?: string }
        Relationships: [
          {
            foreignKeyName: "student_class_groups_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "class_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_class_groups_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_class_groups_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      class_members: {
        Row: {
          added_at: string
          class_id: string
          student_id: string
        }
        Insert: {
          added_at?: string
          class_id: string
          student_id: string
        }
        Update: {
          added_at?: string
          class_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_members_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_members_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      class_links: {
        Row: {
          class_id: string
          code: string | null
          created_by: string | null
          id: string
          kind: string
          label: string
          removed: boolean
          updated_at: string
          url: string | null
        }
        Insert: {
          class_id: string
          code?: string | null
          created_by?: string | null
          id?: string
          kind: string
          label: string
          removed?: boolean
          updated_at?: string
          url?: string | null
        }
        Update: {
          class_id?: string
          code?: string | null
          created_by?: string | null
          id?: string
          kind?: string
          label?: string
          removed?: boolean
          updated_at?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_links_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      quizzes: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          removed: boolean
          school_id: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          owner_id?: string
          removed?: boolean
          school_id?: string
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          removed?: boolean
          school_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      quiz_questions: {
        Row: {
          choices: string[]
          correct: number
          id: string
          position: number
          prompt: string
          quiz_id: string
          removed: boolean
          seconds: number
        }
        Insert: {
          choices?: string[]
          correct?: number
          id?: string
          position?: number
          prompt?: string
          quiz_id?: string
          removed?: boolean
          seconds?: number
        }
        Update: {
          choices?: string[]
          correct?: number
          id?: string
          position?: number
          prompt?: string
          quiz_id?: string
          removed?: boolean
          seconds?: number
        }
        Relationships: [
          { foreignKeyName: "quiz_questions_quiz_id_fkey"; columns: ["quiz_id"]; isOneToOne: false; referencedRelation: "quizzes"; referencedColumns: ["id"] },
        ]
      }
      quiz_sessions: {
        Row: {
          assessment_id: string | null
          class_id: string
          created_at: string
          current: number
          host_id: string
          id: string
          question_started_at: string | null
          quiz_id: string
          status: string
        }
        Insert: {
          assessment_id?: string | null
          class_id?: string
          created_at?: string
          current?: number
          host_id?: string
          id?: string
          question_started_at?: string | null
          quiz_id?: string
          status?: string
        }
        Update: {
          assessment_id?: string | null
          class_id?: string
          created_at?: string
          current?: number
          host_id?: string
          id?: string
          question_started_at?: string | null
          quiz_id?: string
          status?: string
        }
        Relationships: [
          { foreignKeyName: "quiz_sessions_quiz_id_fkey"; columns: ["quiz_id"]; isOneToOne: false; referencedRelation: "quizzes"; referencedColumns: ["id"] },
          { foreignKeyName: "quiz_sessions_class_id_fkey"; columns: ["class_id"]; isOneToOne: false; referencedRelation: "classes"; referencedColumns: ["id"] },
        ]
      }
      vocab_decks: {
        Row: {
          class_id: string
          created_at: string
          id: string
          owner_id: string
          removed: boolean
          title: string
          updated_at: string
        }
        Insert: {
          class_id?: string
          created_at?: string
          id?: string
          owner_id?: string
          removed?: boolean
          title?: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          owner_id?: string
          removed?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: [
          { foreignKeyName: "vocab_decks_class_id_fkey"; columns: ["class_id"]; isOneToOne: false; referencedRelation: "classes"; referencedColumns: ["id"] },
        ]
      }
      vocab_cards: {
        Row: {
          back: string
          deck_id: string
          front: string
          id: string
          position: number
          removed: boolean
        }
        Insert: {
          back?: string
          deck_id?: string
          front?: string
          id?: string
          position?: number
          removed?: boolean
        }
        Update: {
          back?: string
          deck_id?: string
          front?: string
          id?: string
          position?: number
          removed?: boolean
        }
        Relationships: [
          { foreignKeyName: "vocab_cards_deck_id_fkey"; columns: ["deck_id"]; isOneToOne: false; referencedRelation: "vocab_decks"; referencedColumns: ["id"] },
        ]
      }
      vocab_progress: {
        Row: {
          box: number
          card_id: string
          due: string
          last_seen: string
          reviews: number
          student_id: string
        }
        Insert: {
          box?: number
          card_id?: string
          due?: string
          last_seen?: string
          reviews?: number
          student_id?: string
        }
        Update: {
          box?: number
          card_id?: string
          due?: string
          last_seen?: string
          reviews?: number
          student_id?: string
        }
        Relationships: [
          { foreignKeyName: "vocab_progress_card_id_fkey"; columns: ["card_id"]; isOneToOne: false; referencedRelation: "vocab_cards"; referencedColumns: ["id"] },
        ]
      }
      my_apps: {
        Row: {
          app_key: string | null
          created_at: string
          hidden: boolean
          id: string
          login: string | null
          name: string | null
          url: string | null
          user_id: string
        }
        Insert: {
          app_key?: string | null
          created_at?: string
          hidden?: boolean
          id?: string
          login?: string | null
          name?: string | null
          url?: string | null
          user_id?: string
        }
        Update: {
          app_key?: string | null
          created_at?: string
          hidden?: boolean
          id?: string
          login?: string | null
          name?: string | null
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      class_councils: {
        Row: {
          class_id: string; closed_at: string | null; created_by: string | null; head_teacher_id: string | null; held_at: string; id: string
          period_end: string; period_start: string; school_id: string; school_year: string
          status: Database["public"]["Enums"]["council_status"]; term: number
        }
        Insert: { class_id: string; held_at: string; period_end: string; period_start: string; school_id: string; school_year: string; term: number }
        Update: { status?: Database["public"]["Enums"]["council_status"] }
        Relationships: [
          { foreignKeyName: "class_councils_class_id_fkey"; columns: ["class_id"]; isOneToOne: false; referencedRelation: "classes"; referencedColumns: ["id"] },
          { foreignKeyName: "class_councils_head_teacher_id_fkey"; columns: ["head_teacher_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      class_council_participants: {
        Row: { council_id: string; profile_id: string; role: Database["public"]["Enums"]["council_role"] }
        Insert: { council_id: string; profile_id: string; role: Database["public"]["Enums"]["council_role"] }
        Update: { role?: Database["public"]["Enums"]["council_role"] }
        Relationships: [
          { foreignKeyName: "class_council_participants_profile_id_fkey"; columns: ["profile_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      remediation_contracts: {
        Row: {
          checkpoint_notes: string | null; checkpoint_on: string | null; closed_at: string | null; context: string | null; created_at: string
          created_by: string; duration: string | null; ends_on: string | null; fallback: string | null; id: string; number: number
          period_label: string | null; reward: string | null; school_id: string; signed_guardian_at: string | null
          signed_guardian_by: string | null; signed_student_at: string | null; signed_teacher_at: string | null; starts_on: string
          status: "en_cours" | "tenu" | "non_tenu" | "annule"; student_id: string; subtitle: string | null; teacher_id: string; title: string
        }
        Insert: { school_id: string; number: number; student_id: string; teacher_id: string; created_by: string }
        Update: { status?: string }
        Relationships: [
          { foreignKeyName: "remediation_contracts_teacher_id_fkey"; columns: ["teacher_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "remediation_contracts_signed_guardian_by_fkey"; columns: ["signed_guardian_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "remediation_contracts_school_id_fkey"; columns: ["school_id"]; isOneToOne: false; referencedRelation: "schools"; referencedColumns: ["id"] },
        ]
      }
      remediation_commitments: {
        Row: { contract_id: string; id: string; position: number; side: "eleve" | "prof"; status: "tenu" | "a_revoir" | null; text: string; updated_at: string }
        Insert: { contract_id: string; side: string; text: string }
        Update: { status?: string | null }
        Relationships: [
          { foreignKeyName: "remediation_commitments_contract_id_fkey"; columns: ["contract_id"]; isOneToOne: false; referencedRelation: "remediation_contracts"; referencedColumns: ["id"] },
        ]
      }
      math_assignments: {
        Row: {
          assessment_id: string | null; class_id: string; created_at: string; due_on: string; exercise_ids: string[]; id: string
          max_attempts: number | null; per_exercise: number; removed_at: string | null; school_id: string; teacher_id: string
          title: string; to_evaluation: boolean
        }
        Insert: { class_id: string; school_id: string; teacher_id: string; title: string; exercise_ids: string[]; due_on: string }
        Update: { removed_at?: string | null }
        Relationships: [
          { foreignKeyName: "math_assignments_class_id_fkey"; columns: ["class_id"]; isOneToOne: false; referencedRelation: "classes"; referencedColumns: ["id"] },
        ]
      }
      math_attempts: {
        Row: {
          answers: Json | null; assignment_id: string | null; exercise_ids: string[]; good: number | null; id: string; per_exercise: number
          results: Json | null; score: number | null; seed: number; started_at: string; student_id: string; submitted_at: string | null; total: number | null
        }
        Insert: { assignment_id?: string | null; student_id: string; exercise_ids: string[]; per_exercise: number; seed: number }
        Update: { answers?: Json | null; results?: Json | null; good?: number | null; total?: number | null; score?: number | null; submitted_at?: string | null }
        Relationships: []
      }
      lesson_notes: {
        Row: { class_id: string; content: string; lesson_id: string; starts_at: string; subject_id: string | null; teacher_id: string; updated_at: string }
        Insert: { class_id: string; content: string; lesson_id: string; starts_at: string; teacher_id: string }
        Update: { content?: string }
        Relationships: [
          { foreignKeyName: "lesson_notes_class_id_fkey"; columns: ["class_id"]; isOneToOne: false; referencedRelation: "classes"; referencedColumns: ["id"] },
          { foreignKeyName: "lesson_notes_subject_id_fkey"; columns: ["subject_id"]; isOneToOne: false; referencedRelation: "subjects"; referencedColumns: ["id"] },
        ]
      }
      class_attachments: {
        Row: {
          created_at: string; created_by: string; homework_id: string | null; id: string; lesson_id: string | null; mime_type: string
          name: string; removed_at: string | null; school_id: string; size_bytes: number; storage_path: string; uploaded_at: string | null
        }
        Insert: { name: string; school_id: string; size_bytes: number; storage_path: string; mime_type: string; created_by: string }
        Update: { uploaded_at?: string | null; removed_at?: string | null }
        Relationships: []
      }
      parent_meetings: {
        Row: {
          cancel_hours: number; created_at: string; created_by: string | null; day: string; ends: string; id: string; open: boolean
          school_id: string; slot_minutes: number; starts: string; title: string
        }
        Insert: { day: string; ends: string; school_id: string; starts: string; title: string }
        Update: { open?: boolean }
        Relationships: []
      }
      parent_meeting_classes: {
        Row: { class_id: string; meeting_id: string }
        Insert: { class_id: string; meeting_id: string }
        Update: { class_id?: string }
        Relationships: [
          { foreignKeyName: "parent_meeting_classes_class_id_fkey"; columns: ["class_id"]; isOneToOne: false; referencedRelation: "classes"; referencedColumns: ["id"] },
          { foreignKeyName: "parent_meeting_classes_meeting_id_fkey"; columns: ["meeting_id"]; isOneToOne: false; referencedRelation: "parent_meetings"; referencedColumns: ["id"] },
        ]
      }
      classes: {
        Row: {
          hidden: boolean
          id: string
          level: Database["public"]["Enums"]["school_level"]
          name: string
          school_id: string
          teacher_id: string | null
        }
        Insert: {
          hidden?: boolean
          id?: string
          level: Database["public"]["Enums"]["school_level"]
          name: string
          school_id: string
          teacher_id?: string | null
        }
        Update: {
          hidden?: boolean
          id?: string
          level?: Database["public"]["Enums"]["school_level"]
          name?: string
          school_id?: string
          teacher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "classes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classes_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      document_signatures: {
        Row: {
          document_id: string
          profile_id: string
          signed_at: string
        }
        Insert: {
          document_id: string
          profile_id: string
          signed_at?: string
        }
        Update: {
          document_id?: string
          profile_id?: string
          signed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_signatures_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_signatures_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          category: Database["public"]["Enums"]["doc_category"]
          class_id: string | null
          created_at: string
          created_by: string | null
          icon: string
          id: string
          mime_type: string | null
          requires_signature: boolean
          school_id: string
          size_bytes: number
          storage_path: string | null
          student_id: string | null
          title: string
          uploaded_at: string | null
        }
        Insert: {
          category: Database["public"]["Enums"]["doc_category"]
          class_id?: string | null
          created_at?: string
          icon?: string
          id?: string
          requires_signature?: boolean
          school_id: string
          size_bytes?: number
          storage_path?: string | null
          student_id?: string | null
          title: string
          created_by?: string | null
          mime_type?: string | null
          uploaded_at?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["doc_category"]
          class_id?: string | null
          created_at?: string
          icon?: string
          id?: string
          requires_signature?: boolean
          school_id?: string
          size_bytes?: number
          storage_path?: string | null
          student_id?: string | null
          title?: string
          created_by?: string | null
          mime_type?: string | null
          uploaded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      guardians: {
        Row: {
          guardian_id: string
          student_id: string
        }
        Insert: {
          guardian_id: string
          student_id: string
        }
        Update: {
          guardian_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guardians_guardian_id_fkey"
            columns: ["guardian_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guardians_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      homework: {
        Row: {
          attachment_name: string | null
          class_id: string
          content: string
          due_on: string
          given_on: string
          id: string
          is_exam: boolean
          subject_id: string
          teacher_id: string
        }
        Insert: {
          attachment_name?: string | null
          class_id: string
          content: string
          due_on: string
          given_on: string
          id?: string
          is_exam?: boolean
          subject_id: string
          teacher_id: string
        }
        Update: {
          attachment_name?: string | null
          class_id?: string
          content?: string
          due_on?: string
          given_on?: string
          id?: string
          is_exam?: boolean
          subject_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_done: {
        Row: {
          done_at: string
          homework_id: string
          user_id: string
        }
        Insert: {
          done_at?: string
          homework_id: string
          user_id?: string
        }
        Update: {
          done_at?: string
          homework_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_done_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homework"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_cents: number
          created_at: string
          due_on: string | null
          id: string
          label: string
          method: string | null
          paid_on: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          student_id: string
        }
        Insert: {
          amount_cents: number
          created_at?: string
          due_on?: string | null
          id?: string
          label: string
          method?: string | null
          paid_on?: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          student_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          due_on?: string | null
          id?: string
          label?: string
          method?: string | null
          paid_on?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      lessons: {
        Row: {
          created_by: string | null
          group_id: string | null
          series_id: string | null
          attendance_validated_at: string | null
          cancelled: boolean
          class_id: string
          ends_at: string
          id: string
          room: string
          starts_at: string
          subject_id: string
          teacher_id: string
          visio_url: string | null
        }
        Insert: {
          created_by?: string | null
          group_id?: string | null
          series_id?: string | null
          attendance_validated_at?: string | null
          cancelled?: boolean
          class_id: string
          ends_at: string
          id?: string
          room: string
          starts_at: string
          subject_id: string
          teacher_id: string
          visio_url?: string | null
        }
        Update: {
          created_by?: string | null
          group_id?: string | null
          series_id?: string | null
          attendance_validated_at?: string | null
          cancelled?: boolean
          class_id?: string
          ends_at?: string
          id?: string
          room?: string
          starts_at?: string
          subject_id?: string
          teacher_id?: string
          visio_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "class_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      liaison_notes: {
        Row: {
          author_id: string
          body: string
          class_id: string
          created_at: string
          id: string
          requires_signature: boolean
          title: string
        }
        Insert: {
          author_id: string
          body: string
          class_id: string
          created_at?: string
          id?: string
          requires_signature?: boolean
          title: string
        }
        Update: {
          author_id?: string
          body?: string
          class_id?: string
          created_at?: string
          id?: string
          requires_signature?: boolean
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "liaison_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "liaison_notes_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      liaison_signatures: {
        Row: {
          guardian_id: string
          note_id: string
          signed_at: string
          student_id: string
        }
        Insert: {
          guardian_id: string
          note_id: string
          signed_at?: string
          student_id: string
        }
        Update: {
          guardian_id?: string
          note_id?: string
          signed_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "liaison_signatures_guardian_id_fkey"
            columns: ["guardian_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "liaison_signatures_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "liaison_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "liaison_signatures_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      life_events: {
        Row: {
          created_by: string | null
          detail: string
          id: string
          justification_comment: string | null
          justification_reason: string | null
          justified_at: string | null
          justified_by: string | null
          kind: Database["public"]["Enums"]["life_event_kind"]
          lesson_id: string | null
          review_comment: string | null
          voided: boolean
          minutes: number | null
          occurred_at: string
          status: Database["public"]["Enums"]["life_event_status"]
          student_id: string
          whole_day: boolean
        }
        Insert: {
          created_by?: string | null
          detail: string
          id?: string
          justification_comment?: string | null
          justification_reason?: string | null
          justified_at?: string | null
          justified_by?: string | null
          kind: Database["public"]["Enums"]["life_event_kind"]
          lesson_id?: string | null
          review_comment?: string | null
          voided?: boolean
          minutes?: number | null
          occurred_at: string
          status: Database["public"]["Enums"]["life_event_status"]
          student_id: string
          whole_day?: boolean
        }
        Update: {
          created_by?: string | null
          detail?: string
          id?: string
          justification_comment?: string | null
          justification_reason?: string | null
          justified_at?: string | null
          justified_by?: string | null
          kind?: Database["public"]["Enums"]["life_event_kind"]
          lesson_id?: string | null
          review_comment?: string | null
          voided?: boolean
          minutes?: number | null
          occurred_at?: string
          status?: Database["public"]["Enums"]["life_event_status"]
          student_id?: string
          whole_day?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "life_events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "life_events_justified_by_fkey"
            columns: ["justified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "life_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      menus: {
        Row: {
          items: string[]
          school_id: string
          served_on: string
        }
        Insert: {
          items: string[]
          school_id: string
          served_on: string
        }
        Update: {
          items?: string[]
          school_id?: string
          served_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "menus_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      message_recipients: {
        Row: {
          archived_at: string | null
          message_id: string
          read_at: string | null
          recipient_id: string
        }
        Insert: {
          archived_at?: string | null
          message_id: string
          read_at?: string | null
          recipient_id: string
        }
        Update: {
          archived_at?: string | null
          message_id?: string
          read_at?: string | null
          recipient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_recipients_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_recipients_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          id: string
          notified_at: string | null
          reply_to: string | null
          school_id: string
          sender_id: string
          sent_at: string
          subject: string
        }
        Insert: {
          body: string
          id?: string
          notified_at?: string | null
          reply_to?: string | null
          school_id: string
          sender_id: string
          sent_at?: string
          subject: string
        }
        Update: {
          body?: string
          id?: string
          notified_at?: string | null
          reply_to?: string | null
          school_id?: string
          sender_id?: string
          sent_at?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_cents: number
          confirmed_at: string | null
          created_at: string
          created_by: string
          id: string
          invoice_id: string | null
          kind: Database["public"]["Enums"]["payment_kind"]
          provider: string
          provider_reference: string | null
          status: Database["public"]["Enums"]["payment_status"]
          student_id: string
        }
        Insert: {
          amount_cents: number
          confirmed_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          invoice_id?: string | null
          kind: Database["public"]["Enums"]["payment_kind"]
          provider?: string
          provider_reference?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          student_id: string
        }
        Update: {
          amount_cents?: number
          confirmed_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          invoice_id?: string | null
          kind?: Database["public"]["Enums"]["payment_kind"]
          provider?: string
          provider_reference?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      primary_subjects: {
        Row: { subject_id: string }
        Insert: { subject_id: string }
        Update: { subject_id?: string }
        Relationships: [
          {
            foreignKeyName: "primary_subjects_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: true
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_links: {
        Row: {
          added_at: string
          profile_id: string
          user_id: string
        }
        Insert: {
          added_at?: string
          profile_id: string
          user_id: string
        }
        Update: {
          added_at?: string
          profile_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_links_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_private: {
        Row: {
          credit_domestique_account: string | null
          email: string | null
          notification_settings: Json
          phone: string | null
          profile_id: string
        }
        Insert: {
          credit_domestique_account?: string | null
          email?: string | null
          notification_settings?: Json
          phone?: string | null
          profile_id: string
        }
        Update: {
          credit_domestique_account?: string | null
          email?: string | null
          notification_settings?: Json
          phone?: string | null
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_private_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          civility: Database["public"]["Enums"]["civility"] | null
          created_at: string
          display_name: string
          first_name: string | null
          id: string
          initials: string
          kind: Database["public"]["Enums"]["person_kind"]
          last_name: string | null
          role_label: string | null
          school_id: string
          specialities: string | null
          title: string | null
          user_id: string | null
        }
        Insert: {
          civility?: Database["public"]["Enums"]["civility"] | null
          created_at?: string
          display_name: string
          first_name?: string | null
          id?: string
          initials: string
          kind: Database["public"]["Enums"]["person_kind"]
          last_name?: string | null
          role_label?: string | null
          school_id: string
          specialities?: string | null
          title?: string | null
          user_id?: string | null
        }
        Update: {
          civility?: Database["public"]["Enums"]["civility"] | null
          created_at?: string
          display_name?: string
          first_name?: string | null
          id?: string
          initials?: string
          kind?: Database["public"]["Enums"]["person_kind"]
          last_name?: string | null
          role_label?: string | null
          school_id?: string
          specialities?: string | null
          title?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      report_card_lines: {
        Row: {
          updated_by: string | null
          /** Compétences de la matière : [{ name, level }]. */
          skills: Json
          comment: string
          level: Database["public"]["Enums"]["eval_value"]
          position: number
          report_card_id: string
          score: number | null
          subject_id: string
        }
        Insert: {
          updated_by?: string | null
          score?: number | null
          comment: string
          level: Database["public"]["Enums"]["eval_value"]
          position?: number
          report_card_id: string
          subject_id: string
        }
        Update: {
          updated_by?: string | null
          comment?: string
          level?: Database["public"]["Enums"]["eval_value"]
          position?: number
          report_card_id?: string
          score?: number | null
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_card_lines_report_card_id_fkey"
            columns: ["report_card_id"]
            isOneToOne: false
            referencedRelation: "report_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_card_lines_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      report_cards: {
        Row: {
          council_id: string | null
          published_at: string | null
          class_name: string
          council_mention: string | null
          council_text: string | null
          head_teacher: string | null
          id: string
          publish_on: string
          school_year: string
          student_id: string
          term: number
          /** N° du bulletin dans le trimestre (1 : bulletin habituel). */
          seq: number
          /** Titre facultatif (« Bulletin de mi-trimestre »). */
          label: string | null
        }
        Insert: {
          council_id?: string | null
          published_at?: string | null
          class_name: string
          council_mention?: string | null
          council_text?: string | null
          head_teacher?: string | null
          id?: string
          publish_on: string
          school_year: string
          student_id: string
          term: number
        }
        Update: {
          council_id?: string | null
          published_at?: string | null
          class_name?: string
          council_mention?: string | null
          council_text?: string | null
          head_teacher?: string | null
          id?: string
          publish_on?: string
          school_year?: string
          student_id?: string
          term?: number
        }
        Relationships: [
          {
            foreignKeyName: "report_cards_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      schools: {
        Row: {
          canteen: boolean
          meal_price_cents: number
          week_a_monday: string
          domain: string
          grading: Database["public"]["Enums"]["grading_mode"]
          id: string
          name: string
          year_label: string
        }
        Insert: {
          canteen?: boolean
          meal_price_cents?: number
          week_a_monday?: string
          domain: string
          grading?: Database["public"]["Enums"]["grading_mode"]
          id?: string
          name: string
          year_label: string
        }
        Update: {
          canteen?: boolean
          meal_price_cents?: number
          week_a_monday?: string
          domain?: string
          grading?: Database["public"]["Enums"]["grading_mode"]
          id?: string
          name?: string
          year_label?: string
        }
        Relationships: []
      }
      student_app_logins: {
        Row: { app_key: string; class_code: string | null; login: string; password: string | null; set_by: string | null; student_id: string; updated_at: string }
        Insert: { app_key: string; class_code?: string | null; login: string; password?: string | null; set_by?: string | null; student_id: string; updated_at?: string }
        Update: { app_key?: string; class_code?: string | null; login?: string; password?: string | null; set_by?: string | null; student_id?: string; updated_at?: string }
        Relationships: []
      }
      students: {
        Row: {
          class_id: string
          profile_id: string
        }
        Insert: {
          class_id: string
          profile_id: string
        }
        Update: {
          class_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          hue: number
          id: string
          name: string
          skills: string[]
        }
        Insert: {
          hue: number
          id: string
          name: string
          skills?: string[]
        }
        Update: {
          hue?: number
          id?: string
          name?: string
          skills?: string[]
        }
        Relationships: []
      }
      teachings: {
        Row: {
          class_id: string
          id: string
          is_head_teacher: boolean
          subject_id: string
          teacher_id: string
        }
        Insert: {
          class_id: string
          id?: string
          is_head_teacher?: boolean
          subject_id: string
          teacher_id: string
        }
        Update: {
          class_id?: string
          id?: string
          is_head_teacher?: boolean
          subject_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teachings_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teachings_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teachings_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_document: {
        Args: {
          p_category: Database["public"]["Enums"]["doc_category"]
          p_class: string
          p_file_name: string
          p_mime_type: string
          p_requires_signature: boolean
          p_size_bytes: number
          p_title: string
        }
        Returns: { id: string; storage_path: string }[]
      }
      claim_message_notification: {
        Args: { p_message: string }
        Returns: boolean
      }
      claim_due_notifications: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      cancel_scheduled_message: {
        Args: { p_message: string }
        Returns: undefined
      }
      schedule_message: {
        Args: { p_body: string; p_recipients: string[]; p_send_at: string; p_subject: string }
        Returns: string
      }
      message_email_targets: {
        Args: { p_message: string }
        Returns: {
          email: string
          recipient_name: string
          school_name: string
          sender_name: string
          subject: string
        }[]
      }
      my_all_lessons: {
        Args: { p_from: string; p_to: string }
        Returns: {
          cancelled: boolean
          class_name: string
          ends_at: string
          group_id: string | null
          group_name: string | null
          id: string
          role: string
          room: string
          school_name: string
          series_id: string | null
          starts_at: string
          subject_hue: number
          subject_id: string
          subject_name: string
          teacher_id: string
          teacher_name: string
          visio_url: string | null
          who: string | null
        }[]
      }
      my_teaching_lessons: {
        Args: { p_from: string; p_to: string }
        Returns: {
          cancelled: boolean
          class_name: string
          ends_at: string
          group_id: string | null
          group_name: string | null
          id: string
          room: string
          school_name: string
          series_id: string | null
          starts_at: string
          subject_hue: number
          subject_id: string
          subject_name: string
          teacher_id: string
          teacher_name: string
          visio_url: string | null
        }[]
      }
      give_homework: {
        Args: { p_class: string; p_content: string; p_due: string; p_is_exam: boolean; p_subject: string }
        Returns: string
      }
      update_assessment: {
        Args: {
          p_assessment: string
          p_held_on: string
          p_skills?: string[]
          p_term: number
          p_title: string
        }
        Returns: undefined
      }
      update_homework: {
        Args: { p_content: string; p_due: string; p_id: string; p_is_exam: boolean }
        Returns: undefined
      }
      remove_homework: {
        Args: { p_id: string }
        Returns: undefined
      }
      create_assessment: {
        Args: {
          p_class: string
          p_held_on: string
          p_skills?: string[]
          p_subject: string
          p_term: number
          p_title: string
        }
        Returns: string
      }
      create_class_groups: {
        Args: { p_class: string; p_family: string; p_names: string[] }
        Returns: number
      }
      set_student_group: {
        Args: { p_class: string; p_family: string; p_group: string | null; p_student: string }
        Returns: undefined
      }
      set_lesson_group: {
        Args: { p_group: string | null; p_lesson: string; p_scope: string }
        Returns: number
      }
      create_lesson_set: {
        Args: {
          p_class: string
          p_ends: string
          p_from: string
          p_group: string | null
          p_nth: number | null
          p_recurrence: string
          p_room: string
          p_starts: string
          p_subject: string
          p_teacher: string
          p_until: string
          p_weekday: number
        }
        Returns: number
      }
      create_lessons: {
        Args: {
          p_class: string
          p_ends: string
          p_from: string
          p_nth: number
          p_recurrence: string
          p_room: string
          p_starts: string
          p_subject: string
          p_teacher: string
          p_until: string
          p_weekday: number
        }
        Returns: number
      }
      create_lesson_series: {
        Args: {
          p_class: string
          p_ends: string
          p_from: string
          p_room: string
          p_starts: string
          p_subject: string
          p_teacher: string
          p_until: string
          p_weekday: number
        }
        Returns: number
      }
      create_person: {
        Args: {
          p_children: string[]
          p_civility: Database["public"]["Enums"]["civility"]
          p_class: string
          p_first_name: string
          p_kind: Database["public"]["Enums"]["person_kind"]
          p_last_name: string
        }
        Returns: string
      }
      create_report_cards: {
        Args: { p_class: string; p_publish_on: string; p_term: number }
        Returns: number
      }
      delete_report_card: { Args: { p_report_card: string }; Returns: undefined }
      delete_report_cards: { Args: { p_class: string; p_term: number; p_seq: number }; Returns: number }
      set_report_skills: { Args: { p_report_card: string; p_subject: string; p_skills: Json }; Returns: undefined }
      set_report_skill_names: {
        Args: { p_class: string; p_term: number; p_seq: number; p_subject: string; p_names: string[] }
        Returns: number
      }
      prepare_report_card_set: {
        Args: { p_class: string; p_term: number; p_seq: number; p_label: string; p_publish_on: string }
        Returns: number
      }
      delete_assessment: { Args: { p_assessment: string }; Returns: undefined }
      delete_lesson: { Args: { p_lesson: string }; Returns: undefined }
      delete_lesson_series: { Args: { p_from: string; p_series: string }; Returns: number }
      delete_agenda_event: { Args: { p_event: string }; Returns: undefined }
      delete_document: { Args: { p_document: string }; Returns: string }
      justify_life_event: {
        Args: { p_comment?: string; p_event: string; p_reason: string }
        Returns: undefined
      }
      add_class_member: { Args: { p_class: string; p_student: string }; Returns: undefined }
      add_agenda_event: {
        Args: {
          p_class: string
          p_ends_on: string
          p_is_holiday: boolean
          p_starts_on: string
          p_title: string
          p_tone: Database["public"]["Enums"]["tone"]
        }
        Returns: string
      }
      assign_teaching: {
        Args: { p_class: string; p_head: boolean; p_subject: string; p_teacher: string }
        Returns: undefined
      }
      cancel_payment: { Args: { p_payment: string }; Returns: undefined }
      confirm_payment: {
        Args: {
          p_payment: string
          p_reference?: string
          p_status: Database["public"]["Enums"]["payment_status"]
        }
        Returns: Database["public"]["Enums"]["payment_status"]
      }
      link_guardian: { Args: { p_guardian: string; p_student: string }; Returns: undefined }
      link_profile_account: { Args: { p_profile: string; p_user: string }; Returns: undefined }
      account_id_by_email: { Args: { p_email: string }; Returns: string }
      my_profiles: {
        Args: never
        Returns: {
          detail: string
          display_name: string
          id: string
          is_primary: boolean
          kind: Database["public"]["Enums"]["person_kind"]
          school: string
        }[]
      }
      manageable_person: { Args: { p_profile: string }; Returns: string }
      post_liaison_note: {
        Args: { p_body: string; p_class: string; p_requires_signature?: boolean; p_title: string }
        Returns: string
      }
      adjust_canteen_balance: { Args: { p_amount_cents: number; p_reason: string; p_student: string }; Returns: number }
      create_invoices: { Args: { p_amount_cents: number; p_due_on: string; p_label: string; p_students: string[] }; Returns: number }
      save_menu: { Args: { p_day: string; p_items: string[] }; Returns: undefined }
      set_canteen_settings: { Args: { p_enabled: boolean; p_meal_price_cents: number }; Returns: undefined }
      settle_invoice: { Args: { p_invoice: string; p_method: string }; Returns: undefined }
      book_meeting_slot: { Args: { p_slot: string; p_student: string }; Returns: string }
      cancel_meeting_booking: { Args: { p_booking: string }; Returns: undefined }
      council_taken_profiles: { Args: { p_council: string }; Returns: string[] }
      remove_liaison_note: { Args: { p_note: string }; Returns: undefined }
      create_math_assignment: {
        Args: { p_class: string; p_title: string; p_exercises: string[]; p_per: number; p_due: string; p_max: number; p_to_eval: boolean; p_skills: string[] }
        Returns: string
      }
      remove_math_assignment: { Args: { p_id: string }; Returns: undefined }
      create_remediation_contract: {
        Args: {
          p_student: string; p_teacher: string; p_title: string; p_subtitle: string; p_context: string; p_period: string; p_duration: string
          p_starts: string; p_checkpoint: string; p_ends: string; p_reward: string; p_fallback: string; p_student_items: string[]; p_teacher_items: string[]
        }
        Returns: string
      }
      set_commitment_status: { Args: { p_item: string; p_status: string }; Returns: undefined }
      set_contract_checkpoint: { Args: { p_contract: string; p_date: string; p_notes: string }; Returns: undefined }
      sign_remediation_contract: { Args: { p_contract: string }; Returns: string }
      close_remediation_contract: { Args: { p_contract: string; p_outcome: string }; Returns: undefined }
      set_lesson_note: { Args: { p_lesson: string; p_content: string }; Returns: undefined }
      set_lesson_visio: { Args: { p_lesson: string; p_scope: string; p_url: string }; Returns: number }
      create_class_attachment: {
        Args: { p_homework: string; p_lesson: string; p_file_name: string; p_size_bytes: number; p_mime_type: string }
        Returns: { id: string; storage_path: string }[]
      }
      remove_class_attachment: { Args: { p_attachment: string }; Returns: string }
      save_meeting_report: { Args: { p_booking: string; p_summary: string; p_scores: Json }; Returns: undefined }
      pending_meeting_reports: { Args: Record<PropertyKey, never>; Returns: number }
      close_meeting_slot: { Args: { p_slot: string }; Returns: undefined }
      council_sheets: { Args: { p_council: string }; Returns: Json }
      create_class_council: {
        Args: { p_class: string; p_head_teacher: string | null; p_held_at: string; p_period_end: string; p_period_start: string; p_term: number }
        Returns: string
      }
      create_parent_meeting: {
        Args: { p_cancel_hours: number; p_classes: string[]; p_day: string; p_ends: string; p_slot_minutes: number; p_starts: string; p_title: string }
        Returns: string
      }
      meeting_board: { Args: { p_meeting: string }; Returns: Json }
      my_meeting_appointments: { Args: { p_from: string; p_to: string }; Returns: Json }
      open_meeting_slots: { Args: { p_from: string; p_meeting: string; p_place: string; p_to: string; p_visio_url: string }; Returns: number }
      set_council_participant: { Args: { p_council: string; p_profile: string; p_role: Database["public"]["Enums"]["council_role"] }; Returns: undefined }
      set_council_status: { Args: { p_council: string; p_status: Database["public"]["Enums"]["council_status"] }; Returns: undefined }
      set_parent_meeting_open: { Args: { p_meeting: string; p_open: boolean }; Returns: undefined }
      add_absence: {
        Args: {
          p_day: string
          p_detail: string
          p_from: string | null
          p_kind: string
          p_request: boolean
          p_student: string
          p_to: string | null
          p_whole_day: boolean
        }
        Returns: string
      }
      answer_quiz: { Args: { p_choice: number; p_session: string }; Returns: undefined }
      quiz_state: { Args: { p_session: string }; Returns: Json }
      quiz_step: { Args: { p_action: string; p_session: string }; Returns: undefined }
      quiz_to_assessment: { Args: { p_session: string; p_skill: string; p_subject: string }; Returns: string }
      remove_quiz: { Args: { p_id: string }; Returns: undefined }
      remove_vocab_deck: { Args: { p_id: string }; Returns: undefined }
      review_vocab_card: { Args: { p_card: string; p_known: boolean }; Returns: undefined }
      save_quiz: { Args: { p_id: string | null; p_questions: Json; p_title: string }; Returns: string }
      save_vocab_deck: { Args: { p_cards: Json; p_class: string | null; p_id: string | null; p_title: string }; Returns: string }
      start_quiz_session: { Args: { p_class: string; p_quiz: string }; Returns: string }
      vocab_deck_stats: {
        Args: { p_deck: string }
        Returns: { known: number; last_seen: string | null; name: string; seen: number; student_id: string; total: number }[]
      }
      publish_assessment: { Args: { p_assessment: string }; Returns: undefined }
      remove_class_link: { Args: { p_id: string }; Returns: undefined }
      remove_class_member: { Args: { p_class: string; p_student: string }; Returns: undefined }
      save_class_link: {
        Args: {
          p_class: string | null
          p_code: string | null
          p_id: string | null
          p_kind: string
          p_label: string
          p_url: string | null
        }
        Returns: string
      }
      send_message: {
        Args: {
          p_body: string
          p_recipients: string[]
          p_reply_to?: string
          p_subject: string
        }
        Returns: string
      }
      set_student_app_account: {
        Args: { p_app: string; p_class_code: string; p_login: string; p_password: string; p_student: string }
        Returns: undefined
      }
      set_student_app_credentials: {
        Args: { p_app: string; p_login: string; p_password: string; p_student: string }
        Returns: undefined
      }
      set_student_app_login: { Args: { p_app: string; p_login: string; p_student: string }; Returns: undefined }
      set_assessment_result: {
        Args: {
          p_assessment: string
          p_level: Database["public"]["Enums"]["eval_value"]
          p_skill_levels?: Database["public"]["Enums"]["eval_value"][]
          p_student: string
        }
        Returns: undefined
      }
      set_assessment_score: {
        Args: {
          p_assessment: string
          p_score: number
          p_status?: Database["public"]["Enums"]["eval_value"]
          p_student: string
        }
        Returns: undefined
      }
      set_lesson_cancelled: { Args: { p_cancelled: boolean; p_lesson: string }; Returns: undefined }
      set_report_council: {
        Args: { p_mention: string; p_report_card: string; p_text: string }
        Returns: undefined
      }
      set_report_score: {
        Args: { p_report_card: string; p_score: number | null; p_subject: string }
        Returns: undefined
      }
      set_report_line: {
        Args: {
          p_comment: string
          p_level: Database["public"]["Enums"]["eval_value"]
          p_report_card: string
          p_subject: string
        }
        Returns: undefined
      }
      sign_document: { Args: { p_document: string }; Returns: undefined }
      sign_liaison_note: { Args: { p_note: string; p_student: string }; Returns: undefined }
      start_payment: {
        Args: {
          p_amount_cents?: number
          p_invoice?: string
          p_kind: Database["public"]["Enums"]["payment_kind"]
          p_student: string
        }
        Returns: string
      }
      update_lesson: {
        Args: {
          p_day: string
          p_ends: string
          p_lesson: string
          p_room: string
          p_scope: string
          p_starts: string
          p_subject: string
          p_teacher: string
        }
        Returns: number
      }
      update_person_email: {
        Args: { p_email: string; p_profile: string }
        Returns: undefined
      }
      update_person_name: {
        Args: {
          p_civility: Database["public"]["Enums"]["civility"]
          p_first_name: string
          p_last_name: string
          p_profile: string
        }
        Returns: undefined
      }
      request_justification: { Args: { p_event: string; p_note?: string }; Returns: undefined }
      request_student_justifications: { Args: { p_note?: string; p_student: string }; Returns: number }
      review_justification: {
        Args: { p_accept: boolean; p_comment?: string; p_event: string }
        Returns: undefined
      }
      validate_attendance: {
        Args: { p_lesson: string; p_statuses: Json }
        Returns: undefined
      }
    }
    Enums: {
      attendance_status: "present" | "absent" | "late"
      civility: "madame" | "monsieur"
      doc_category: "administratif" | "pedagogique" | "cantine"
      council_role: "prof" | "prof_principal" | "direction" | "vie_scolaire" | "delegue_eleve" | "delegue_parent"
      council_status: "preparation" | "en_cours" | "cloture"
      eval_value: "MI" | "MF" | "MS" | "TB" | "NE" | "ABS" | "DISP"
      grading_mode: "competences" | "note20"
      invoice_status: "a_payer" | "payee" | "creditee"
      payment_kind: "facture" | "recharge_cantine"
      payment_status: "en_attente" | "reussi" | "echoue" | "annule"
      life_event_kind:
        | "absence"
        | "retard"
        | "oubli"
        | "sanction"
        | "encouragement"
      life_event_status:
        | "a_justifier"
        | "justificatif_envoye"
        | "justifie"
        | "note"
      person_kind:
        | "eleve"
        | "parent"
        | "prof"
        | "cpe"
        | "direction"
        | "secretariat"
      school_level: "primaire" | "college" | "lycee"
      tone: "ok" | "danger" | "warn" | "info" | "neutral" | "brand"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  T extends keyof DefaultSchema["Tables"],
> = DefaultSchema["Tables"][T]["Row"]

export type Enums<
  T extends keyof DefaultSchema["Enums"],
> = DefaultSchema["Enums"][T]
