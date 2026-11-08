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
      announcements: {
        Row: {
          content: string
          created_at: string
          id: string
          landlord_id: string
          tag: string
          title: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          landlord_id?: string
          tag?: string
          title: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          landlord_id?: string
          tag?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_landlord_id_fkey"
            columns: ["landlord_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bills: {
        Row: {
          created_at: string
          due_date: string
          id: string
          landlord_id: string
          paid: boolean
          paid_at: string | null
          rent: number
          student_id: string
          utilities: number
        }
        Insert: {
          created_at?: string
          due_date: string
          id?: string
          landlord_id?: string
          paid?: boolean
          paid_at?: string | null
          rent?: number
          student_id: string
          utilities?: number
        }
        Update: {
          created_at?: string
          due_date?: string
          id?: string
          landlord_id?: string
          paid?: boolean
          paid_at?: string | null
          rent?: number
          student_id?: string
          utilities?: number
        }
        Relationships: [
          {
            foreignKeyName: "bills_landlord_id_fkey"
            columns: ["landlord_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_targets: {
        Row: {
          amount: number
          category: string
          id: string
          student_id: string
        }
        Insert: {
          amount?: number
          category: string
          id?: string
          student_id: string
        }
        Update: {
          amount?: number
          category?: string
          id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_targets_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          expense_date: string
          id: string
          name: string
          student_id: string
        }
        Insert: {
          amount: number
          category: string
          created_at?: string
          expense_date?: string
          id?: string
          name: string
          student_id?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          expense_date?: string
          id?: string
          name?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          anonymous: boolean
          category: string
          created_at: string
          id: string
          landlord_id: string
          message: string
          rating: number
          student_id: string
        }
        Insert: {
          anonymous?: boolean
          category?: string
          created_at?: string
          id?: string
          landlord_id: string
          message: string
          rating: number
          student_id?: string
        }
        Update: {
          anonymous?: boolean
          category?: string
          created_at?: string
          id?: string
          landlord_id?: string
          message?: string
          rating?: number
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_landlord_id_fkey"
            columns: ["landlord_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      landlord_contacts: {
        Row: {
          consultation_hours: string
          dorm_location: string
          facebook: string
          gcash: string
          landlord_id: string
          landlord_name: string
          office_location: string
          phone: string
          updated_at: string
        }
        Insert: {
          consultation_hours?: string
          dorm_location?: string
          facebook?: string
          gcash?: string
          landlord_id: string
          landlord_name?: string
          office_location?: string
          phone?: string
          updated_at?: string
        }
        Update: {
          consultation_hours?: string
          dorm_location?: string
          facebook?: string
          gcash?: string
          landlord_id?: string
          landlord_name?: string
          office_location?: string
          phone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "landlord_contacts_landlord_id_fkey"
            columns: ["landlord_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          dorm_name: string | null
          email: string
          full_name: string
          id: string
          landlord_id: string | null
          monthly_allowance: number
          moved_out: boolean
          room_number: string | null
        }
        Insert: {
          created_at?: string
          dorm_name?: string | null
          email?: string
          full_name?: string
          id: string
          landlord_id?: string | null
          monthly_allowance?: number
          moved_out?: boolean
          room_number?: string | null
        }
        Update: {
          created_at?: string
          dorm_name?: string | null
          email?: string
          full_name?: string
          id?: string
          landlord_id?: string | null
          monthly_allowance?: number
          moved_out?: boolean
          room_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_landlord_id_fkey"
            columns: ["landlord_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      feedback_wall: {
        Args: never
        Returns: {
          anonymous: boolean
          author_name: string
          category: string
          created_at: string
          id: string
          is_mine: boolean
          message: string
          rating: number
          room_number: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_dorms: {
        Args: never
        Returns: {
          dorm_name: string
          id: string
          landlord_name: string
        }[]
      }
      my_landlord_id: { Args: never; Returns: string }
      set_student_moved_out: {
        Args: { _moved: boolean; _student: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "student" | "landlord"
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
      app_role: ["student", "landlord"],
    },
  },
} as const
