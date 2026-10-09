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
      admin_log: {
        Row: {
          actor_wallet: string
          aksi: string
          created_at: string
          detail: Json
          id: string
        }
        Insert: {
          actor_wallet: string
          aksi: string
          created_at?: string
          detail?: Json
          id?: string
        }
        Update: {
          actor_wallet?: string
          aksi?: string
          created_at?: string
          detail?: Json
          id?: string
        }
        Relationships: []
      }
      admin_wallets: {
        Row: {
          created_at: string
          wallet: string
        }
        Insert: {
          created_at?: string
          wallet: string
        }
        Update: {
          created_at?: string
          wallet?: string
        }
        Relationships: []
      }
      distribusi: {
        Row: {
          catatan: string | null
          confirmed_at: string | null
          created_at: string
          hash: string
          id: string
          nominal: number
          nominal_diterima: number | null
          penerima_id: string
          salt: string
          status: Database["public"]["Enums"]["status_distribusi"]
          tahap: string
          tx_signature: string | null
        }
        Insert: {
          catatan?: string | null
          confirmed_at?: string | null
          created_at?: string
          hash: string
          id?: string
          nominal: number
          nominal_diterima?: number | null
          penerima_id: string
          salt: string
          status?: Database["public"]["Enums"]["status_distribusi"]
          tahap: string
          tx_signature?: string | null
        }
        Update: {
          catatan?: string | null
          confirmed_at?: string | null
          created_at?: string
          hash?: string
          id?: string
          nominal?: number
          nominal_diterima?: number | null
          penerima_id?: string
          salt?: string
          status?: Database["public"]["Enums"]["status_distribusi"]
          tahap?: string
          tx_signature?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "distribusi_penerima_id_fkey"
            columns: ["penerima_id"]
            isOneToOne: false
            referencedRelation: "penerima"
            referencedColumns: ["id"]
          },
        ]
      }
      penerima: {
        Row: {
          created_at: string
          id: string
          nama_dummy: string
          status_verifikasi: Database["public"]["Enums"]["status_verifikasi"]
          wallet_address: string
        }
        Insert: {
          created_at?: string
          id?: string
          nama_dummy: string
          status_verifikasi?: Database["public"]["Enums"]["status_verifikasi"]
          wallet_address: string
        }
        Update: {
          created_at?: string
          id?: string
          nama_dummy?: string
          status_verifikasi?: Database["public"]["Enums"]["status_verifikasi"]
          wallet_address?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      status_distribusi: "menunggu" | "diterima_utuh" | "selisih"
      status_verifikasi: "belum" | "terverifikasi"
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
      status_distribusi: ["menunggu", "diterima_utuh", "selisih"],
      status_verifikasi: ["belum", "terverifikasi"],
    },
  },
} as const
