ALTER TABLE public.penerima ADD COLUMN alamat_dummy text, ADD COLUMN no_hp_dummy text;
COMMENT ON COLUMN public.penerima.nama_dummy IS 'Kelas Rahasia: data pribadi dummy, off-chain saja';
COMMENT ON COLUMN public.penerima.alamat_dummy IS 'Kelas Rahasia: data pribadi dummy, off-chain saja';
COMMENT ON COLUMN public.penerima.no_hp_dummy IS 'Kelas Rahasia: data pribadi dummy, off-chain saja';

ALTER TABLE public.distribusi ADD COLUMN nonce text NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', '');
CREATE UNIQUE INDEX distribusi_nonce_key ON public.distribusi(nonce);
CREATE UNIQUE INDEX distribusi_tx_signature_key ON public.distribusi(tx_signature) WHERE tx_signature IS NOT NULL;
COMMENT ON COLUMN public.distribusi.salt IS 'Kelas Internal: tidak pernah on-chain';

ALTER TABLE public.admin_log ADD COLUMN hash text;

CREATE OR REPLACE FUNCTION public.admin_log_chain()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE prev text;
BEGIN
  SELECT hash INTO prev FROM public.admin_log ORDER BY created_at DESC, id DESC LIMIT 1;
  NEW.created_at := now();
  NEW.hash := encode(sha256(convert_to(
    coalesce(prev, 'GENESIS') || '|' || NEW.actor_wallet || '|' || NEW.aksi || '|' || NEW.detail::text || '|' || NEW.created_at::text,
    'UTF8')), 'hex');
  RETURN NEW;
END $$;
CREATE TRIGGER admin_log_chain BEFORE INSERT ON public.admin_log FOR EACH ROW EXECUTE FUNCTION public.admin_log_chain();

CREATE OR REPLACE FUNCTION public.admin_log_append_only()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION 'admin_log bersifat append-only';
END $$;
CREATE TRIGGER admin_log_no_update BEFORE UPDATE OR DELETE ON public.admin_log FOR EACH ROW EXECUTE FUNCTION public.admin_log_append_only();
CREATE TRIGGER admin_log_no_truncate BEFORE TRUNCATE ON public.admin_log FOR EACH STATEMENT EXECUTE FUNCTION public.admin_log_append_only();

CREATE TABLE public.anchor_harian (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tanggal date NOT NULL,
  batch_hash text NOT NULL,
  log_hash text NOT NULL,
  jumlah_record integer NOT NULL,
  tx_signature text NOT NULL UNIQUE,
  admin_wallet text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.anchor_harian TO service_role;
ALTER TABLE public.anchor_harian ENABLE ROW LEVEL SECURITY;