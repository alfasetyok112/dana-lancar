ALTER TABLE public.penerima ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE public.distribusi ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE public.distribusi ALTER COLUMN salt SET DEFAULT replace(gen_random_uuid()::text, '-', '');
ALTER TABLE public.distribusi ALTER COLUMN hash SET DEFAULT '';

CREATE OR REPLACE FUNCTION public.distribusi_prepare_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.salt IS NULL OR NEW.salt = '' THEN
    NEW.salt := replace(gen_random_uuid()::text, '-', '');
  END IF;
  NEW.hash := encode(sha256(convert_to(
    NEW.id::text || '|' || NEW.penerima_id::text || '|' || NEW.nominal::text || '|' || NEW.tahap || '|' || NEW.salt,
    'UTF8'
  )), 'hex');
  RETURN NEW;
END;
$$;
CREATE TRIGGER distribusi_prepare_insert
BEFORE INSERT ON public.distribusi
FOR EACH ROW EXECUTE FUNCTION public.distribusi_prepare_insert();
REVOKE ALL ON FUNCTION public.distribusi_prepare_insert() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.distribusi_prepare_insert() TO service_role;

CREATE TEMP TABLE aidtrace_legacy_seed_recipients ON COMMIT DROP AS
SELECT id AS old_id, wallet_address
FROM public.penerima
WHERE id IN (
  'a1d00001-0000-4000-8000-000000000001'::uuid,
  'a1d00001-0000-4000-8000-000000000002'::uuid,
  'a1d00001-0000-4000-8000-000000000003'::uuid,
  'a1d00001-0000-4000-8000-000000000004'::uuid,
  'a1d00001-0000-4000-8000-000000000005'::uuid,
  'a1d00001-0000-4000-8000-000000000006'::uuid,
  'a1d00001-0000-4000-8000-000000000007'::uuid,
  'a1d00001-0000-4000-8000-000000000008'::uuid
);

DELETE FROM public.distribusi
WHERE is_dummy = true AND id IN (
  'a1d00002-0000-4000-8000-000000000001'::uuid,
  'a1d00002-0000-4000-8000-000000000002'::uuid,
  'a1d00002-0000-4000-8000-000000000003'::uuid,
  'a1d00002-0000-4000-8000-000000000004'::uuid,
  'a1d00002-0000-4000-8000-000000000005'::uuid,
  'a1d00002-0000-4000-8000-000000000006'::uuid,
  'a1d00002-0000-4000-8000-000000000007'::uuid,
  'a1d00002-0000-4000-8000-000000000008'::uuid,
  'a1d00002-0000-4000-8000-000000000009'::uuid,
  'a1d00002-0000-4000-8000-000000000010'::uuid,
  'a1d00002-0000-4000-8000-000000000011'::uuid,
  'a1d00002-0000-4000-8000-000000000012'::uuid,
  'a1d00002-0000-4000-8000-000000000013'::uuid,
  'a1d00002-0000-4000-8000-000000000014'::uuid,
  'a1d00002-0000-4000-8000-000000000015'::uuid
);

UPDATE public.penerima AS p
SET wallet_address = 'retired-' || p.id::text
FROM aidtrace_legacy_seed_recipients AS old
WHERE p.id = old.old_id;

INSERT INTO public.penerima (nama_dummy, wallet_address, status_verifikasi)
VALUES
  ('Aruna Contoh', '6GA4UmghivpH1u33PEaEmLT7jWcRFaQpQwe8J3HCzWNf', 'terverifikasi'),
  ('Bima Contoh', '29ryhwwHHDrdguWG66vHtxg1DAyZohhwRBCbvUrqkdTc', 'terverifikasi'),
  ('Citra Contoh', 'GKt6iSmtWsk8nuQafwqJeVNr5iTynzpNPmiuKEGj5Hso', 'terverifikasi'),
  ('Damar Contoh', 'HKsUUJHrj1NBP7BxBmXrzoBHjrukcUoULYJVbYR5BELQ', 'terverifikasi'),
  ('Elara Contoh', 'BvSpBJXQZEjTYgcprfefg5biLBu3abNYHNv6UWbnbadS', 'terverifikasi'),
  ('Fajar Contoh', '3vamYpLtby8aHHEx3QvHgXSoHSFw1ougd5QrCEw4Sdij', 'terverifikasi'),
  ('Gita Contoh', '6jSN21j8p8JSF3Y9cvDDczk7JEmx1nRCNooSqm5TYDTW', 'belum'),
  ('Hana Contoh', '39PCXj2BdKuvj9gzdcFKGyVZWmkcJFp5rJjzcbWWZH7d', 'belum');

UPDATE public.distribusi AS d
SET penerima_id = replacement.id
FROM aidtrace_legacy_seed_recipients AS old
JOIN public.penerima AS replacement ON replacement.wallet_address = old.wallet_address
WHERE d.penerima_id = old.old_id;

DELETE FROM public.penerima
WHERE id IN (SELECT old_id FROM aidtrace_legacy_seed_recipients);

