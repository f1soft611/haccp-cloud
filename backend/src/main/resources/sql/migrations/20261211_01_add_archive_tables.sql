-- 자료실(탐색기형) 폴더, 파일 테이블 추가.
-- tenant DB 전용이라 tb_document_attachment 가 없는 DB(central 등)는 건너뛴다. 여러 번 실행해도 결과가 같다.
DO $$
BEGIN
    IF to_regclass('public.tb_document_attachment') IS NULL THEN
        RAISE NOTICE 'tenant DB 아님, 자료실 테이블 생성 건너뜀';
        RETURN;
    END IF;

    -- 자료실 폴더 트리 (parent_folder_id 자기참조, NULL = 최상위)
    CREATE TABLE IF NOT EXISTS public.tb_archive_folder (
        folder_id         BIGSERIAL PRIMARY KEY,
        tenant_id         BIGINT       NOT NULL,
        parent_folder_id  BIGINT       REFERENCES public.tb_archive_folder (folder_id),
        folder_name       VARCHAR(100) NOT NULL,
        sort_order        INTEGER      NOT NULL DEFAULT 0,
        deleted_yn        CHAR(1)      NOT NULL DEFAULT 'N',
        created_by        BIGINT       NOT NULL,
        created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_by        BIGINT,
        updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_archive_folder_deleted_yn CHECK (deleted_yn IN ('Y','N'))
    );

    -- 같은 위치에 같은 이름 폴더 금지 (최상위는 parent NULL 이라 COALESCE 로 묶음)
    CREATE UNIQUE INDEX IF NOT EXISTS uk_archive_folder_name
        ON public.tb_archive_folder (tenant_id, COALESCE(parent_folder_id, 0), folder_name)
        WHERE deleted_yn = 'N';

    -- 자료실 파일 메타 (실제 파일은 MinIO, folder_id NULL = 최상위)
    CREATE TABLE IF NOT EXISTS public.tb_archive_file (
        file_id             BIGSERIAL PRIMARY KEY,
        tenant_id           BIGINT       NOT NULL,
        folder_id           BIGINT       REFERENCES public.tb_archive_folder (folder_id),
        object_key          VARCHAR(512) NOT NULL UNIQUE,
        original_file_name  VARCHAR(255) NOT NULL,
        file_ext            VARCHAR(20)  NOT NULL,
        content_type        VARCHAR(100) NOT NULL,
        file_size           BIGINT       NOT NULL,
        bucket_name         VARCHAR(100) NOT NULL DEFAULT 'haccp-attachments',
        deleted_yn          CHAR(1)      NOT NULL DEFAULT 'N',
        created_by          BIGINT       NOT NULL,
        created_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_by          BIGINT,
        updated_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_archive_file_deleted_yn CHECK (deleted_yn IN ('Y','N'))
    );

    CREATE INDEX IF NOT EXISTS ix_archive_file_folder
        ON public.tb_archive_file (tenant_id, folder_id)
        WHERE deleted_yn = 'N';
END $$;