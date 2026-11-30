-- 업무(tb_drafting_work_category) 주기 내 중복 등록 허용 여부 칼럼 추가
-- duplicate_apply: Y 면 같은 주기에 결재진행중/승인 문서가 있어도 결재신청 가능, 기본 N
-- 기존 수시(ANYTIME) 업무는 Y 로 채운다. central, tenant DB 모두 실행한다. 여러 번 실행해도 칼럼, 제약은 같다.
ALTER TABLE public.tb_drafting_work_category ADD COLUMN IF NOT EXISTS duplicate_apply CHAR(1) NOT NULL DEFAULT 'N';

ALTER TABLE public.tb_drafting_work_category DROP CONSTRAINT IF EXISTS ck_drafting_work_category_duplicate_apply;

ALTER TABLE public.tb_drafting_work_category ADD CONSTRAINT ck_drafting_work_category_duplicate_apply
    CHECK (duplicate_apply IN ('Y', 'N'));

COMMENT ON COLUMN public.tb_drafting_work_category.duplicate_apply IS '주기 내 중복 등록 허용 여부(Y:허용, N:불허)';

UPDATE public.tb_drafting_work_category
   SET duplicate_apply = 'Y'
 WHERE fn_work_cycle_code(reg_term) = 'ANYTIME'
   AND duplicate_apply = 'N';