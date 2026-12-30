-- 기존 테넌트의 TENANT_USER 권한에 금속검출 모니터링 메뉴(상위 메뉴 포함) READ/WRITE 권한 부여
-- 선행: sync_tenant_menus.ps1 로 테넌트 DB tb_menu 에 /docs/metal-detection 이 반영되어 있어야 한다
INSERT INTO tb_role_menu_permission (role_id, menu_id, permission_id, created_at)
WITH RECURSIVE target_menu AS (
    SELECT menu_id, parent_menu_id
    FROM tb_menu
    WHERE menu_url = '/docs/metal-detection'
    UNION
    SELECT m.menu_id, m.parent_menu_id
    FROM tb_menu m
    JOIN target_menu t ON t.parent_menu_id = m.menu_id
)
SELECT r.role_id, tm.menu_id, p.permission_id, CURRENT_TIMESTAMP
FROM tb_role r
JOIN tb_permission p
  ON p.tenant_id = r.tenant_id
 AND p.permission_code IN ('PERM_READ', 'PERM_WRITE')
 AND p.use_at = 'Y'
CROSS JOIN target_menu tm
WHERE r.role_code = 'TENANT_USER'
  AND r.use_at = 'Y'
ON CONFLICT (role_id, menu_id, permission_id) DO NOTHING;