INSERT INTO public.distribusi (
  penerima_id, nominal, tahap, status, status_konfirmasi,
  nominal_dilaporkan, nominal_diterima, is_dummy
)
SELECT
  recipient.id,
  seed.nominal,
  seed.tahap,
  CASE seed.status_konfirmasi
    WHEN 'diterima' THEN 'diterima_utuh'::public.status_distribusi
    WHEN 'selisih' THEN 'selisih'::public.status_distribusi
    ELSE 'menunggu'::public.status_distribusi
  END,
  seed.status_konfirmasi,
  seed.nominal_dilaporkan,
  seed.nominal_dilaporkan,
  true
FROM (
  VALUES
    ('6GA4UmghivpH1u33PEaEmLT7jWcRFaQpQwe8J3HCzWNf'::text, 500000::bigint, 'Tahap 1'::text, 'dicatat'::text, NULL::bigint),
    ('29ryhwwHHDrdguWG66vHtxg1DAyZohhwRBCbvUrqkdTc'::text, 750000::bigint, 'Tahap 1'::text, 'diterima'::text, NULL::bigint),
    ('GKt6iSmtWsk8nuQafwqJeVNr5iTynzpNPmiuKEGj5Hso'::text, 1000000::bigint, 'Tahap 1'::text, 'selisih'::text, 950000::bigint),
    ('HKsUUJHrj1NBP7BxBmXrzoBHjrukcUoULYJVbYR5BELQ'::text, 500000::bigint, 'Tahap 1'::text, 'dicatat'::text, NULL::bigint),
    ('BvSpBJXQZEjTYgcprfefg5biLBu3abNYHNv6UWbnbadS'::text, 750000::bigint, 'Tahap 1'::text, 'diterima'::text, NULL::bigint),
    ('3vamYpLtby8aHHEx3QvHgXSoHSFw1ougd5QrCEw4Sdij'::text, 1000000::bigint, 'Tahap 2'::text, 'selisih'::text, 950000::bigint),
    ('6jSN21j8p8JSF3Y9cvDDczk7JEmx1nRCNooSqm5TYDTW'::text, 500000::bigint, 'Tahap 2'::text, 'dicatat'::text, NULL::bigint),
    ('39PCXj2BdKuvj9gzdcFKGyVZWmkcJFp5rJjzcbWWZH7d'::text, 750000::bigint, 'Tahap 2'::text, 'diterima'::text, NULL::bigint),
    ('6GA4UmghivpH1u33PEaEmLT7jWcRFaQpQwe8J3HCzWNf'::text, 1000000::bigint, 'Tahap 2'::text, 'selisih'::text, 950000::bigint),
    ('29ryhwwHHDrdguWG66vHtxg1DAyZohhwRBCbvUrqkdTc'::text, 500000::bigint, 'Tahap 2'::text, 'dicatat'::text, NULL::bigint),
    ('GKt6iSmtWsk8nuQafwqJeVNr5iTynzpNPmiuKEGj5Hso'::text, 750000::bigint, 'Tahap 3'::text, 'diterima'::text, NULL::bigint),
    ('HKsUUJHrj1NBP7BxBmXrzoBHjrukcUoULYJVbYR5BELQ'::text, 1000000::bigint, 'Tahap 3'::text, 'selisih'::text, 950000::bigint),
    ('BvSpBJXQZEjTYgcprfefg5biLBu3abNYHNv6UWbnbadS'::text, 500000::bigint, 'Tahap 3'::text, 'dicatat'::text, NULL::bigint),
    ('3vamYpLtby8aHHEx3QvHgXSoHSFw1ougd5QrCEw4Sdij'::text, 750000::bigint, 'Tahap 3'::text, 'diterima'::text, NULL::bigint),
    ('6jSN21j8p8JSF3Y9cvDDczk7JEmx1nRCNooSqm5TYDTW'::text, 1000000::bigint, 'Tahap 3'::text, 'selisih'::text, 950000::bigint)
) AS seed(wallet_address, nominal, tahap, status_konfirmasi, nominal_dilaporkan)
JOIN public.penerima AS recipient ON recipient.wallet_address = seed.wallet_address;

CREATE VIEW public.distribusi_audit_public WITH (security_invoker = true) AS
SELECT
  id, nonce, is_dummy, nominal, tahap, hash,
  CASE
    WHEN status_konfirmasi = 'disalurkan' AND disalurkan_at <= now() - interval '7 days'
      THEN 'belum_dikonfirmasi'
    ELSE status_konfirmasi
  END AS status,
  nominal_diterima, nominal_dilaporkan, disalurkan_at, nonce_used_at,
  tx_signature, confirmed_at, created_at
FROM public.distribusi;

ALTER TABLE public.distribusi ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.distribusi FROM anon, authenticated;
GRANT SELECT (
  id, nonce, is_dummy, nominal, tahap, hash, status_konfirmasi,
  nominal_diterima, nominal_dilaporkan, disalurkan_at, nonce_used_at,
  tx_signature, confirmed_at, created_at
) ON public.distribusi TO anon, authenticated;
GRANT ALL ON public.distribusi TO service_role;
CREATE POLICY "Anonymous audit can read safe distribution fields"
  ON public.distribusi FOR SELECT TO anon, authenticated USING (true);
REVOKE ALL ON public.distribusi_audit_public FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.distribusi_audit_public TO anon, authenticated;