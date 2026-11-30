import { useQuery } from '@tanstack/react-query';
import { listEquipmentPaged } from '../../../../services/basicinfo/equipmentService';
import type { ApprovalSubValues } from '../../../../services/documents/haccpBaseWorkService';
import type { UserItem } from '../../../../services/organization/usersService';
import { COMMON_CODE_GROUP } from '../../../../shared/constants/commonCodeGroups';
import { useCommonCodeOptions } from '../../../../shared/hooks/useCommonCodeOptions';
import { formatUserLabel } from '../../../../shared/utils/userLabel';
import {
    buildApprovalSubPrintFields,
    type ApprovalPrintField,
    type ApprovalSubFieldConfig,
} from '../utils/approvalSubFields';

// 검교정 설비 목록 조회. 입력 화면과 출력이 같은 캐시를 쓰도록 한곳에서 정의
// ponytail: 사용 중 설비 최대 1000건 한 번에 조회. 설비가 더 많아지면 검색형 Autocomplete 로 교체
export function approvalSubEquipmentQueryOptions(tenantCode: string) {
    return {
        queryKey: ['approval-sub-equipment', tenantCode],
        queryFn: () =>
            listEquipmentPaged({ tenantCode, pageIndex: 1, pageSize: 1000, filterActive: 'Y' }),
    };
}

// 설비 표시 이름. 규격이 있으면 설비명(규격)
export function formatEquipmentLabel(item: { equipNm: string; equipSpec?: string }): string {
    return item.equipSpec ? `${item.equipNm}(${item.equipSpec})` : item.equipNm;
}

// 출력물 표제부용 만료일 관리 추가 항목. 만료일 관리 업무가 아니면 빈 배열
export function useApprovalSubPrintFields(
    tenantCode: string,
    config: ApprovalSubFieldConfig | undefined,
    sub: ApprovalSubValues,
    users: UserItem[],
): ApprovalPrintField[] {
    const materialTypes = useCommonCodeOptions(COMMON_CODE_GROUP.MATERIAL_TYPE);
    const vcKinds = useCommonCodeOptions(COMMON_CODE_GROUP.VC_KIND);
    const equipmentQuery = useQuery({
        ...approvalSubEquipmentQueryOptions(tenantCode),
        enabled: config?.target === 'equipment' && Boolean(tenantCode),
    });

    if (!config) {
        return [];
    }

    const equipment = equipmentQuery.data?.items.find((item) => item.id === sub.equipmentId);
    const user = users.find((item) => item.id === sub.certificationUserId);
    const targetName =
        config.target === 'equipment'
            ? (equipment ? formatEquipmentLabel(equipment) : '')
            : config.target === 'materialType'
              ? (materialTypes.find((option) => option.code === sub.materialType)?.name ?? '')
              : (user ? formatUserLabel(user) : '');
    const vcKindName = vcKinds.find((option) => option.code === sub.vcKind)?.name ?? '';

    return buildApprovalSubPrintFields(config, sub, { targetName, vcKindName });
}