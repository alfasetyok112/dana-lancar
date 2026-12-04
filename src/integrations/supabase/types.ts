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
          detail: NonNullable<Json>
          hash: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          actor_wallet: string
          aksi: string
          created_at?: string
          detail?: NonNullable<Json>
          hash?: string | null
          id?: string
        }
        Update: {
          actor_wallet?: string
          aksi?: string
          created_at?: string
          detail?: NonNullable<Json>
          hash?: string | null
          id?: string
        }
        Relationships: []
      }
      admin_wallets: {
        Row: {
          created_at: string
          wallet: string
        }
        ComputedFields: never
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
      anchor_harian: {
        Row: {
          admin_wallet: string
          batch_hash: string
          created_at: string
          id: string
          jumlah_record: number
          log_hash: string
          tanggal: string
          tx_signature: string
        }
        ComputedFields: never
        Insert: {
          admin_wallet: string
          batch_hash: string
          created_at?: string
          id?: string
          jumlah_record: number
          log_hash: string
          tanggal: string
          tx_signature: string
        }
        Update: {
          admin_wallet?: string
          batch_hash?: string
          created_at?: string
          id?: string
          jumlah_record?: number
          log_hash?: string
          tanggal?: string
          tx_signature?: string
        }
        Relationships: []
      }
      distribusi: {
        Row: {
          catatan: string | null
          confirmed_at: string | null
          created_at: string
          disalurkan_at: string | null
          hash: string
          id: string
          is_dummy: boolean
          message_signature: string | null
          nominal: number
          nominal_dilaporkan: number | null
          nominal_diterima: number | null
          nonce: string
          nonce_used_at: string | null
          penerima_id: string
          salt: string
          status: Database["public"]["Enums"]["status_distribusi"]
          status_konfirmasi: string
          tahap: string
          tx_signature: string | null
        }
        ComputedFields: never
        Insert: {
          catatan?: string | null
          confirmed_at?: string | null
          created_at?: string
          disalurkan_at?: string | null
          hash?: string
          id?: string
          is_dummy?: boolean
          message_signature?: string | null
          nominal: number
          nominal_dilaporkan?: number | null
          nominal_diterima?: number | null
          nonce?: string
          nonce_used_at?: string | null
          penerima_id: string
          salt?: string
          status?: Database["public"]["Enums"]["status_distribusi"]
          status_konfirmasi?: string
          tahap: string
          tx_signature?: string | null
        }
        Update: {
          catatan?: string | null
          confirmed_at?: string | null
          created_at?: string
          disalurkan_at?: string | null
          hash?: string
          id?: string
          is_dummy?: boolean
          message_signature?: string | null
          nominal?: number
          nominal_dilaporkan?: number | null
          nominal_diterima?: number | null
          nonce?: string
          nonce_used_at?: string | null
          penerima_id?: string
          salt?: string
          status?: Database["public"]["Enums"]["status_distribusi"]
          status_konfirmasi?: string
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
          alamat_dummy: string | null
          created_at: string
          id: string
          nama_dummy: string
          no_hp_dummy: string | null
          status_verifikasi: Database["public"]["Enums"]["status_verifikasi"]
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          alamat_dummy?: string | null
          created_at?: string
          id?: string
          nama_dummy: string
          no_hp_dummy?: string | null
          status_verifikasi?: Database["public"]["Enums"]["status_verifikasi"]
          wallet_address: string
        }
        Update: {
          alamat_dummy?: string | null
          created_at?: string
          id?: string
          nama_dummy?: string
          no_hp_dummy?: string | null
          status_verifikasi?: Database["public"]["Enums"]["status_verifikasi"]
          wallet_address?: string
        }
        Relationships: []
      }
    }
    Views: {
      distribusi_audit_public: {
        Row: {
          confirmed_at: string | null
          created_at: string | null
          disalurkan_at: string | null
          hash: string | null
          id: string | null
          is_dummy: boolean | null
          nominal: number | null
          nominal_dilaporkan: number | null
          nominal_diterima: number | null
          nonce: string | null
          nonce_used_at: string | null
          status: string | null
          tahap: string | null
          tx_signature: string | null
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          created_at?: string | null
          disalurkan_at?: string | null
          hash?: string | null
          id?: string | null
          is_dummy?: boolean | null
          nominal?: number | null
          nominal_dilaporkan?: number | null
          nominal_diterima?: number | null
          nonce?: string | null
          nonce_used_at?: string | null
          status?: never
          tahap?: string | null
          tx_signature?: string | null
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string | null
          disalurkan_at?: string | null
          hash?: string | null
          id?: string | null
          is_dummy?: boolean | null
          nominal?: number | null
          nominal_dilaporkan?: number | null
          nominal_diterima?: number | null
          nonce?: string | null
          nonce_used_at?: string | null
          status?: never
          tahap?: string | null
          tx_signature?: string | null
        }
        Relationships: []
      }
      distribusi_lifecycle: {
        Row: {
          confirmed_at: string | null
          created_at: string | null
          disalurkan_at: string | null
          hash: string | null
          id: string | null
          is_dummy: boolean | null
          nominal: number | null
          nominal_dilaporkan: number | null
          nominal_diterima: number | null
          nonce: string | null
          nonce_used_at: string | null
          penerima_id: string | null
          status: string | null
          tahap: string | null
          tx_signature: string | null
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          created_at?: string | null
          disalurkan_at?: string | null
          hash?: string | null
          id?: string | null
          is_dummy?: boolean | null
          nominal?: number | null
          nominal_dilaporkan?: number | null
          nominal_diterima?: number | null
          nonce?: string | null
          nonce_used_at?: string | null
          penerima_id?: string | null
          status?: never
          tahap?: string | null
          tx_signature?: string | null
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string | null
          disalurkan_at?: string | null
          hash?: string | null
          id?: string | null
          is_dummy?: boolean | null
          nominal?: number | null
          nominal_dilaporkan?: number | null
          nominal_diterima?: number | null
          nonce?: string | null
          nonce_used_at?: string | null
          penerima_id?: string | null
          status?: never
          tahap?: string | null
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
    }
    Functions: {
      aidtrace_accelerate_demo: { Args: { p_actor: string }; Returns: number }
      aidtrace_confirm: {
        Args: {
          p_amount: number
          p_id: string
          p_kind: string
          p_message_signature: string
          p_nonce: string
          p_note: string
          p_signature: string
          p_wallet: string
        }
        Returns: string
      }
      aidtrace_mark_disbursed: {
        Args: { p_actor: string; p_id: string }
        Returns: string
      }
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
