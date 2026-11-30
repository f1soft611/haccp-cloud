import type { UserItem } from '../../services/organization/usersService';

// 사용자 선택 UI 공통 표시 형식. 부서가 없으면 이름만
export function formatUserLabel(user: Pick<UserItem, 'name' | 'department'>): string {
    const department = user.department?.trim();
    return department ? `${user.name}(${department})` : user.name;
}