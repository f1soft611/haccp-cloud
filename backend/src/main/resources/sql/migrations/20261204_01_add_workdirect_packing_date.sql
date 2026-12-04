-- 작업지시(tb_workdirect)에 포장일 칼럼 추가. 기존 행은 NULL 로 둔다(백필 없음).
-- tb_workdirect 가 없는 DB(central 등)는 건너뛴다. 여러 번 실행해도 결과가 같다.
DO $$
BEGIN
    IF to_regclass('public.tb_workdirect') IS NULL THEN
        RAISE NOTICE 'tb_workdirect 없음, packing_date 추가 건너뜀';
        RETURN;
    END IF;

    ALTER TABLE public.tb_workdirect ADD COLUMN IF NOT EXISTS packing_date DATE;
    COMMENT ON COLUMN public.tb_workdirect.packing_date IS '포장일';
END $$;