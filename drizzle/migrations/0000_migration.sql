CREATE TYPE public.status_verifikasi AS ENUM ('belum','terverifikasi');
CREATE TYPE public.status_distribusi AS ENUM ('menunggu','diterima_utuh','selisih');

CREATE TABLE public.admin_wallets (
  wallet text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.admin_wallets TO service_role;
ALTER TABLE public.admin_wallets ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.penerima (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_dummy text NOT NULL,
  wallet_address text NOT NULL UNIQUE,
  status_verifikasi public.status_verifikasi NOT NULL DEFAULT 'belum',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.penerima TO service_role;
ALTER TABLE public.penerima ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.distribusi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  penerima_id uuid NOT NULL REFERENCES public.penerima(id) ON DELETE RESTRICT,
  nominal bigint NOT NULL CHECK (nominal > 0),
  tahap text NOT NULL,
  salt text NOT NULL,
  hash text NOT NULL,
  status public.status_distribusi NOT NULL DEFAULT 'menunggu',
  nominal_diterima bigint,
  catatan text,
  tx_signature text,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.distribusi TO service_role;
ALTER TABLE public.distribusi ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.admin_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_wallet text NOT NULL,
  aksi text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.admin_log TO service_role;
ALTER TABLE public.admin_log ENABLE ROW LEVEL SECURITY;