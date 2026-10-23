ALTER TABLE public.distribusi ADD COLUMN status_konfirmasi text NOT NULL DEFAULT 'dicatat', ADD COLUMN disalurkan_at timestamptz, ADD COLUMN nominal_dilaporkan bigint, ADD COLUMN nonce_used_at timestamptz, ADD COLUMN message_signature text;
UPDATE public.distribusi SET status_konfirmasi = CASE status::text WHEN 'diterima_utuh' THEN 'diterima' WHEN 'selisih' THEN 'selisih' ELSE 'dicatat' END, nominal_dilaporkan = CASE WHEN status::text = 'selisih' THEN nominal_diterima ELSE NULL END, nonce_used_at = CASE WHEN confirmed_at IS NOT NULL THEN confirmed_at ELSE NULL END;
ALTER TABLE public.distribusi ADD CONSTRAINT distribusi_confirmation_status CHECK (status_konfirmasi IN ('dicatat','disalurkan','diterima','selisih','belum_dikonfirmasi'));
COMMENT ON COLUMN public.distribusi.status IS 'DEPRECATED: replaced by status_konfirmasi and effective seven-day status in distribusi_lifecycle';
COMMENT ON COLUMN public.distribusi.nominal_diterima IS 'DEPRECATED: discrepancy amount replaced by nominal_dilaporkan';
CREATE UNIQUE INDEX distribusi_message_signature_unique ON public.distribusi(message_signature) WHERE message_signature IS NOT NULL;
ALTER TABLE public.distribusi ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.distribusi FROM anon, authenticated;
GRANT ALL ON public.distribusi TO service_role;
CREATE VIEW public.distribusi_lifecycle WITH (security_invoker = true) AS SELECT id,penerima_id,nonce,is_dummy,nominal,tahap,hash,CASE WHEN status_konfirmasi = 'disalurkan' AND disalurkan_at <= now() - interval '7 days' THEN 'belum_dikonfirmasi' ELSE status_konfirmasi END AS status,nominal_dilaporkan,nominal_diterima,tx_signature,confirmed_at,created_at,disalurkan_at,nonce_used_at FROM public.distribusi;
REVOKE ALL ON public.distribusi_lifecycle FROM anon, authenticated;
GRANT SELECT ON public.distribusi_lifecycle TO service_role;
CREATE FUNCTION public.aidtrace_mark_disbursed(p_id uuid,p_actor text) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$ DECLARE result uuid; BEGIN
IF NOT EXISTS(SELECT 1 FROM public.admin_wallets WHERE wallet=p_actor) THEN RAISE EXCEPTION 'Wallet ini bukan admin'; END IF;
UPDATE public.distribusi SET status_konfirmasi='disalurkan',disalurkan_at=now() WHERE id=p_id AND status_konfirmasi='dicatat' RETURNING id INTO result;
IF result IS NULL THEN RAISE EXCEPTION 'Distribusi bukan berstatus dicatat'; END IF;
INSERT INTO public.admin_log(actor_wallet,aksi,detail) VALUES(p_actor,'tandai_disalurkan',jsonb_build_object('distribusi_id',result)); RETURN result; END $$;
REVOKE ALL ON FUNCTION public.aidtrace_mark_disbursed(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.aidtrace_mark_disbursed(uuid,text) TO service_role;
CREATE FUNCTION public.aidtrace_confirm(p_id uuid,p_wallet text,p_nonce text,p_kind text,p_amount bigint,p_signature text,p_message_signature text,p_note text) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$ DECLARE r public.distribusi%ROWTYPE; BEGIN
SELECT d.* INTO r FROM public.distribusi d JOIN public.penerima p ON p.id=d.penerima_id WHERE d.id=p_id AND p.wallet_address=p_wallet FOR UPDATE OF d;
IF NOT FOUND THEN RAISE EXCEPTION 'Wallet bukan pemilik distribusi ini'; END IF;
IF r.is_dummy THEN RAISE EXCEPTION 'Record simulasi tidak dapat dikonfirmasi sebagai bukti on-chain'; END IF;
IF r.nonce_used_at IS NOT NULL OR r.nonce <> p_nonce THEN RAISE EXCEPTION 'Nonce sudah dipakai atau tidak cocok'; END IF;
IF r.status_konfirmasi <> 'disalurkan' THEN RAISE EXCEPTION 'Distribusi tidak disalurkan atau sudah dikonfirmasi'; END IF;
IF r.disalurkan_at IS NULL OR r.disalurkan_at <= now() - interval '7 days' THEN RAISE EXCEPTION 'Batas konfirmasi 7 hari sudah lewat'; END IF;
IF p_kind NOT IN ('utuh','selisih') OR p_amount < 0 OR (p_kind='utuh' AND p_amount <> r.nominal) OR (p_kind='selisih' AND p_amount = r.nominal) THEN RAISE EXCEPTION 'Nominal konfirmasi tidak valid'; END IF;
UPDATE public.distribusi SET status_konfirmasi=CASE WHEN p_kind='utuh' THEN 'diterima' ELSE 'selisih' END,nominal_dilaporkan=CASE WHEN p_kind='selisih' THEN p_amount ELSE NULL END,nominal_diterima=p_amount,catatan=CASE WHEN p_kind='selisih' THEN p_note ELSE NULL END,tx_signature=p_signature,message_signature=p_message_signature,nonce_used_at=now(),confirmed_at=now() WHERE id=r.id;
INSERT INTO public.admin_log(actor_wallet,aksi,detail) VALUES(p_wallet,CASE WHEN p_kind='utuh' THEN 'konfirmasi_utuh' ELSE 'lapor_selisih' END,jsonb_build_object('distribusi_id',r.id,'tx',p_signature)); RETURN r.id; END $$;
REVOKE ALL ON FUNCTION public.aidtrace_confirm(uuid,text,text,text,bigint,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.aidtrace_confirm(uuid,text,text,text,bigint,text,text,text) TO service_role;
CREATE FUNCTION public.aidtrace_accelerate_demo(p_actor text) RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$ DECLARE jumlah integer; BEGIN
IF NOT EXISTS(SELECT 1 FROM public.admin_wallets WHERE wallet=p_actor) THEN RAISE EXCEPTION 'Wallet ini bukan admin'; END IF;
UPDATE public.distribusi SET disalurkan_at=disalurkan_at - interval '7 days' WHERE is_dummy AND status_konfirmasi='disalurkan' AND disalurkan_at > now() - interval '7 days';
GET DIAGNOSTICS jumlah = ROW_COUNT;
INSERT INTO public.admin_log(actor_wallet,aksi,detail) VALUES(p_actor,'percepat_waktu_demo',jsonb_build_object('hari',7,'jumlah_record',jumlah)); RETURN jumlah; END $$;
REVOKE ALL ON FUNCTION public.aidtrace_accelerate_demo(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.aidtrace_accelerate_demo(text) TO service_role;