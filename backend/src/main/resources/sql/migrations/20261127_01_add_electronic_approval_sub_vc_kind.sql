-- 검교정 기안(HCP-CALIB) 의 검교정구분(공통코드 VC_KIND item_code) 칼럼을 기안 sub 테이블에 추가한다.
-- 기존 행은 NULL 로 둔다(백필 없음).
-- central 에는 전자결재 테이블이 없으므로 건너뛴다. 여러 번 실행해도 결과가 같다.
DO $$
BEGIN
    IF to_regclass('public.tb_electronic_approval_sub') IS NULL THEN
        RAISE NOTICE 'tb_electronic_approval_sub 없음, vc_kind 추가 건너뜀';
        RETURN;
    END IF;

    ALTER TABLE public.tb_electronic_approval_sub ADD COLUMN IF NOT EXISTS vc_kind VARCHAR(50);
    COMMENT ON COLUMN public.tb_electronic_approval_sub.vc_kind IS '검교정구분(공통코드 VC_KIND)';
END $$;