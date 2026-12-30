import { http, HttpResponse } from 'msw';
import dayjs from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
import type { AuthorityCode } from '../shared/auth/authorityCode';
import type { UserRole } from '../shared/store/authStore';
import type { DepartmentItem } from '../services/organization/departmentsService';
import type {
  DocumentHistoryItem,
  DocumentTemplate,
} from '../services/documents/documentsService';
import type { UserItem } from '../services/organization/usersService';
import type { CommonCodeData } from '../services/basicinfo/commonCodeService';
import type { WeekItem, WorkdayItem } from '../services/basicinfo/workday/workdayService';
import type { MetalDetectionRecord } from '../services/documents/metalDetectionService';

dayjs.extend(isoWeek);

type TenantItem = {
  tenantCode: string;
  tenantNo?: string;
  companyName: string;
  businessRegistrationNumber: string;
  planCode?: string;
  createdAt: string;
};

type SampleTenantItem = {
  tenantCode: string;
  companyName: string;
  adminEmail: string;
  issuedAt: string;
};

type OnboardingStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';

type PlatformMenuItem = {
  menuId: string;
  menuCode?: string;
  menuNm: string;
  menuDc: string;
  parentMenuId: string | null;
  menuOrdr: number;
  menuUrl: string;
  iconNm: string;
  useAt: 'Y' | 'N';
  frstRegistPnttm: string;
  frstRegisterId: string;
  lastUpdtPnttm: string;
  lastUpdusrId: string;
  parentMenuNm?: string;
  hasChildren?: boolean;
};

type PlatformRoleItem = {
  id: string;
  code: string;
  name: string;
  description: string;
  tenantCode?: string;
  active: boolean;
  updatedBy: string;
  updatedAt: string;
};

const roleByUserId: Record<string, UserRole> = {
  platform_admin: 'PLATFORM_ADMIN',
  tenant_admin: 'TENANT_ADMIN',
  user_01: 'TENANT_USER',
};

let tenants: TenantItem[] = [
  {
    tenantCode: 'TENANT-A',
    tenantNo: '482913',
    companyName: '알파푸드',
    businessRegistrationNumber: '123-45-67890',
    planCode: 'C',
    createdAt: '2026-06-10T09:00:00.000Z',
  },
  {
    tenantCode: 'TENANT-B',
    tenantNo: '730518',
    companyName: '베타HACCP',
    businessRegistrationNumber: '234-56-78901',
    planCode: 'B',
    createdAt: '2026-06-10T09:30:00.000Z',
  },
];

const sampleTenants: SampleTenantItem[] = [
  {
    tenantCode: 'TENANT-SAMPLE-01',
    companyName: '샘플푸드 1호',
    adminEmail: 'admin1@samplefood.com',
    issuedAt: '2026-06-10T09:00:00.000Z',
  },
  {
    tenantCode: 'TENANT-SAMPLE-02',
    companyName: '샘플푸드 2호',
    adminEmail: 'admin2@samplefood.com',
    issuedAt: '2026-06-10T09:30:00.000Z',
  },
];

const tenantByDomain: Record<
  string,
  { tenantId: number; tenantCode: string; tenantNm: string; logoImage?: string }
> = {
  'f1soft.co.kr': {
    tenantId: 1,
    tenantCode: 'TENANT-A',
    tenantNm: '에프원소프트',
  },
  'tenant-a.local': {
    tenantId: 1,
    tenantCode: 'TENANT-A',
    tenantNm: '알파푸드',
  },
};

let issuedTenantSequence = 101;

function buildMockIssuedTenantCode() {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const seq = String(issuedTenantSequence).padStart(4, '0');
  issuedTenantSequence += 1;
  return `TENANT_${yy}${mm}${dd}${seq}`;
}

let platformMenus: PlatformMenuItem[] = [
  {
    menuId: 'PM-1',
    menuNm: '종합 대시보드',
    menuDc: 'HACCP 통합 대시보드',
    parentMenuId: null,
    menuOrdr: 1,
    menuUrl: '/dashboard',
    iconNm: 'Dashboard',
    useAt: 'Y',
    frstRegistPnttm: '2026-06-15T10:00:00.000Z',
    frstRegisterId: 'platform_admin',
    lastUpdtPnttm: '2026-06-15T10:00:00.000Z',
    lastUpdusrId: 'platform_admin',
    hasChildren: false,
  },
  {
    menuId: 'PM-2',
    menuNm: '기준정보',
    menuDc: '기준 정보 관리',
    parentMenuId: null,
    menuOrdr: 2,
    menuUrl: '/base',
    iconNm: 'Settings',
    useAt: 'Y',
    frstRegistPnttm: '2026-06-15T10:05:00.000Z',
    frstRegisterId: 'platform_admin',
    lastUpdtPnttm: '2026-06-15T10:05:00.000Z',
    lastUpdusrId: 'platform_admin',
    hasChildren: true,
  },
  {
    menuId: 'PM-2-1',
    menuNm: '공통코드 관리',
    menuDc: '공통코드 관리 페이지',
    parentMenuId: 'PM-2',
    menuOrdr: 1,
    menuUrl: '/basicinfo/cmmnCode',
    iconNm: 'Menu',
    useAt: 'Y',
    frstRegistPnttm: '2026-06-15T10:06:00.000Z',
    frstRegisterId: 'platform_admin',
    lastUpdtPnttm: '2026-06-15T10:06:00.000Z',
    lastUpdusrId: 'platform_admin',
    parentMenuNm: '기준정보',
  },
  {
    menuId: 'PM-2-2',
    menuNm: '품목 관리',
    menuDc: '품목 정보 관리',
    parentMenuId: 'PM-2',
    menuOrdr: 2,
    menuUrl: '/base/item',
    iconNm: 'Inventory',
    useAt: 'Y',
    frstRegistPnttm: '2026-06-15T10:07:00.000Z',
    frstRegisterId: 'platform_admin',
    lastUpdtPnttm: '2026-06-15T10:07:00.000Z',
    lastUpdusrId: 'platform_admin',
    parentMenuNm: '기준정보',
  },
  {
    menuId: 'PM-2-3',
    menuNm: '설비 관리',
    menuDc: '설비 정보 관리',
    parentMenuId: 'PM-2',
    menuOrdr: 3,
    menuUrl: '/base/equipment',
    iconNm: 'Build',
    useAt: 'Y',
    frstRegistPnttm: '2026-06-15T10:08:00.000Z',
    frstRegisterId: 'platform_admin',
    lastUpdtPnttm: '2026-06-15T10:08:00.000Z',
    lastUpdusrId: 'platform_admin',
    parentMenuNm: '기준정보',
  },
  {
    menuId: 'PM-3',
    menuNm: '생산기초관리',
    menuDc: '생산 기초 정보 관리',
    parentMenuId: null,
    menuOrdr: 3,
    menuUrl: '/prod',
    iconNm: 'Factory',
    useAt: 'Y',
    frstRegistPnttm: '2026-06-15T10:09:00.000Z',
    frstRegisterId: 'platform_admin',
    lastUpdtPnttm: '2026-06-15T10:09:00.000Z',
    lastUpdusrId: 'platform_admin',
    hasChildren: true,
  },
  {
    menuId: 'PM-3-1',
    menuNm: '공정 관리',
    menuDc: '공정 관리 페이지',
    parentMenuId: 'PM-3',
    menuOrdr: 1,
    menuUrl: '/base/process',
    iconNm: 'Category',
    useAt: 'Y',
    frstRegistPnttm: '2026-06-15T10:10:00.000Z',
    frstRegisterId: 'platform_admin',
    lastUpdtPnttm: '2026-06-15T10:10:00.000Z',
    lastUpdusrId: 'platform_admin',
    parentMenuNm: '생산기초관리',
  },
  {
    menuId: 'PM-4',
    menuNm: '생산관리',
    menuDc: '생산 공정 관리',
    parentMenuId: null,
    menuOrdr: 4,
    menuUrl: '/prod-mgmt',
    iconNm: 'Business',
    useAt: 'Y',
    frstRegistPnttm: '2026-06-15T10:11:00.000Z',
    frstRegisterId: 'platform_admin',
    lastUpdtPnttm: '2026-06-15T10:11:00.000Z',
    lastUpdusrId: 'platform_admin',
    hasChildren: false,
  },
  {
    menuId: 'PM-5',
    menuNm: '시스템 관리',
    menuDc: '시스템 관리 메뉴',
    parentMenuId: null,
    menuOrdr: 5,
    menuUrl: '/admin',
    iconNm: 'AdminPanelSettings',
    useAt: 'Y',
    frstRegistPnttm: '2026-06-15T10:12:00.000Z',
    frstRegisterId: 'platform_admin',
    lastUpdtPnttm: '2026-06-15T10:12:00.000Z',
    lastUpdusrId: 'platform_admin',
    hasChildren: true,
  },
  {
    menuId: 'PM-5-1',
    menuCode: 'MENU_MENU_MANAGEMENT',
    menuNm: '메뉴 관리',
    menuDc: '메뉴 관리 페이지',
    parentMenuId: 'PM-5',
    menuOrdr: 1,
    menuUrl: '/platform/menus',
    iconNm: 'Menu',
    useAt: 'Y',
    frstRegistPnttm: '2026-06-15T10:13:00.000Z',
    frstRegisterId: 'platform_admin',
    lastUpdtPnttm: '2026-06-15T10:13:00.000Z',
    lastUpdusrId: 'platform_admin',
    parentMenuNm: '시스템 관리',
  },
  {
    menuId: 'PM-5-2',
    menuCode: 'MENU_PLAN_MANAGEMENT',
    menuNm: '플랜 관리',
    menuDc: '플랜별 메뉴 매핑 관리',
    parentMenuId: 'PM-5',
    menuOrdr: 2,
    menuUrl: '/platform/plans',
    iconNm: 'Settings',
    useAt: 'Y',
    frstRegistPnttm: '2026-06-15T10:14:00.000Z',
    frstRegisterId: 'platform_admin',
    lastUpdtPnttm: '2026-06-15T10:14:00.000Z',
    lastUpdusrId: 'platform_admin',
    parentMenuNm: '시스템 관리',
  },
];

let users: UserItem[] = [
  {
    id: 'U-1',
    tenantCode: 'TENANT-A',
    name: '관리자A',
    email: 'admin.a@alpha.com',
    department: '품질관리팀',
    joinDate: '2024-03-02',
    roleCode: 'TENANT_ADMIN',
    roleCodes: ['TENANT_ADMIN'],
    role: 'TENANT_ADMIN',
    active: true,
  },
  {
    id: 'U-2',
    tenantCode: 'TENANT-A',
    name: '사용자A1',
    email: 'user.a1@alpha.com',
    department: '생산1팀',
    joinDate: '2025-01-06',
    retireDate: '2026-09-30',
    roleCode: 'TENANT_USER',
    roleCodes: ['TENANT_USER'],
    role: 'TENANT_USER',
    active: true,
  },
  {
    id: 'U-3',
    tenantCode: 'TENANT-B',
    name: '관리자B',
    email: 'admin.b@beta.com',
    department: '품질관리팀',
    roleCode: 'TENANT_ADMIN',
    roleCodes: ['TENANT_ADMIN'],
    role: 'TENANT_ADMIN',
    active: true,
  },
];

const accessibleMenuPathsByAuthorityCode: Record<AuthorityCode, string[]> = {
  PLATFORM_ADMIN: [
    '/dashboard',
    '/platform/onboarding',
    '/platform/plans',
    '/platform/menus',
    '/platform/roles',
    '/platform/role-menus',
    '/platform/login-history',
    '/platform/migrations',
  ],
  TENANT_ADMIN: ['/dashboard', '/users', '/documents', '/basicinfo/workday', '/docs/metal-detection'],
  TENANT_USER: ['/dashboard', '/documents', '/docs/metal-detection'],
};

// 목업 메뉴 이름. 없으면 사이드 메뉴에 경로가 그대로 보인다
const mockMenuNameByPath: Record<string, string> = {
  '/docs/metal-detection': '금속검출 모니터링',
};

let platformRoles: PlatformRoleItem[] = [
  {
    id: 'PR-1',
    code: 'PLATFORM_ADMIN',
    name: '플랫폼 관리자',
    description: '플랫폼 설정 및 운영 관리 권한',
    tenantCode: 'PLATFORM',
    active: true,
    updatedBy: 'platform_admin',
    updatedAt: '2026-06-15T09:00:00.000Z',
  },
  {
    id: 'PR-2',
    code: 'TENANT_ADMIN',
    name: '업체 관리자',
    description: '업체 운영 및 사용자 관리 권한',
    tenantCode: 'TENANT-A',
    active: true,
    updatedBy: 'platform_admin',
    updatedAt: '2026-06-15T09:20:00.000Z',
  },
  {
    id: 'PR-3',
    code: 'TENANT_USER',
    name: '업체 사용자',
    description: '일반 업무 처리 권한',
    tenantCode: 'TENANT-A',
    active: true,
    updatedBy: 'platform_admin',
    updatedAt: '2026-06-15T09:30:00.000Z',
  },
];

const roleMenuMappings: Record<AuthorityCode, string[]> = {
  PLATFORM_ADMIN: [
    'PM-1',
    'PM-2',
    'PM-2-1',
    'PM-2-2',
    'PM-2-3',
    'PM-3',
    'PM-3-1',
    'PM-4',
    'PM-5',
    'PM-5-1',
    'PM-5-2',
  ],
  TENANT_ADMIN: ['PM-1', 'PM-2', 'PM-2-1', 'PM-2-2', 'PM-2-3', 'PM-3'],
  TENANT_USER: ['PM-1', 'PM-3'],
};

const roleFeatureMappings: Record<
  AuthorityCode,
  Array<{
    featureCode: string;
    featureName: string;
    featureType: 'BOOLEAN' | 'LIMIT';
    enabled: boolean;
    limitValue: number | null;
  }>
> = {
  PLATFORM_ADMIN: [
    {
      featureCode: 'FEATURE_PLATFORM_ROLE_MGMT',
      featureName: 'Platform role management',
      featureType: 'BOOLEAN',
      enabled: true,
      limitValue: null,
    },
    {
      featureCode: 'FEATURE_TENANT_USER_MGMT',
      featureName: 'Tenant user management',
      featureType: 'BOOLEAN',
      enabled: true,
      limitValue: null,
    },
    {
      featureCode: 'LIMIT_USER_COUNT',
      featureName: 'Maximum users',
      featureType: 'LIMIT',
      enabled: true,
      limitValue: 200,
    },
  ],
  TENANT_ADMIN: [
    {
      featureCode: 'FEATURE_TENANT_USER_MGMT',
      featureName: 'Tenant user management',
      featureType: 'BOOLEAN',
      enabled: true,
      limitValue: null,
    },
    {
      featureCode: 'FEATURE_DOC_WORKFLOW',
      featureName: 'Document workflow',
      featureType: 'BOOLEAN',
      enabled: true,
      limitValue: null,
    },
    {
      featureCode: 'LIMIT_USER_COUNT',
      featureName: 'Maximum users',
      featureType: 'LIMIT',
      enabled: true,
      limitValue: 50,
    },
  ],
  TENANT_USER: [
    {
      featureCode: 'FEATURE_DOC_WORKFLOW',
      featureName: 'Document workflow',
      featureType: 'BOOLEAN',
      enabled: true,
      limitValue: null,
    },
  ],
};

function normalizeAuthorityCode(authorityCode: string): AuthorityCode {
  const normalized = authorityCode.trim().toUpperCase();

  if (normalized === 'PLATFORM_ADMIN') {
    return 'PLATFORM_ADMIN';
  }

  if (normalized === 'TENANT_ADMIN') {
    return 'TENANT_ADMIN';
  }

  return 'TENANT_USER';
}

let departments: DepartmentItem[] = [
  {
    id: 'D-1',
    tenantCode: 'TENANT-A',
    name: '생산관리부',
    parentId: null,
    parentName: null,
    sortOrder: 0,
    active: true,
    hasChildren: true,
    hasMembers: false,
  },
  {
    id: 'D-2',
    tenantCode: 'TENANT-A',
    name: '품질관리팀',
    parentId: 'D-1',
    parentName: '생산관리부',
    sortOrder: 10,
    active: true,
    hasChildren: false,
    hasMembers: false,
  },
  {
    id: 'D-3',
    tenantCode: 'TENANT-A',
    name: '생산1팀',
    parentId: 'D-1',
    parentName: '생산관리부',
    sortOrder: 20,
    active: true,
    hasChildren: false,
    hasMembers: false,
  },
  {
    id: 'D-4',
    tenantCode: 'TENANT-A',
    name: '경영지원부',
    parentId: null,
    parentName: null,
    sortOrder: 10,
    active: true,
    hasChildren: false,
    hasMembers: true,
  },
  {
    id: 'D-5',
    tenantCode: 'TENANT-B',
    name: '품질관리팀',
    parentId: null,
    parentName: null,
    sortOrder: 0,
    active: true,
    hasChildren: false,
    hasMembers: false,
  },
];

// mock 부서 미사용 전환 검사: 하위 부서, 배정 인원 순으로 막힌 이유를 돌려준다
function departmentDeactivateBlockReason(target: DepartmentItem): string | null {
  const hasChildren = departments.some(
    (d) => d.parentId === target.id && d.tenantCode === target.tenantCode,
  );
  if (hasChildren) return '하위 부서가 있어 미사용으로 변경할 수 없습니다.';
  if (target.hasMembers) return '배정된 인원이 있어 미사용으로 변경할 수 없습니다.';
  return null;
}

let documents: DocumentTemplate[] = [
  {
    id: 'DOC-1',
    tenantCode: 'TENANT-A',
    title: 'CCP 온도점검표',
    category: 'CCP',
    content: '가열공정 온도 점검 기준',
    status: 'ACTIVE',
    version: 2,
    updatedBy: '관리자A',
    updatedAt: '2026-06-10T10:00:00.000Z',
  },
  {
    id: 'DOC-2',
    tenantCode: 'TENANT-A',
    title: '세척 SOP',
    category: 'PRP',
    content: '설비 세척 절차서',
    status: 'DRAFT',
    version: 1,
    updatedBy: '사용자A1',
    updatedAt: '2026-06-10T11:00:00.000Z',
  },
  {
    id: 'DOC-3',
    tenantCode: 'TENANT-A',
    title: 'CCP-1B 생산공정 점검일지',
    category: 'CCP',
    content: '생산 라인 CCP 점검 항목',
    status: 'ACTIVE',
    version: 3,
    updatedBy: '노혜현',
    updatedAt: '2026-06-10T12:10:00.000Z',
  },
  {
    id: 'DOC-4',
    tenantCode: 'TENANT-A',
    title: '종합관리점검표(CCP-B)',
    category: 'CCP',
    content: 'CCP-B 종합점검 기준',
    status: 'ACTIVE',
    version: 2,
    updatedBy: '금도연',
    updatedAt: '2026-06-10T12:35:00.000Z',
  },
  {
    id: 'DOC-5',
    tenantCode: 'TENANT-A',
    title: '육가공공정 위생점검표',
    category: 'HACCP',
    content: '육가공 라인 위생 관리 기준',
    status: 'ACTIVE',
    version: 4,
    updatedBy: '고다성',
    updatedAt: '2026-06-10T13:05:00.000Z',
  },
  {
    id: 'DOC-6',
    tenantCode: 'TENANT-A',
    title: '일일 세척 및 소독일지',
    category: 'PRP',
    content: '설비 및 작업장 세척 기록',
    status: 'ACTIVE',
    version: 2,
    updatedBy: '노혜현',
    updatedAt: '2026-06-10T13:50:00.000Z',
  },
  {
    id: 'DOC-7',
    tenantCode: 'TENANT-A',
    title: '부적합품 관리대장',
    category: '품질',
    content: '부적합품 처리 및 재발방지 기록',
    status: 'ACTIVE',
    version: 5,
    updatedBy: '고다성',
    updatedAt: '2026-06-10T14:20:00.000Z',
  },
  {
    id: 'DOC-8',
    tenantCode: 'TENANT-A',
    title: '작업장 청소 점검표',
    category: 'HACCP',
    content: '작업장 구역별 청소 점검',
    status: 'ACTIVE',
    version: 2,
    updatedBy: '노혜현',
    updatedAt: '2026-06-10T14:45:00.000Z',
  },
  {
    id: 'DOC-9',
    tenantCode: 'TENANT-A',
    title: '일일업무보고(품질관리)',
    category: '기안서',
    content: '품질관리팀 일일 업무보고 양식',
    status: 'ACTIVE',
    version: 1,
    updatedBy: '한충열',
    updatedAt: '2026-06-10T15:05:00.000Z',
  },
  {
    id: 'DOC-10',
    tenantCode: 'TENANT-A',
    title: '주간 점검결과 보고서',
    category: '기타문서',
    content: '주간 점검 결과 요약 및 조치',
    status: 'DRAFT',
    version: 1,
    updatedBy: '김영화',
    updatedAt: '2026-06-10T15:25:00.000Z',
  },
  {
    id: 'DOC-11',
    tenantCode: 'TENANT-A',
    title: '구매처 위생 평가서',
    category: 'HA',
    content: '원부자재 구매처 위생 평가표',
    status: 'ACTIVE',
    version: 2,
    updatedBy: '송한진',
    updatedAt: '2026-06-10T15:50:00.000Z',
  },
  {
    id: 'DOC-12',
    tenantCode: 'TENANT-A',
    title: '월간 설비점검 계획서',
    category: '기타문서',
    content: '월간 설비 예방점검 계획',
    status: 'ACTIVE',
    version: 2,
    updatedBy: '전남일',
    updatedAt: '2026-06-10T16:10:00.000Z',
  },
  {
    id: 'DOC-13',
    tenantCode: 'TENANT-A',
    title: '이물혼입 대응 절차서',
    category: 'HACCP',
    content: '이물혼입 발생 시 조치 절차',
    status: 'ACTIVE',
    version: 3,
    updatedBy: '고다성',
    updatedAt: '2026-06-10T16:35:00.000Z',
  },
  {
    id: 'DOC-14',
    tenantCode: 'TENANT-A',
    title: '세금계산서 양식',
    category: '기안서',
    content: '세금계산서 발행 요청 양식',
    status: 'DRAFT',
    version: 1,
    updatedBy: '윤선기',
    updatedAt: '2026-06-10T17:00:00.000Z',
  },
  {
    id: 'DOC-15',
    tenantCode: 'TENANT-B',
    title: '입고검수 체크리스트',
    category: 'HACCP',
    content: '원재료 입고검수 항목',
    status: 'ACTIVE',
    version: 1,
    updatedBy: '관리자B',
    updatedAt: '2026-06-10T10:45:00.000Z',
  },
  {
    id: 'DOC-16',
    tenantCode: 'TENANT-B',
    title: 'CCP 가열공정 점검표',
    category: 'CCP',
    content: '가열공정 CCP 관리 기준',
    status: 'ACTIVE',
    version: 2,
    updatedBy: '관리자B',
    updatedAt: '2026-06-10T12:40:00.000Z',
  },
];

let histories: DocumentHistoryItem[] = [
  {
    id: 'H-1',
    tenantCode: 'TENANT-A',
    documentId: 'DOC-1',
    title: 'CCP 온도점검표',
    version: 1,
    changedBy: '관리자A',
    changedAt: '2026-06-09T10:00:00.000Z',
    summary: '초기 템플릿 등록',
  },
  {
    id: 'H-2',
    tenantCode: 'TENANT-A',
    documentId: 'DOC-1',
    title: 'CCP 온도점검표',
    version: 2,
    changedBy: '관리자A',
    changedAt: '2026-06-10T10:00:00.000Z',
    summary: '온도 허용 범위 문구 수정',
  },
  {
    id: 'H-3',
    tenantCode: 'TENANT-A',
    documentId: 'DOC-3',
    title: 'CCP-1B 생산공정 점검일지',
    version: 3,
    changedBy: '노혜현',
    changedAt: '2026-06-10T12:10:00.000Z',
    summary: '점검 항목 순서 및 라벨 정리',
  },
  {
    id: 'H-4',
    tenantCode: 'TENANT-A',
    documentId: 'DOC-5',
    title: '육가공공정 위생점검표',
    version: 4,
    changedBy: '고다성',
    changedAt: '2026-06-10T13:05:00.000Z',
    summary: '현장 사진 첨부 규칙 추가',
  },
  {
    id: 'H-5',
    tenantCode: 'TENANT-A',
    documentId: 'DOC-7',
    title: '부적합품 관리대장',
    version: 5,
    changedBy: '고다성',
    changedAt: '2026-06-10T14:20:00.000Z',
    summary: '재처리 항목 체크박스 추가',
  },
  {
    id: 'H-6',
    tenantCode: 'TENANT-A',
    documentId: 'DOC-9',
    title: '일일업무보고(품질관리)',
    version: 1,
    changedBy: '한충열',
    changedAt: '2026-06-10T15:05:00.000Z',
    summary: '신규 보고서 양식 등록',
  },
  {
    id: 'H-7',
    tenantCode: 'TENANT-A',
    documentId: 'DOC-13',
    title: '이물혼입 대응 절차서',
    version: 3,
    changedBy: '고다성',
    changedAt: '2026-06-10T16:35:00.000Z',
    summary: '긴급 연락 체계 표 업데이트',
  },
  {
    id: 'H-8',
    tenantCode: 'TENANT-B',
    documentId: 'DOC-16',
    title: 'CCP 가열공정 점검표',
    version: 2,
    changedBy: '관리자B',
    changedAt: '2026-06-10T12:40:00.000Z',
    summary: '허용 기준 오탈자 수정',
  },
];

function getTenantCodeFromHeader(request: Request): string {
  return request.headers.get('x-tenant-code') || 'TENANT-A';
}

function getRequiredTenantCodeFromHeader(request: Request): string | null {
  const tenantCode = request.headers.get('x-tenant-code')?.trim();
  return tenantCode ? tenantCode : null;
}

function tenantScoped<T extends { tenantCode: string }>(
  list: T[],
  tenantCode: string,
): T[] {
  return list.filter((item) => item.tenantCode === tenantCode);
}

function resolveOnboardingStatus(
  userCount: number,
  departmentCount: number,
): OnboardingStatus {
  if (userCount >= 1 && departmentCount >= 1) {
    return 'COMPLETED';
  }

  if (userCount === 0 && departmentCount === 0) {
    return 'NOT_STARTED';
  }

  return 'IN_PROGRESS';
}

const attachmentStore = {
  items: [
    {
      attachmentId: 1,
      originalFileName: 'sample.pdf',
      contentType: 'application/pdf',
      fileSize: 1234,
      uploadStatus: 'COMPLETED',
      previewableYn: 'Y',
    },
  ],
};

// ponytail: PUT이 통째로 교체하는 메모리 저장소. 테스트 간 공유되므로 성공 저장 테스트를 추가하면 초기화 필요
let commonCodeStore: CommonCodeData = {
  groups: [
    { groupCode: 'WF_FORM_CYCLE', groupName: '기안양식 등록주기', groupDesc: '업무 등록주기', parentGroupCode: '' },
    { groupCode: 'ITEM_UNIT', groupName: '품목 단위', groupDesc: '품목 수량 단위', parentGroupCode: 'ITEM' },
    { groupCode: 'ITEM_TYPE', groupName: '품목 계정', groupDesc: '품목 계정 구분', parentGroupCode: 'ITEM' },
    { groupCode: 'WORKDAY_TYPE', groupName: '업무일 유형', groupDesc: '업무일 관리 날짜 유형', parentGroupCode: '' },
    { groupCode: 'EXPIRY_STATUS', groupName: '소비기한 기준', groupDesc: '소비기한 계산 단위', parentGroupCode: '' },
    { groupCode: 'EXPIRY_CALC_RULE', groupName: '소비기한 계산 방식', groupDesc: '작업지시 소비기한 자동 계산 방식', parentGroupCode: '' },
    { groupCode: 'ITEM', groupName: '품목', groupDesc: '품목 관련 코드 묶음', parentGroupCode: '' },
    { groupCode: 'EDITOR_COMBO', groupName: '에디터 콤보박스', groupDesc: '에디터 콤보박스 종류', parentGroupCode: '' },
    { groupCode: 'EDITOR_COMBO_ITEM', groupName: '에디터 콤보 하위목록', groupDesc: '에디터 콤보박스 선택지', parentGroupCode: 'EDITOR_COMBO' },
    { groupCode: 'COMBO_OK_NG', groupName: '적합여부', groupDesc: '', parentGroupCode: 'EDITOR_COMBO' },
    { groupCode: 'COMBO_OX', groupName: 'O/X', groupDesc: '', parentGroupCode: 'EDITOR_COMBO' },
    { groupCode: 'EDITOR_RADIO', groupName: '에디터 라디오버튼', groupDesc: '에디터 라디오버튼 종류', parentGroupCode: '' },
    { groupCode: 'EDITOR_RADIO_ITEM', groupName: '에디터 라디오 하위목록', groupDesc: '에디터 라디오버튼 선택지', parentGroupCode: 'EDITOR_RADIO' },
  ],
  details: [
    { groupCode: 'WF_FORM_CYCLE', code: 'DAY', codeName: '일', parentCodeName: '', useAt: true, sortOrder: 10, codeDesc: '' },
    { groupCode: 'WF_FORM_CYCLE', code: 'WEEK', codeName: '주', parentCodeName: '', useAt: true, sortOrder: 20, codeDesc: '' },
    { groupCode: 'WF_FORM_CYCLE', code: 'MONTH', codeName: '월', parentCodeName: '', useAt: true, sortOrder: 30, codeDesc: '' },
    { groupCode: 'WF_FORM_CYCLE', code: 'QUARTER', codeName: '분기', parentCodeName: '', useAt: true, sortOrder: 40, codeDesc: '' },
    { groupCode: 'WF_FORM_CYCLE', code: 'HALF', codeName: '반기', parentCodeName: '', useAt: true, sortOrder: 50, codeDesc: '' },
    { groupCode: 'WF_FORM_CYCLE', code: 'YEAR', codeName: '연간', parentCodeName: '', useAt: true, sortOrder: 60, codeDesc: '' },
    { groupCode: 'WF_FORM_CYCLE', code: 'ANYTIME', codeName: '수시', parentCodeName: '', useAt: true, sortOrder: 70, codeDesc: '' },

    { groupCode: 'ITEM_UNIT', code: 'KG', codeName: 'kg', parentCode: 'WEIGHT', parentCodeName: '중량형', useAt: true, sortOrder: 10, codeDesc: '킬로그램' },
    { groupCode: 'ITEM_UNIT', code: 'G', codeName: 'g', parentCodeName: '', useAt: true, sortOrder: 20, codeDesc: '그램' },
    { groupCode: 'ITEM_UNIT', code: 'TON', codeName: '톤', parentCodeName: '', useAt: true, sortOrder: 30, codeDesc: '톤' },
    { groupCode: 'ITEM_UNIT', code: 'L', codeName: 'L', parentCodeName: '', useAt: true, sortOrder: 40, codeDesc: '리터' },
    { groupCode: 'ITEM_UNIT', code: 'ML', codeName: 'mL', parentCodeName: '', useAt: true, sortOrder: 50, codeDesc: '밀리리터' },
    { groupCode: 'ITEM_UNIT', code: 'EA', codeName: '개', parentCodeName: '', useAt: true, sortOrder: 60, codeDesc: '개수' },
    { groupCode: 'ITEM_UNIT', code: 'BOX', codeName: '박스', parentCodeName: '', useAt: true, sortOrder: 70, codeDesc: '박스' },
    { groupCode: 'ITEM_UNIT', code: 'PACK', codeName: '팩', parentCodeName: '', useAt: true, sortOrder: 80, codeDesc: '팩' },
    { groupCode: 'ITEM_UNIT', code: 'BAG', codeName: '봉', parentCodeName: '', useAt: true, sortOrder: 90, codeDesc: '봉지' },
    { groupCode: 'ITEM_UNIT', code: 'CAN', codeName: '캔', parentCodeName: '', useAt: true, sortOrder: 100, codeDesc: '캔' },
    { groupCode: 'ITEM_UNIT', code: 'BTL', codeName: '병', parentCodeName: '', useAt: true, sortOrder: 110, codeDesc: '병' },

    { groupCode: 'ITEM_TYPE', code: 'PRODUCT', codeName: '제품', parentCodeName: '', useAt: true, sortOrder: 10, codeDesc: '자사 제조 완제품' },
    { groupCode: 'ITEM_TYPE', code: 'SEMI', codeName: '반제품', parentCodeName: '', useAt: true, sortOrder: 20, codeDesc: '제조 공정 중간 산출물' },
    { groupCode: 'ITEM_TYPE', code: 'GOODS', codeName: '상품', parentCodeName: '', useAt: true, sortOrder: 30, codeDesc: '매입 후 그대로 판매' },
    { groupCode: 'ITEM_TYPE', code: 'RAW', codeName: '원재료', parentCodeName: '', useAt: true, sortOrder: 40, codeDesc: '제조 투입 주원료' },
    { groupCode: 'ITEM_TYPE', code: 'SUB', codeName: '부재료', parentCodeName: '', useAt: true, sortOrder: 50, codeDesc: '포장재·첨가 부재료' },
    { groupCode: 'ITEM_TYPE', code: 'SUPPLY', codeName: '소모품', parentCodeName: '', useAt: true, sortOrder: 60, codeDesc: '소모성 자재' },

    { groupCode: 'WORKDAY_TYPE', code: 'WORK', codeName: '근무일', parentCodeName: '', useAt: true, sortOrder: 10, codeDesc: '' },
    { groupCode: 'WORKDAY_TYPE', code: 'PUBLIC_HOLIDAY', codeName: '공휴일', parentCodeName: '', useAt: true, sortOrder: 20, codeDesc: '' },
    { groupCode: 'WORKDAY_TYPE', code: 'COMPANY_HOLIDAY', codeName: '회사 휴일', parentCodeName: '', useAt: true, sortOrder: 30, codeDesc: '' },
    { groupCode: 'WORKDAY_TYPE', code: 'SUBSTITUTE_HOLIDAY', codeName: '대체 휴일', parentCodeName: '', useAt: true, sortOrder: 40, codeDesc: '' },
    { groupCode: 'WORKDAY_TYPE', code: 'SPECIAL_WORK', codeName: '특근일', parentCodeName: '', useAt: true, sortOrder: 50, codeDesc: '' },

    { groupCode: 'EXPIRY_STATUS', code: 'NONE', codeName: '없음', parentCodeName: '', useAt: true, sortOrder: 10, codeDesc: '' },
    { groupCode: 'EXPIRY_STATUS', code: 'DAY', codeName: '일', parentCodeName: '', useAt: true, sortOrder: 20, codeDesc: '' },
    { groupCode: 'EXPIRY_STATUS', code: 'MONTH', codeName: '개월', parentCodeName: '', useAt: true, sortOrder: 30, codeDesc: '' },
    { groupCode: 'EXPIRY_STATUS', code: 'YEAR', codeName: '년', parentCodeName: '', useAt: true, sortOrder: 40, codeDesc: '' },

    { groupCode: 'EXPIRY_CALC_RULE', code: 'MINUS_ONE_DAY', codeName: '1일 빼기', parentCodeName: '', useAt: false, sortOrder: 10, codeDesc: '사용 시 생산계획일 + 기간에서 하루를 뺀다 (예: 2026-12-11 + 1년 = 2027-12-10)' },

    { groupCode: 'ITEM', code: 'WEIGHT', codeName: '중량형', parentCodeName: '', useAt: true, sortOrder: 10, codeDesc: '' },
    { groupCode: 'ITEM', code: 'COUNT', codeName: '수량형', parentCodeName: '', useAt: true, sortOrder: 20, codeDesc: '' },

    { groupCode: 'EDITOR_COMBO', code: 'OK_NG', codeName: '적합부적합', parentCodeName: '', useAt: true, sortOrder: 10, codeDesc: '' },
    { groupCode: 'EDITOR_COMBO', code: 'USE_YN', codeName: '사용미사용', parentCodeName: '', useAt: true, sortOrder: 20, codeDesc: '' },

    { groupCode: 'EDITOR_COMBO_ITEM', code: 'code01', codeName: '적합', parentCode: 'OK_NG', parentCodeName: '적합부적합', useAt: true, sortOrder: 10, codeDesc: '' },
    { groupCode: 'EDITOR_COMBO_ITEM', code: 'code02', codeName: '부적합', parentCode: 'OK_NG', parentCodeName: '적합부적합', useAt: true, sortOrder: 20, codeDesc: '' },
    { groupCode: 'EDITOR_COMBO_ITEM', code: 'code03', codeName: '사용', parentCode: 'USE_YN', parentCodeName: '사용미사용', useAt: true, sortOrder: 30, codeDesc: '' },
    { groupCode: 'EDITOR_COMBO_ITEM', code: 'code04', codeName: '미사용', parentCode: 'USE_YN', parentCodeName: '사용미사용', useAt: true, sortOrder: 40, codeDesc: '' },

    { groupCode: 'EDITOR_RADIO', code: 'YES_NO', codeName: '예아니오', parentCodeName: '', useAt: true, sortOrder: 10, codeDesc: '' },
    { groupCode: 'EDITOR_RADIO', code: 'OK_NG', codeName: '적합부적합', parentCodeName: '', useAt: true, sortOrder: 20, codeDesc: '' },

    { groupCode: 'EDITOR_RADIO_ITEM', code: 'radio01', codeName: '예', parentCode: 'YES_NO', parentCodeName: '예아니오', useAt: true, sortOrder: 10, codeDesc: '' },
    { groupCode: 'EDITOR_RADIO_ITEM', code: 'radio02', codeName: '아니오', parentCode: 'YES_NO', parentCodeName: '예아니오', useAt: true, sortOrder: 20, codeDesc: '' },
    { groupCode: 'EDITOR_RADIO_ITEM', code: 'radio03', codeName: '적합', parentCode: 'OK_NG', parentCodeName: '적합부적합', useAt: true, sortOrder: 30, codeDesc: '' },
    { groupCode: 'EDITOR_RADIO_ITEM', code: 'radio04', codeName: '부적합', parentCode: 'OK_NG', parentCodeName: '적합부적합', useAt: true, sortOrder: 40, codeDesc: '' },
  ],
};

// ponytail: 2026, 2027 공휴일만 하드코딩. 실제는 백엔드가 공공API(특일정보)로 채움
const mockPublicHolidays: Record<string, string> = {
  '2026-01-01': '신정',
  '2026-02-16': '설날 연휴',
  '2026-02-17': '설날',
  '2026-02-18': '설날 연휴',
  '2026-03-01': '삼일절',
  '2026-03-02': '대체공휴일(삼일절)',
  '2026-05-05': '어린이날',
  '2026-05-24': '부처님오신날',
  '2026-05-25': '대체공휴일(부처님오신날)',
  '2026-06-06': '현충일',
  '2026-08-15': '광복절',
  '2026-08-17': '대체공휴일(광복절)',
  '2026-09-24': '추석 연휴',
  '2026-09-25': '추석',
  '2026-09-26': '추석 연휴',
  '2026-10-03': '개천절',
  '2026-10-05': '대체공휴일(개천절)',
  '2026-10-09': '한글날',
  '2026-12-25': '성탄절',
  '2027-01-01': '신정',
  '2027-02-06': '설날 연휴',
  '2027-02-07': '설날',
  '2027-02-08': '설날 연휴',
  '2027-02-09': '대체공휴일(설날)',
  '2027-03-01': '삼일절',
  '2027-05-05': '어린이날',
  '2027-05-13': '부처님오신날',
  '2027-06-06': '현충일',
  '2027-08-15': '광복절',
  '2027-08-16': '대체공휴일(광복절)',
  '2027-09-14': '추석 연휴',
  '2027-09-15': '추석',
  '2027-09-16': '추석 연휴',
  '2027-10-03': '개천절',
  '2027-10-04': '대체공휴일(개천절)',
  '2027-10-09': '한글날',
  '2027-10-11': '대체공휴일(한글날)',
  '2027-12-25': '성탄절',
  '2027-12-27': '대체공휴일(성탄절)',
};

// ponytail: 테넌트 구분 없이 연도별 메모리 저장 (새로고침 시 초기화)
const workdayStore = new Map<number, WorkdayItem[]>();

function buildMockWorkdays(
    year: number,
    weeklyOffDays: number[],
    includePublicHolidays: boolean,
): WorkdayItem[] {
  const items: WorkdayItem[] = [];

  // 휴무요일 휴일명: 목 공통코드 WORKDAY_TYPE/COMPANY_HOLIDAY 코드명 (없으면 빈 값)
  const companyHolidayName =
      commonCodeStore.details.find(
          (detail) => detail.groupCode === 'WORKDAY_TYPE' && detail.code === 'COMPANY_HOLIDAY' && detail.useAt,
      )?.codeName ?? '';

  for (const date = new Date(year, 0, 1); date.getFullYear() === year; date.setDate(date.getDate() + 1)) {
    const workdayDate = `${year}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const holidayName = includePublicHolidays ? mockPublicHolidays[workdayDate] : undefined;
    if (holidayName) {
      items.push({
        workdayDate,
        dayType: holidayName.startsWith('대체') ? 'SUBSTITUTE_HOLIDAY' : 'PUBLIC_HOLIDAY',
        dayName: holidayName,
        memo: '',
        source: 'API',
      });
    } else {
      const isOffDay = weeklyOffDays.includes(date.getDay());
      items.push({
        workdayDate,
        dayType: isOffDay ? 'COMPANY_HOLIDAY' : 'WORK',
        dayName: isOffDay ? companyHolidayName : '',
        memo: '',
        source: 'PATTERN',
      });
    }
  }
  return items;
}

// 금속검출 모니터링 목업: 검출기 2대, 검출기+일자별 기록은 처음 조회할 때 2건씩 만들어 둔다
const METAL_DETECTORS = [
  { id: 'MD-01', name: '금속검출기(소포장)' },
  { id: 'MD-02', name: '금속검출기(대포장)' },
];
const metalDetectionStore = new Map<string, MetalDetectionRecord[]>();

// 용도: 검출기+일자 목업 기록을 꺼내고, 없으면 기본 2건을 만든다
function getMetalDetectionRecords(detectorId: string, date: string): MetalDetectionRecord[] {
  const key = `${detectorId}-${date}`;
  const saved = metalDetectionStore.get(key);
  if (saved) return saved;
  const base = {
    approvalStatus: '미작성',
    itemName: '참간장소스(인쇄)-메이플푸드',
    feResult: 'O',
    susResult: 'O',
    productResult: 'X',
    feProductResult: 'O',
    susProductResult: 'O',
    remark: '',
    deviation: '',
    correctiveAction: '',
    checker: '',
  };
  const created: MetalDetectionRecord[] = [
    { ...base, id: `${key}-1`, passTime: '14:58:57', firstPassTime: '14:59:42', lastPassTime: '16:08:26', detected: '무' },
    { ...base, id: `${key}-2`, passTime: '16:08:51', firstPassTime: '', lastPassTime: '', detected: '' },
  ];
  metalDetectionStore.set(key, created);
  return created;
}

export const handlers = [
  http.post('/api/auth/login', async ({ request }) => {
    const payload = (await request.json()) as {
      tenantCode?: string;
      userId?: string;
      password?: string;
    };

    if (!payload.tenantCode || !payload.userId || !payload.password) {
      return HttpResponse.json(
        { message: '입력값이 올바르지 않습니다.' },
        { status: 400 },
      );
    }

    if (payload.password !== 'Passw0rd!') {
      return HttpResponse.json(
        { message: '로그인 정보가 올바르지 않습니다.' },
        { status: 401 },
      );
    }

    const normalizedUserId = payload.userId.trim().toLowerCase();
    const role = roleByUserId[normalizedUserId] ?? 'TENANT_USER';
    const userCount = tenantScoped(users, payload.tenantCode).length;
    const departmentCount = tenantScoped(
      departments,
      payload.tenantCode,
    ).length;
    const onboardingStatus = resolveOnboardingStatus(
      userCount,
      departmentCount,
    );

    return HttpResponse.json({
      tenantCode: payload.tenantCode,
      userId: payload.userId,
      role,
      accessToken: `token-${payload.tenantCode}-${payload.userId}`,
      onboardingRequired: onboardingStatus !== 'COMPLETED',
      onboardingStatus,
    });
  }),

  http.get('/api/v1/platform-admin/tenants/numbers/:tenantNo', ({ params }) => {
    const tenant = tenants.find(
        (item) => item.tenantNo === String(params.tenantNo),
    );
    if (!tenant) {
      return HttpResponse.json({
        resultCode: 600,
        resultMessage: '처리할 수 없는 상태입니다.',
        result: {
          errorCode: 'TENANT_NOT_FOUND',
          errorMessage: '테넌트를 찾을 수 없습니다.',
        },
      });
    }

    return HttpResponse.json({
      resultCode: 200,
      resultMessage: '성공했습니다.',
      result: {
        tenantNo: tenant.tenantNo,
        tenantNm: tenant.companyName,
        logoImage: '',
      },
    });
  }),

  http.post('/api/auth/login-jwt', async ({ request }) => {
    const payload = (await request.json()) as {
      id?: string;
      password?: string;
      tenantCode?: string;
      factoryCode?: string;
      tenantNo?: string;
    };

    if (!payload.id || !payload.password) {
      return HttpResponse.json(
        { message: '입력값이 올바르지 않습니다.' },
        { status: 400 },
      );
    }

    if (payload.password !== 'Passw0rd!') {
      return HttpResponse.json(
        { message: '로그인 정보가 올바르지 않습니다.' },
        { status: 401 },
      );
    }

    const normalizedUserId = payload.id.trim().toLowerCase();
    const role = roleByUserId[normalizedUserId] ?? 'TENANT_USER';
    // 변경 -> 업체번호가 있으면 목 테넌트 목록에서 업체번호로 먼저 찾음
    const tenantCode =
        tenants.find((tenant) => tenant.tenantNo === payload.tenantNo)
            ?.tenantCode ||
        payload.tenantCode ||
        payload.factoryCode ||
        'TENANT-A';
    const userCount = tenantScoped(users, tenantCode).length;
    const departmentCount = tenantScoped(departments, tenantCode).length;
    const onboardingStatus = resolveOnboardingStatus(
      userCount,
      departmentCount,
    );

    return HttpResponse.json({
      resultCode: '200',
      jToken: `token-PLATFORM-${payload.id}`,
      refreshToken: `refresh-PLATFORM-${payload.id}`,
      loginHistoryId: Date.now(),
      onboardingRequired: onboardingStatus !== 'COMPLETED',
      onboardingStatus,
      resultVO: {
        factoryCode: 'PLATFORM',
        id: payload.id,
        name: normalizedUserId === 'platform_admin' ? '플랫폼관리자' : '홍길동',
        groupNm: role === 'PLATFORM_ADMIN' ? 'ROLE_ADMIN' : 'ROLE_USER',
      },
    });
  }),

  http.post('/api/auth/login-jwt/admin', async ({ request }) => {
    const payload = (await request.json()) as {
      id?: string;
      password?: string;
    };

    if (!payload.id || !payload.password) {
      return HttpResponse.json(
        { message: '입력값이 올바르지 않습니다.' },
        { status: 400 },
      );
    }

    if (payload.password !== 'Passw0rd!') {
      return HttpResponse.json(
        { message: '로그인 정보가 올바르지 않습니다.' },
        { status: 401 },
      );
    }

    const normalizedUserId = payload.id.trim().toLowerCase();
    const role = roleByUserId[normalizedUserId] ?? 'TENANT_USER';

    if (role !== 'PLATFORM_ADMIN') {
      return HttpResponse.json(
        { message: '플랫폼 관리자 계정만 로그인할 수 있습니다.' },
        { status: 403 },
      );
    }

    return HttpResponse.json({
      resultCode: '200',
      jToken: `admin-token-PLATFORM-${payload.id}`,
      refreshToken: `admin-refresh-PLATFORM-${payload.id}`,
      loginHistoryId: Date.now(),
      resultVO: {
        factoryCode: 'PLATFORM',
        id: payload.id,
        name: '플랫폼관리자',
        groupNm: 'ROLE_ADMIN',
      },
    });
  }),

  http.get('/api/tenants/:domain', ({ params }) => {
    const domain = String(params.domain ?? '')
      .trim()
      .toLowerCase();

    const tenant = tenantByDomain[domain];
    if (!tenant) {
      return HttpResponse.json(
        { resultCode: 404, resultMessage: 'NOT_FOUND' },
        { status: 404 },
      );
    }

    return HttpResponse.json({
      resultCode: 200,
      resultMessage: '성공했습니다.',
      result: {
        tenantId: tenant.tenantId,
        tenantCode: tenant.tenantCode,
        tenantNm: tenant.tenantNm,
        logoImage: tenant.logoImage,
        onboardingStatus: 'COMPLETED',
        useAt: 'Y',
      },
    });
  }),

  http.post('/api/auth/refresh', async ({ request }) => {
    const payload = (await request.json()) as {
      refreshToken?: string;
    };

    if (!payload.refreshToken) {
      return HttpResponse.json(
        { resultCode: '401', resultMessage: '리프레쉬 토큰이 없습니다.' },
        { status: 401 },
      );
    }

    return HttpResponse.json({
      resultCode: '200',
      jToken: `refreshed-${payload.refreshToken}`,
    });
  }),

  http.post('/api/auth/logout', async () => {
    return HttpResponse.json({
      resultCode: '200',
      resultMessage: '성공',
    });
  }),

  http.get('/api/v1/platform-admin/migrations', () =>
      HttpResponse.json({
        resultCode: 200,
        result: {
          migrations: [
            {
              migrationId: '20261101_01_sample.sql',
              appliedCount: 1,
              failedCount: 0,
              pendingCount: 1,
              blockedCount: 0,
              runnable: true,
            },
          ],
        },
      }),
  ),

  http.get('/api/v1/platform-admin/migrations/:migrationId', ({ params }) =>
      HttpResponse.json({
        resultCode: 200,
        result: {
          migrationId: String(params.migrationId),
          sql: 'ALTER TABLE public.tb_sample ADD COLUMN IF NOT EXISTS sample_dc TEXT;',
          databases: [
            {
              dbName: 'haccp_cloud_central',
              status: 'APPLIED',
              appliedAt: '2026-11-01 10:00:00',
              appliedBy: 'platform_admin',
            },
            { dbName: 'tenant_acme', status: 'PENDING' },
          ],
        },
      }),
  ),

  http.post('/api/v1/platform-admin/migrations/:migrationId/apply', () =>
      HttpResponse.json({
        resultCode: 200,
        result: {
          results: [
            { dbName: 'haccp_cloud_central', result: 'SKIPPED' },
            { dbName: 'tenant_acme', result: 'SUCCESS' },
          ],
        },
      }),
  ),

  http.get('/api/v1/platform-admin/login-history', ({ request }) => {
    const url = new URL(request.url);
    const pageIndex = Number(url.searchParams.get('pageIndex') ?? '1');
    const pageSize = Number(url.searchParams.get('pageSize') ?? '10');
    const factoryCode = url.searchParams.get('factoryCode') ?? '';
    const searchUserId =
      url.searchParams.get('searchUserId')?.toLowerCase() ?? '';
    const searchLoginResult = url.searchParams.get('searchLoginResult') ?? '';

    const base = [
      {
        loginHistoryId: 120,
        factoryCode: 'PLATFORM',
        userId: 'platform_admin',
        userName: '플랫폼관리자',
        loginDt: '2026-06-12 09:40:00',
        loginIp: '127.0.0.1',
        loginType: 'JWT_ADMIN',
        loginResult: 'Y',
        logoutDt: '2026-06-12 10:15:00',
      },
      {
        loginHistoryId: 119,
        factoryCode: 'TENANT-A',
        userId: 'tenant_admin',
        userName: '업체관리자',
        loginDt: '2026-06-12 09:05:00',
        loginIp: '127.0.0.1',
        loginType: 'JWT',
        loginResult: 'Y',
        logoutDt: '',
      },
      {
        loginHistoryId: 118,
        factoryCode: 'TENANT-A',
        userId: 'tenant_admin',
        userName: '업체관리자',
        loginDt: '2026-06-12 08:59:00',
        loginIp: '127.0.0.1',
        loginType: 'JWT',
        loginResult: 'N',
        failReason: '아이디 또는 비밀번호가 일치하지 않습니다',
        logoutDt: '',
      },
    ];

    const filtered = base.filter((row) => {
      const factoryMatches = factoryCode
        ? row.factoryCode === factoryCode
        : true;
      const userMatches = searchUserId
        ? row.userId.toLowerCase().includes(searchUserId)
        : true;
      const resultMatches = searchLoginResult
        ? row.loginResult === searchLoginResult
        : true;

      return factoryMatches && userMatches && resultMatches;
    });

    const offset = Math.max(0, (pageIndex - 1) * pageSize);
    const loginHistoryList = filtered.slice(offset, offset + pageSize);

    return HttpResponse.json({
      resultCode: 0,
      resultMessage: 'OK',
      result: {
        loginHistoryList,
        totalCount: filtered.length,
      },
    });
  }),

  http.get('/api/v1/platform-admin/login-history/list', ({ request }) => {
    const url = new URL(request.url);
    const pageIndex = Number(url.searchParams.get('pageIndex') ?? '1');
    const pageSize = Number(url.searchParams.get('pageSize') ?? '10');
    const factoryCode = url.searchParams.get('factoryCode') ?? '';
    const searchUserId =
      url.searchParams.get('searchUserId')?.toLowerCase() ?? '';
    const searchLoginResult = url.searchParams.get('searchLoginResult') ?? '';

    const base = [
      {
        loginHistoryId: 120,
        factoryCode: 'PLATFORM',
        userId: 'platform_admin',
        userName: '플랫폼관리자',
        loginDt: '2026-06-12 09:40:00',
        loginIp: '127.0.0.1',
        loginType: 'JWT_ADMIN',
        loginResult: 'Y',
        logoutDt: '2026-06-12 10:15:00',
      },
      {
        loginHistoryId: 119,
        factoryCode: 'TENANT-A',
        userId: 'tenant_admin',
        userName: '업체관리자',
        loginDt: '2026-06-12 09:05:00',
        loginIp: '127.0.0.1',
        loginType: 'JWT',
        loginResult: 'Y',
        logoutDt: '',
      },
      {
        loginHistoryId: 118,
        factoryCode: 'TENANT-B',
        userId: 'tenant_admin',
        userName: '업체관리자',
        loginDt: '2026-06-12 08:59:00',
        loginIp: '127.0.0.1',
        loginType: 'JWT',
        loginResult: 'N',
        failReason: '아이디 또는 비밀번호가 일치하지 않습니다',
        logoutDt: '',
      },
    ];

    const filtered = base.filter((row) => {
      const factoryMatches = factoryCode
        ? row.factoryCode === factoryCode
        : true;
      const userMatches = searchUserId
        ? row.userId.toLowerCase().includes(searchUserId)
        : true;
      const resultMatches = searchLoginResult
        ? row.loginResult === searchLoginResult
        : true;

      return factoryMatches && userMatches && resultMatches;
    });

    const offset = Math.max(0, (pageIndex - 1) * pageSize);
    const loginHistoryList = filtered.slice(offset, offset + pageSize);

    return HttpResponse.json({
      resultCode: 0,
      resultMessage: 'OK',
      result: {
        loginHistoryList,
        totalCount: filtered.length,
      },
    });
  }),

  http.post('/api/tenants', async ({ request }) => {
    const payload = (await request.json()) as {
      tenantCode?: string;
      companyName?: string;
      adminName?: string;
      adminEmail?: string;
    };

    if (!payload.tenantCode || !payload.companyName) {
      return HttpResponse.json(
        { message: '입력값이 올바르지 않습니다.' },
        { status: 400 },
      );
    }

    const duplicated = tenants.some(
      (item) => item.tenantCode === payload.tenantCode,
    );
    if (duplicated) {
      return HttpResponse.json(
        { message: '중복된 업체 코드입니다.' },
        { status: 409 },
      );
    }

    const created = {
      tenantCode: payload.tenantCode,
      companyName: payload.companyName,
      businessRegistrationNumber: '',
      createdAt: new Date().toISOString(),
    };
    tenants = [created, ...tenants];
    return HttpResponse.json(created, { status: 201 });
  }),

  http.post('/api/tenants/issue-code', async ({ request }) => {
    const payload = (await request.json()) as {
      companyName?: string;
      businessRegistrationNumber?: string;
      corporateNumber?: string;
      representativeName?: string;
      businessType?: string;
      businessCategory?: string;
      address?: string;
      phoneNumber?: string;
      registrationDate?: string;
      adminName?: string;
      adminEmail?: string;
    };

    const companyName = payload.companyName?.trim() ?? '';
    const businessRegistrationNumber =
      payload.businessRegistrationNumber?.trim() ?? '';
    const corporateNumber = payload.corporateNumber?.trim() ?? '';
    const businessType = payload.businessType?.trim() ?? '';
    const businessCategory = payload.businessCategory?.trim() ?? '';
    const adminName = payload.adminName?.trim() ?? '';
    const adminEmail = payload.adminEmail?.trim() ?? '';

    if (
      !companyName ||
      !businessRegistrationNumber ||
      !corporateNumber ||
      !businessType ||
      !businessCategory ||
      !adminName ||
      !adminEmail
    ) {
      return HttpResponse.json(
        { message: '입력값이 올바르지 않습니다.' },
        { status: 400 },
      );
    }

    const duplicated = tenants.some(
      (item) => item.businessRegistrationNumber === businessRegistrationNumber,
    );
    if (duplicated) {
      return HttpResponse.json(
        {
          code: 'DUPLICATE_BRN',
          message: '이미 등록된 사업자번호입니다.',
        },
        { status: 409 },
      );
    }

    const tenantCode = buildMockIssuedTenantCode();

    const created: TenantItem = {
      tenantCode,
      tenantNo: String(100000 + Math.floor(Math.random() * 900000)),
      companyName,
      businessRegistrationNumber,
      createdAt: new Date().toISOString(),
    };

    tenants = [created, ...tenants];

    return HttpResponse.json(
      {
        ...created,
        adminEmail,
        mailDispatchStatus: 'QUEUED',
      },
      { status: 201 },
    );
  }),

  http.get('/api/tenants/samples', () => {
    return HttpResponse.json(sampleTenants);
  }),

  http.get(/.*\/api\/first-login-setup\/status$/, ({ request }) => {
    const tenantCode = getRequiredTenantCodeFromHeader(request);

    if (!tenantCode) {
      return HttpResponse.json(
        { message: 'x-tenant-code header is required.' },
        { status: 400 },
      );
    }

    const userCount = tenantScoped(users, tenantCode).length;
    const departmentCount = tenantScoped(departments, tenantCode).length;
    const onboardingStatus = resolveOnboardingStatus(
      userCount,
      departmentCount,
    );

    return HttpResponse.json({
      tenantCode,
      userCount,
      departmentCount,
      onboardingRequired: onboardingStatus !== 'COMPLETED',
      onboardingStatus,
    });
  }),

  http.post(/.*\/api\/first-login-setup\/complete$/, ({ request }) => {
    const tenantCode = getRequiredTenantCodeFromHeader(request);

    if (!tenantCode) {
      return HttpResponse.json(
        { message: 'x-tenant-code header is required.' },
        { status: 400 },
      );
    }

    const userCount = tenantScoped(users, tenantCode).length;
    const departmentCount = tenantScoped(departments, tenantCode).length;

    if (userCount < 1 || departmentCount < 1) {
      return HttpResponse.json(
        { message: '사용자 1명 이상, 부서 1개 이상이 필요합니다.' },
        { status: 422 },
      );
    }

    return HttpResponse.json({
      tenantCode,
      userCount,
      departmentCount,
      onboardingRequired: false,
      onboardingStatus: 'COMPLETED',
    });
  }),

  http.get(/.*\/api\/v1\/users$/, ({ request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    return HttpResponse.json({
      resultCode: 200,
      result: { resultList: tenantScoped(users, tenantCode) },
    });
  }),

  http.get(/.*\/api\/v1\/users\/paged$/, ({ request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    const url = new URL(request.url);
    const pageIndex = Number(url.searchParams.get('pageIndex') ?? '1');
    const pageSize = Number(url.searchParams.get('pageSize') ?? '10');
    const keyword = url.searchParams.get('keyword')?.toLowerCase() ?? '';
    const filterActive = url.searchParams.get('filterActive') ?? 'all';

    const filtered = tenantScoped(users, tenantCode).filter((row) => {
      if (filterActive === 'Y' && !row.active) {
        return false;
      }

      if (filterActive === 'N' && row.active) {
        return false;
      }

      if (!keyword) {
        return true;
      }

      const target = `${row.name} ${row.email} ${row.department}`.toLowerCase();
      return target.includes(keyword);
    });

    const offset = Math.max(0, (pageIndex - 1) * pageSize);
    const items = filtered.slice(offset, offset + pageSize);

    return HttpResponse.json({
      resultCode: 200,
      result: { items, totalCount: filtered.length },
    });
  }),

  http.post(/.*\/api\/v1\/users$/, async ({ request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    const payload = (await request.json()) as {
      name?: string;
      email?: string;
      department?: string;
      joinDate?: string;
      retireDate?: string;
      roleCode?: string;
      roleCodes?: string[];
    };

    if (
      !payload.name ||
      !payload.email ||
      !payload.department ||
      !payload.roleCode
    ) {
      return HttpResponse.json({ message: 'Invalid input' }, { status: 400 });
    }

    const normalizedRoleCode = payload.roleCode.trim().toUpperCase();
    const normalizedRoleCodes = Array.from(
      new Set(
        [...(payload.roleCodes ?? []), normalizedRoleCode]
          .map((code) =>
            String(code ?? '')
              .trim()
              .toUpperCase(),
          )
          .filter(Boolean),
      ),
    );

    const created: UserItem = {
      id: `U-${users.length + 1}`,
      tenantCode,
      name: payload.name,
      email: payload.email,
      department: payload.department,
      joinDate: payload.joinDate || undefined,
      retireDate: payload.retireDate || undefined,
      roleCode: normalizedRoleCode,
      roleCodes: normalizedRoleCodes,
      role:
        normalizedRoleCode === 'PLATFORM_ADMIN' ||
        normalizedRoleCode === 'TENANT_ADMIN' ||
        normalizedRoleCode === 'TENANT_USER'
          ? (normalizedRoleCode as UserRole)
          : 'TENANT_USER',
      active: true,
    };

    users = [created, ...users];
    return HttpResponse.json({ resultCode: 200, result: { item: created } }, { status: 201 });
  }),

  http.put(/.*\/api\/v1\/users\/([^/]+)$/, async ({ params, request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    const targetId = String(params[0] ?? '');
    const payload = (await request.json()) as {
      name?: string;
      email?: string;
      department?: string;
      joinDate?: string;
      retireDate?: string;
      roleCode?: string;
      roleCodes?: string[];
      active?: boolean;
    };

    const target = users.find(
      (item) => item.id === targetId && item.tenantCode === tenantCode,
    );
    if (!target) {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    }

    if (
      !payload.name ||
      !payload.email ||
      !payload.department ||
      !payload.roleCode
    ) {
      return HttpResponse.json({ message: 'Invalid input' }, { status: 400 });
    }

    const normalizedRoleCode = payload.roleCode.trim().toUpperCase();
    const normalizedRoleCodes = Array.from(
      new Set(
        [...(payload.roleCodes ?? []), normalizedRoleCode]
          .map((code) =>
            String(code ?? '')
              .trim()
              .toUpperCase(),
          )
          .filter(Boolean),
      ),
    );

    target.name = payload.name;
    target.email = payload.email;
    target.department = payload.department;
    target.joinDate = payload.joinDate || undefined;
    target.retireDate = payload.retireDate || undefined;
    target.roleCode = normalizedRoleCode;
    target.roleCodes = normalizedRoleCodes;
    target.role =
      normalizedRoleCode === 'PLATFORM_ADMIN' ||
      normalizedRoleCode === 'TENANT_ADMIN' ||
      normalizedRoleCode === 'TENANT_USER'
        ? (normalizedRoleCode as UserRole)
        : 'TENANT_USER';
    target.active = payload.active ?? target.active;

    return HttpResponse.json({ resultCode: 200, result: { item: target } });
  }),

  http.patch(/.*\/api\/v1\/users\/([^/]+)$/, async ({ params, request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    const targetId = String(params[0] ?? '');
    const payload = (await request.json()) as { active?: boolean };

    const target = users.find(
      (item) => item.id === targetId && item.tenantCode === tenantCode,
    );
    if (!target) {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    }

    target.active = payload.active ?? target.active;
    return HttpResponse.json(target);
  }),

  http.get(/.*\/api\/v1\/departments$/, ({ request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    return HttpResponse.json(tenantScoped(departments, tenantCode));
  }),

  http.post(/.*\/api\/v1\/departments$/, async ({ request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    const payload = (await request.json()) as {
      name?: string;
      parentId?: string | null;
      sortOrder?: number;
    };

    if (!payload.name) {
      return HttpResponse.json({ message: 'Invalid input' }, { status: 400 });
    }

    const parentDept = payload.parentId
      ? departments.find((d) => d.id === payload.parentId)
      : null;

    const created: DepartmentItem = {
      id: `D-${Date.now()}`,
      tenantCode,
      name: payload.name,
      parentId: payload.parentId ?? null,
      parentName: parentDept?.name ?? null,
      sortOrder: payload.sortOrder ?? 0,
      active: true,
      hasChildren: false,
      hasMembers: false,
    };

    if (parentDept) {
      parentDept.hasChildren = true;
    }

    departments = [...departments, created];
    return HttpResponse.json(created, { status: 201 });
  }),

  http.put(/.*\/api\/v1\/departments\/:id/, async ({ params, request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    const payload = (await request.json()) as {
      name?: string;
      parentId?: string | null;
      sortOrder?: number;
      active?: boolean;
    };

    const target = departments.find(
      (item) => item.id === params.id && item.tenantCode === tenantCode,
    );

    if (!target) {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    }

    if (target.active && payload.active === false) {
      const reason = departmentDeactivateBlockReason(target);
      if (reason) {
        return HttpResponse.json({ message: reason }, { status: 409 });
      }
    }

    const parentDept = payload.parentId
      ? departments.find((d) => d.id === payload.parentId)
      : null;

    target.name = payload.name ?? target.name;
    target.parentId =
      payload.parentId !== undefined ? payload.parentId : target.parentId;
    target.parentName = parentDept?.name ?? null;
    target.sortOrder = payload.sortOrder ?? target.sortOrder;
    target.active = payload.active ?? target.active;

    return HttpResponse.json(target);
  }),

  http.delete(/.*\/api\/v1\/departments\/:id/, ({ params, request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    const target = departments.find(
      (item) => item.id === params.id && item.tenantCode === tenantCode,
    );

    if (!target) {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    }

    const hasChildren = departments.some(
      (d) => d.parentId === params.id && d.tenantCode === tenantCode,
    );
    if (hasChildren) {
      return HttpResponse.json(
        { message: '하위 부서가 있어 삭제할 수 없습니다.' },
        { status: 409 },
      );
    }

    departments = departments.filter((d) => d.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),

  http.patch('/api/v1/departments/:id', async ({ params, request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    const payload = (await request.json()) as { active?: boolean };

    const target = departments.find(
      (item) => item.id === params.id && item.tenantCode === tenantCode,
    );

    if (!target) {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    }

    if (target.active && payload.active === false) {
      const reason = departmentDeactivateBlockReason(target);
      if (reason) {
        return HttpResponse.json({ message: reason }, { status: 409 });
      }
    }

    target.active = payload.active ?? target.active;
    return HttpResponse.json(target);
  }),

  http.get('/api/documents', ({ request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    return HttpResponse.json(tenantScoped(documents, tenantCode));
  }),

  http.post(
    '/api/v1/haccp-work/approvals/:approvalId/attachments/presign-upload',
    async ({ params, request }) => {
      const payload = (await request.json()) as
        | Array<{
            fileName?: string;
            contentType?: string;
            fileSize?: number;
          }>
        | {
            items?: Array<{
              fileName?: string;
              contentType?: string;
              fileSize?: number;
            }>;
          };
      const inputItems = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.items)
          ? payload.items
          : [];
      const items = inputItems.map((item, index) => ({
        uploadToken: `mock-token-${params.approvalId}-${index + 1}`,
        objectKey: `uploads/${params.approvalId}/${index + 1}-${item.fileName ?? 'file'}`,
        uploadUrl: 'https://example.invalid/upload',
        fileName: item.fileName,
        contentType: item.contentType,
        fileSize: item.fileSize,
      }));

      return HttpResponse.json({ items });
    },
  ),

  http.post(
    '/api/v1/haccp-work/approvals/:approvalId/attachments/complete',
    async ({ params, request }) => {
      const payload = (await request.json()) as
        | Array<{
            fileName?: string;
            contentType?: string;
            fileSize?: number;
          }>
        | {
            items?: Array<{
              fileName?: string;
              contentType?: string;
              fileSize?: number;
            }>;
          };
      const inputItems = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.items)
          ? payload.items
          : [];
      const completedItems = inputItems.map((item, index) => ({
        attachmentId: 1000 + index + Number(params.approvalId),
        originalFileName: item.fileName ?? `file-${index + 1}`,
        contentType: item.contentType ?? 'application/octet-stream',
        fileSize: item.fileSize ?? 0,
        uploadStatus: 'COMPLETED',
        previewableYn: 'Y',
      }));

      attachmentStore.items = [...attachmentStore.items, ...completedItems];
      return HttpResponse.json({ items: completedItems });
    },
  ),

  http.get('/api/v1/haccp-work/approvals/:approvalId/attachments', () => {
    return HttpResponse.json({ items: attachmentStore.items });
  }),

  http.post(
    '/api/v1/haccp-work/approvals/:approvalId/attachments/:attachmentId/presign-download',
    () => {
      return HttpResponse.json({
        downloadUrl: 'https://example.invalid/download',
      });
    },
  ),

  http.post(
    '/api/v1/haccp-work/approvals/:approvalId/attachments/:attachmentId/presign-preview',
    () => {
      return HttpResponse.json({
        previewUrl: 'https://example.invalid/preview',
      });
    },
  ),

  http.delete(
    '/api/v1/haccp-work/approvals/:approvalId/attachments/:attachmentId',
    ({ params }) => {
      attachmentStore.items = attachmentStore.items.filter(
        (item) => String(item.attachmentId) !== String(params.attachmentId),
      );
      return new HttpResponse(null, { status: 204 });
    },
  ),

  http.post(
    '/api/v1/haccp-work/approvals/:approvalId/attachments/copy-from/:sourceApprovalId',
    () => {
      return HttpResponse.json({
        result: { copiedCount: attachmentStore.items.length },
      });
    },
  ),

  http.post('/api/documents', async ({ request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    const payload = (await request.json()) as {
      title?: string;
      category?: string;
      content?: string;
      status?: 'DRAFT' | 'ACTIVE';
      updatedBy?: string;
    };

    if (
      !payload.title ||
      !payload.category ||
      !payload.content ||
      !payload.status
    ) {
      return HttpResponse.json({ message: 'Invalid input' }, { status: 400 });
    }

    const created: DocumentTemplate = {
      id: `DOC-${documents.length + 1}`,
      tenantCode,
      title: payload.title,
      category: payload.category,
      content: payload.content,
      status: payload.status,
      version: 1,
      updatedBy: payload.updatedBy || 'system',
      updatedAt: new Date().toISOString(),
    };

    documents = [created, ...documents];
    histories = [
      {
        id: `H-${histories.length + 1}`,
        tenantCode,
        documentId: created.id,
        title: created.title,
        version: created.version,
        changedBy: created.updatedBy,
        changedAt: created.updatedAt,
        summary: '템플릿 생성',
      },
      ...histories,
    ];

    return HttpResponse.json(created, { status: 201 });
  }),

  http.get('/api/document-history', ({ request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    return HttpResponse.json(tenantScoped(histories, tenantCode));
  }),

  http.get('/api/v1/platform-admin/dashboard/kpis', () => {
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);

    const activeTenants = tenants.length;
    const newTenantsLast7Days = tenants.filter(
      (item) => new Date(item.createdAt) >= sevenDaysAgo,
    ).length;

    const ccpByTenant = tenants.map((tenant) => {
      const tenantDocs = documents.filter(
        (item) => item.tenantCode === tenant.tenantCode,
      );
      const generatedCount = tenantDocs.filter((item) =>
        item.category.toUpperCase().includes('CCP'),
      ).length;
      const requiredCount = 3;
      return {
        generatedCount,
        requiredCount,
      };
    });

    const completedTenants = ccpByTenant.filter(
      (item) => item.generatedCount >= item.requiredCount,
    ).length;

    const ccpDocCompletionRate =
      activeTenants === 0
        ? 0
        : Math.round((completedTenants / activeTenants) * 100);

    return HttpResponse.json({
      activeTenants,
      newTenantsLast7Days,
      ccpDocCompletionRate,
      tenantsWithoutCcpDocs: activeTenants - completedTenants,
    });
  }),

  http.get('/api/v1/platform-admin/dashboard/tenant-code-issuance', () => {
    const recentIssues = [...tenants]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, 5)
      .map((tenant) => ({
        tenantCode: tenant.tenantCode,
        tenantNo: tenant.tenantNo,
        companyName: tenant.companyName,
        issuedAt: tenant.createdAt,
        status: 'ACTIVE' as const,
      }));

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 7);

    return HttpResponse.json({
      totalIssued: tenants.length,
      issuedThisMonth: tenants.filter(
        (item) => new Date(item.createdAt) >= monthStart,
      ).length,
      issuedThisWeek: tenants.filter(
        (item) => new Date(item.createdAt) >= weekStart,
      ).length,
      recentIssues,
    });
  }),

  http.get('/api/v1/platform-admin/dashboard/tenants', () => {
    const items = tenants.map((tenant) => {
      const tenantAdmin = users.find(
        (user) =>
          user.tenantCode === tenant.tenantCode && user.role === 'TENANT_ADMIN',
      );

      return {
        tenantCode: tenant.tenantCode,
        companyName: tenant.companyName,
        adminName: tenantAdmin?.name ?? '-',
        adminEmail: tenantAdmin?.email ?? '-',
        status: 'ACTIVE' as const,
        onboardingStatus: 'ACTIVE' as const,
        planCode: tenant.planCode ?? 'C',
        createdAt: tenant.createdAt,
      };
    });

    return HttpResponse.json({
      summary: {
        total: items.length,
        active: items.length,
        inactive: 0,
      },
      items,
    });
  }),

  http.get('/api/v1/platform-admin/dashboard/ccp-documents', () => {
    const items = tenants.map((tenant) => {
      const tenantDocs = documents.filter(
        (item) => item.tenantCode === tenant.tenantCode,
      );
      const ccpDocs = tenantDocs.filter((item) =>
        item.category.toUpperCase().includes('CCP'),
      );
      const generatedCount = ccpDocs.length;
      const requiredCount = 3;
      const completionRate = Math.min(
        100,
        Math.round((generatedCount / requiredCount) * 100),
      );
      const updatedAt = ccpDocs[0]?.updatedAt ?? tenant.createdAt;

      return {
        tenantCode: tenant.tenantCode,
        companyName: tenant.companyName,
        generatedCount,
        requiredCount,
        completionRate,
        updatedAt,
      };
    });

    const completedTenants = items.filter(
      (item) => item.completionRate >= 100,
    ).length;
    const totalTenants = items.length;
    const completionRate =
      totalTenants === 0
        ? 0
        : Math.round(
            items.reduce((sum, item) => sum + item.completionRate, 0) /
              totalTenants,
          );

    return HttpResponse.json({
      overall: {
        completionRate,
        completedTenants,
        totalTenants,
      },
      items,
    });
  }),

  http.get('/api/v1/platform-admin/menus/paged', ({ request }) => {
    const url = new URL(request.url);
    const pageIndex = Number(url.searchParams.get('pageIndex') ?? '1');
    const pageSize = Number(url.searchParams.get('pageSize') ?? '10');
    const searchField = url.searchParams.get('searchField') ?? 'menuNm';
    const searchKeyword = (url.searchParams.get('searchKeyword') ?? '')
      .toLowerCase()
      .trim();
    const useAt = url.searchParams.get('useAt') ?? 'all';

    let filtered = [...platformMenus];

    if (useAt !== 'all' && useAt !== 'ALL') {
      filtered = filtered.filter((m) => m.useAt === useAt);
    }

    if (searchKeyword) {
      filtered = filtered.filter((m) => {
        if (searchField === 'menuNm')
          return m.menuNm.toLowerCase().includes(searchKeyword);
        if (searchField === 'menuDc')
          return m.menuDc.toLowerCase().includes(searchKeyword);
        if (searchField === 'menuUrl')
          return m.menuUrl.toLowerCase().includes(searchKeyword);
        return true;
      });
    }

    // 계층 정렬: root 메뉴와 자식 메뉴를 그룹으로 묶어 정렬
    const sorted = [...filtered].sort((a, b) => {
      const aRootOrder =
        a.parentMenuId == null
          ? a.menuOrdr
          : (filtered.find((m) => m.menuId === a.parentMenuId)?.menuOrdr ??
            999);
      const bRootOrder =
        b.parentMenuId == null
          ? b.menuOrdr
          : (filtered.find((m) => m.menuId === b.parentMenuId)?.menuOrdr ??
            999);
      if (aRootOrder !== bRootOrder) return aRootOrder - bRootOrder;
      const aRootId = a.parentMenuId ?? a.menuId;
      const bRootId = b.parentMenuId ?? b.menuId;
      if (aRootId !== bRootId) return aRootId < bRootId ? -1 : 1;
      // root 먼저 (parentMenuId가 null이면 0, 아니면 1)
      const aIsRoot = a.parentMenuId == null ? 0 : 1;
      const bIsRoot = b.parentMenuId == null ? 0 : 1;
      if (aIsRoot !== bIsRoot) return aIsRoot - bIsRoot;
      return a.menuOrdr - b.menuOrdr;
    });

    const totalCount = sorted.length;
    const firstIndex = (pageIndex - 1) * pageSize;
    const menuList = sorted.slice(firstIndex, firstIndex + pageSize);

    return HttpResponse.json({
      result: {
        menuList,
        totalCount,
        paginationInfo: {
          currentPageNo: pageIndex,
          recordCountPerPage: pageSize,
          totalRecordCount: totalCount,
        },
      },
    });
  }),

  http.get('/api/v1/platform-admin/menus', () => {
    return HttpResponse.json(
      [...platformMenus].sort((a, b) => a.menuOrdr - b.menuOrdr),
    );
  }),

  http.post('/api/v1/platform-admin/menus', async ({ request }) => {
    const payload = (await request.json()) as {
      menuCode?: string;
      menuNm?: string;
      menuDc?: string;
      menuUrl?: string;
      parentMenuId?: string | null;
      menuOrdr?: number;
      iconNm?: string;
      useAt?: 'Y' | 'N';
    };

    const isRootMenu = payload.parentMenuId == null;

    if (!payload.menuNm || (!isRootMenu && !payload.menuUrl)) {
      return HttpResponse.json({ message: 'Invalid input' }, { status: 400 });
    }

    const normalizedMenuCode = (payload.menuCode ?? '').trim().toUpperCase();

    const created: PlatformMenuItem = {
      menuId: `PM-${Date.now()}`,
      menuCode: normalizedMenuCode || `MENU_${Date.now()}`,
      menuNm: payload.menuNm,
      menuDc: payload.menuDc ?? '',
      menuUrl: payload.menuUrl ?? '',
      parentMenuId: payload.parentMenuId ?? null,
      menuOrdr: payload.menuOrdr ?? 0,
      iconNm: payload.iconNm ?? 'Menu',
      useAt: payload.useAt ?? 'Y',
      frstRegistPnttm: new Date().toISOString(),
      frstRegisterId: 'platform_admin',
      lastUpdtPnttm: new Date().toISOString(),
      lastUpdusrId: 'platform_admin',
    };

    platformMenus = [created, ...platformMenus];
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch(
    '/api/v1/platform-admin/menus/:id',
    async ({ params, request }) => {
      const payload = (await request.json()) as {
        menuNm?: string;
        menuDc?: string;
        menuUrl?: string;
        parentMenuId?: string | null;
        menuOrdr?: number;
        iconNm?: string;
        useAt?: 'Y' | 'N';
      };

      const target = platformMenus.find((item) => item.menuId === params.id);
      if (!target) {
        return HttpResponse.json({ message: 'Not found' }, { status: 404 });
      }

      // Check if menu has children
      const hasChildren = platformMenus.some(
        (item) => item.parentMenuId === params.id,
      );
      if (hasChildren && payload.parentMenuId !== target.parentMenuId) {
        return HttpResponse.json(
          { message: 'Cannot change parent menu when menu has children' },
          { status: 400 },
        );
      }

      target.menuNm = payload.menuNm ?? target.menuNm;
      target.menuDc = payload.menuDc ?? target.menuDc;
      target.menuUrl = payload.menuUrl ?? target.menuUrl;
      if (Object.prototype.hasOwnProperty.call(payload, 'parentMenuId')) {
        target.parentMenuId = payload.parentMenuId ?? null;
      }
      target.menuOrdr = payload.menuOrdr ?? target.menuOrdr;
      target.iconNm = payload.iconNm ?? target.iconNm;
      target.useAt = payload.useAt ?? target.useAt;
      target.lastUpdtPnttm = new Date().toISOString();
      target.lastUpdusrId = 'platform_admin';

      return HttpResponse.json(target);
    },
  ),

  http.delete('/api/v1/platform-admin/menus/:id', async ({ params }) => {
    const target = platformMenus.find((item) => item.menuId === params.id);
    if (!target) {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    }

    // Check if menu has children
    const hasChildren = platformMenus.some(
      (item) => item.parentMenuId === params.id,
    );
    if (hasChildren) {
      return HttpResponse.json(
        { message: 'Cannot delete menu that has children' },
        { status: 400 },
      );
    }

    platformMenus = platformMenus.filter((item) => item.menuId !== params.id);
    return HttpResponse.json({ message: 'Deleted' });
  }),

  http.get('/api/v1/platform-admin/roles', ({ request }) => {
    const requestUrl = new URL(request.url);
    const tenantCode = (requestUrl.searchParams.get('tenantCode') ?? '')
      .trim()
      .toUpperCase();
    const items = tenantCode
      ? platformRoles.filter(
          (item) => (item.tenantCode ?? 'PLATFORM') === tenantCode,
        )
      : platformRoles;
    return HttpResponse.json([...items]);
  }),

  http.post('/api/v1/platform-admin/roles', async ({ request }) => {
    const payload = (await request.json()) as {
      code?: string;
      name?: string;
      description?: string;
      active?: boolean;
      tenantCode?: string;
    };

    // 이름만 필수, 코드가 비면 같은 테넌트 숫자 코드 최대값 + 1 로 채번
    if (!payload.name) {
      return HttpResponse.json({ message: 'Invalid input' }, { status: 400 });
    }

    const roleTenantCode = (payload.tenantCode ?? 'PLATFORM')
      .trim()
      .toUpperCase();
    if (!payload.code?.trim()) {
      const maxNumericCode = platformRoles
        .filter((item) => (item.tenantCode ?? 'PLATFORM') === roleTenantCode)
        .filter((item) => /^[0-9]+$/.test(item.code))
        .reduce((max, item) => Math.max(max, Number(item.code)), 0);
      payload.code = String(maxNumericCode + 1).padStart(3, '0');
    }

    const isDuplicate = platformRoles.some(
      (item) => item.code.toUpperCase() === payload.code?.toUpperCase(),
    );
    if (isDuplicate) {
      return HttpResponse.json(
        { message: 'Duplicate role code' },
        { status: 409 },
      );
    }

    const created: PlatformRoleItem = {
      id: `PR-${platformRoles.length + 1}`,
      code: payload.code.toUpperCase(),
      name: payload.name,
      description: payload.description ?? '',
      tenantCode: roleTenantCode,
      active: payload.active ?? true,
      updatedBy: 'platform_admin',
      updatedAt: new Date().toISOString(),
    };

    platformRoles = [created, ...platformRoles];
    roleMenuMappings[normalizeAuthorityCode(created.code)] = [];
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch(
    '/api/v1/platform-admin/roles/:id',
    async ({ params, request }) => {
      const payload = (await request.json()) as { active?: boolean };

      const targetId = String(params.id ?? '');
      const normalizedTargetCode = normalizeAuthorityCode(targetId);
      const target = platformRoles.find(
        (item) =>
          item.id === targetId ||
          normalizeAuthorityCode(item.code) === normalizedTargetCode,
      );
      if (!target) {
        return HttpResponse.json({ message: 'Not found' }, { status: 404 });
      }

      target.active = payload.active ?? target.active;
      target.updatedAt = new Date().toISOString();
      return HttpResponse.json(target);
    },
  ),

  http.put('/api/v1/platform-admin/roles/:id', async ({ params, request }) => {
    const payload = (await request.json()) as {
      name?: string;
      description?: string;
      active?: boolean;
    };

    const targetId = String(params.id ?? '');
    const normalizedTargetCode = normalizeAuthorityCode(targetId);
    const target = platformRoles.find(
      (item) =>
        item.id === targetId ||
        normalizeAuthorityCode(item.code) === normalizedTargetCode,
    );
    if (!target) {
      return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    }

    target.name = payload.name ?? target.name;
    target.description = payload.description ?? target.description;
    target.active = payload.active ?? target.active;
    target.updatedAt = new Date().toISOString();
    return HttpResponse.json(target);
  }),

  http.get('/api/v1/platform-admin/role-menus', ({ request }) => {
    const requestUrl = new URL(request.url);
    const roleCode = normalizeAuthorityCode(
      requestUrl.searchParams.get('roleCode') ?? '',
    );
    if (!roleCode) {
      return HttpResponse.json(
        { message: 'roleCode required' },
        { status: 400 },
      );
    }

    return HttpResponse.json({
      roleCode,
      menuIds: roleMenuMappings[roleCode] ?? [],
    });
  }),

  http.put(
    '/api/v1/platform-admin/role-menus/:roleCode',
    async ({ params, request }) => {
      const payload = (await request.json()) as { menuIds?: string[] };
      const roleCode = normalizeAuthorityCode(String(params.roleCode));
      roleMenuMappings[roleCode] = payload.menuIds ?? [];

      return HttpResponse.json({
        roleCode,
        menuIds: roleMenuMappings[roleCode],
      });
    },
  ),

  http.get('/api/v1/platform-admin/role-features', ({ request }) => {
    const requestUrl = new URL(request.url);
    const roleCode = normalizeAuthorityCode(
      requestUrl.searchParams.get('roleCode') ?? '',
    );

    return HttpResponse.json({
      roleCode,
      features: roleFeatureMappings[roleCode] ?? [],
    });
  }),

  http.put(
    '/api/v1/platform-admin/role-features/:roleCode',
    async ({ params, request }) => {
      const payload = (await request.json()) as {
        features?: Array<{
          featureCode?: string;
          featureName?: string;
          featureType?: 'BOOLEAN' | 'LIMIT';
          enabled?: boolean;
          limitValue?: number | null;
        }>;
      };
      const roleCode = normalizeAuthorityCode(String(params.roleCode));
      roleFeatureMappings[roleCode] = (payload.features ?? []).map((item) => ({
        featureCode: String(item.featureCode ?? '')
          .trim()
          .toUpperCase(),
        featureName: String(item.featureName ?? '').trim(),
        featureType: item.featureType === 'LIMIT' ? 'LIMIT' : 'BOOLEAN',
        enabled: item.enabled === true,
        limitValue:
          item.featureType === 'LIMIT' && item.limitValue != null
            ? Number(item.limitValue)
            : null,
      }));

      return HttpResponse.json({
        roleCode,
        features: roleFeatureMappings[roleCode],
      });
    },
  ),

  http.get('/api/v1/platform-admin/role-menu-candidates', ({ request }) => {
    const requestUrl = new URL(request.url);
    const tenantCode = (requestUrl.searchParams.get('tenantCode') ?? 'PLATFORM')
      .trim()
      .toUpperCase();
    const planCode =
      tenants.find((tenant) => tenant.tenantCode === tenantCode)?.planCode ??
      'C';

    const planMenuCodesByPlan: Record<string, string[]> = {
      A: ['PM-1', 'PM-5-1'],
      B: ['PM-1', 'PM-5-1', 'PM-2-1', 'PM-2-2'],
      C: ['PM-1', 'PM-5-1', 'PM-2-1', 'PM-2-2', 'PM-2-3', 'PM-3-1'],
      P: platformMenus.map((menu) => menu.menuId),
    };

    return HttpResponse.json({
      tenantCode,
      menuCodes: planMenuCodesByPlan[planCode] ?? planMenuCodesByPlan.C,
    });
  }),

  http.get('/api/v1/platform-admin/user-menus/:authorityCode', ({ params }) => {
    const authorityCode = normalizeAuthorityCode(String(params.authorityCode));
    const menuList = accessibleMenuPathsByAuthorityCode[authorityCode].map(
      (menuUrl) => ({ menuUrl, menuNm: mockMenuNameByPath[menuUrl] }),
    );

    return HttpResponse.json({ result: { menuList } });
  }),

  http.get('/api/v1/platform-admin/plan-access/me', ({ request }) => {
    const tenantCode = getTenantCodeFromHeader(request);

    const features: Record<string, boolean> = {
      FEATURE_USER_MGMT: true,
      FEATURE_DOC_WORKFLOW: true,
      FEATURE_AUDIT_LOG: true,
      FEATURE_API_EXPORT: true,
    };

    return HttpResponse.json({
      tenantId: tenantCode === 'TENANT-B' ? 2 : 1,
      tenantCode,
      planCode:
        tenants.find((tenant) => tenant.tenantCode === tenantCode)?.planCode ??
        'C',
      features,
    });
  }),

  http.get('/api/v1/platform-admin/plan-access/plans', ({ request }) => {
    const url = new URL(request.url);
    const searchField = url.searchParams.get('searchField') === 'code' ? 'code' : 'name';
    const keyword = (url.searchParams.get('searchKeyword') ?? '').trim().toLowerCase();
    const useAt = url.searchParams.get('useAt');
    const plans = [
      {
        planCode: 'A',
        planName: 'Basic',
        planDesc: '기본 기능과 제한된 사용자 수를 제공하는 입문 플랜',
        useAt: 'Y',
        featureCount: 2,
        menuCount: 2,
      },
      {
        planCode: 'B',
        planName: 'Standard',
        planDesc: '일반 운영에 필요한 핵심 기능을 제공하는 표준 플랜',
        useAt: 'Y',
        featureCount: 3,
        menuCount: 4,
      },
      {
        planCode: 'C',
        planName: 'Pro',
        planDesc: '감사/내보내기 기능을 포함한 고급 운영 플랜',
        useAt: 'Y',
        featureCount: 4,
        menuCount: 6,
      },
      {
        planCode: 'P',
        planName: 'Platform',
        planDesc: '플랫폼 전용 전체 기능 플랜',
        useAt: 'Y',
        featureCount: 6,
        menuCount: platformMenus.length,
      },
    ];

    return HttpResponse.json(
      plans.filter(
        (plan) =>
          (!useAt || plan.useAt === useAt) &&
          (!keyword ||
            (searchField === 'code' ? plan.planCode : plan.planName)
              .toLowerCase()
              .includes(keyword)),
      ),
    );
  }),

  http.get(
    '/api/v1/platform-admin/plan-access/plans/:planCode/features',
    ({ params }) => {
      const planCode = String(params.planCode ?? 'C')
        .trim()
        .toUpperCase();
      const featuresByPlan: Record<
        string,
        Array<{
          featureCode: string;
          featureName: string;
          featureType: 'BOOLEAN' | 'LIMIT';
          enabled: boolean;
          limitValue: number | null;
        }>
      > = {
        A: [
          {
            featureCode: 'FEATURE_DOC_WORKFLOW',
            featureName: 'Document workflow',
            featureType: 'BOOLEAN',
            enabled: false,
            limitValue: null,
          },
          {
            featureCode: 'LIMIT_USER_COUNT',
            featureName: 'Maximum users',
            featureType: 'LIMIT',
            enabled: true,
            limitValue: 20,
          },
        ],
        B: [
          {
            featureCode: 'FEATURE_DOC_WORKFLOW',
            featureName: 'Document workflow',
            featureType: 'BOOLEAN',
            enabled: true,
            limitValue: null,
          },
          {
            featureCode: 'FEATURE_AUDIT_LOG',
            featureName: 'Audit log',
            featureType: 'BOOLEAN',
            enabled: false,
            limitValue: null,
          },
          {
            featureCode: 'LIMIT_USER_COUNT',
            featureName: 'Maximum users',
            featureType: 'LIMIT',
            enabled: true,
            limitValue: 100,
          },
        ],
        C: [
          {
            featureCode: 'FEATURE_DOC_WORKFLOW',
            featureName: 'Document workflow',
            featureType: 'BOOLEAN',
            enabled: true,
            limitValue: null,
          },
          {
            featureCode: 'FEATURE_AUDIT_LOG',
            featureName: 'Audit log',
            featureType: 'BOOLEAN',
            enabled: true,
            limitValue: null,
          },
          {
            featureCode: 'FEATURE_API_EXPORT',
            featureName: 'API export',
            featureType: 'BOOLEAN',
            enabled: true,
            limitValue: null,
          },
          {
            featureCode: 'LIMIT_USER_COUNT',
            featureName: 'Maximum users',
            featureType: 'LIMIT',
            enabled: true,
            limitValue: 1000,
          },
        ],
        P: [
          {
            featureCode: 'FEATURE_DOC_WORKFLOW',
            featureName: 'Document workflow',
            featureType: 'BOOLEAN',
            enabled: true,
            limitValue: null,
          },
          {
            featureCode: 'FEATURE_AUDIT_LOG',
            featureName: 'Audit log',
            featureType: 'BOOLEAN',
            enabled: true,
            limitValue: null,
          },
          {
            featureCode: 'FEATURE_API_EXPORT',
            featureName: 'API export',
            featureType: 'BOOLEAN',
            enabled: true,
            limitValue: null,
          },
          {
            featureCode: 'LIMIT_USER_COUNT',
            featureName: 'Maximum users',
            featureType: 'LIMIT',
            enabled: true,
            limitValue: 5000,
          },
        ],
      };

      return HttpResponse.json({
        planCode,
        features: featuresByPlan[planCode] ?? featuresByPlan.C,
      });
    },
  ),

  http.put(
    '/api/v1/platform-admin/plan-access/plans/:planCode/features',
    async ({ params, request }) => {
      const planCode = String(params.planCode ?? 'C')
        .trim()
        .toUpperCase();
      const payload = (await request.json()) as {
        features?: Array<{
          featureCode?: string;
          featureName?: string;
          featureType?: 'BOOLEAN' | 'LIMIT';
          enabled?: boolean;
          limitValue?: number | null;
        }>;
      };

      return HttpResponse.json({
        planCode,
        features: payload.features ?? [],
      });
    },
  ),

  http.get(
    '/api/v1/platform-admin/plan-access/plans/:planCode/menus',
    ({ params }) => {
      const planCode = String(params.planCode ?? 'C')
        .trim()
        .toUpperCase();
      const planMenuCodesByPlan: Record<string, string[]> = {
        A: ['PM-1', 'PM-5-1'],
        B: ['PM-1', 'PM-5-1', 'PM-2-1', 'PM-2-2'],
        C: ['PM-1', 'PM-5-1', 'PM-2-1', 'PM-2-2', 'PM-2-3', 'PM-3-1'],
        P: platformMenus.map((menu) => menu.menuId),
      };

      return HttpResponse.json({
        planCode,
        menuCodes: planMenuCodesByPlan[planCode] ?? planMenuCodesByPlan.C,
      });
    },
  ),

  http.put(
    '/api/v1/platform-admin/plan-access/plans/:planCode/menus',
    async ({ params, request }) => {
      const planCode = String(params.planCode ?? 'C')
        .trim()
        .toUpperCase();
      const payload = (await request.json()) as { menuCodes?: string[] };
      return HttpResponse.json({
        planCode,
        menuCodes: payload.menuCodes ?? [],
      });
    },
  ),

  http.get(
    '/api/v1/platform-admin/plan-access/tenant-plan-menus',
    ({ request }) => {
      const requestUrl = new URL(request.url);
      const tenantCode = (
        requestUrl.searchParams.get('tenantCode') ?? 'PLATFORM'
      )
        .trim()
        .toUpperCase();
      const planCode =
        tenants.find((tenant) => tenant.tenantCode === tenantCode)?.planCode ??
        'C';
      const planMenuCodesByPlan: Record<string, string[]> = {
        A: ['PM-1', 'PM-5-1'],
        B: ['PM-1', 'PM-5-1', 'PM-2-1', 'PM-2-2'],
        C: ['PM-1', 'PM-5-1', 'PM-2-1', 'PM-2-2', 'PM-2-3', 'PM-3-1'],
        P: platformMenus.map((menu) => menu.menuId),
      };

      return HttpResponse.json({
        tenantCode,
        menuCodes: planMenuCodesByPlan[planCode] ?? planMenuCodesByPlan.C,
      });
    },
  ),

  http.get('/api/dashboard', ({ request }) => {
    const tenantCode = getTenantCodeFromHeader(request);
    const tenantDocuments = tenantScoped(documents, tenantCode);
    const today = new Date().toISOString().slice(0, 10);
    const updatedToday = tenantDocuments.filter((item) =>
      item.updatedAt.startsWith(today),
    ).length;

    return HttpResponse.json({
      totalDocuments: tenantDocuments.length,
      draftTemplates: tenantDocuments.filter((item) => item.status === 'DRAFT')
        .length,
      updatedToday,
    });
  }),
  http.get(/.*\/api\/v1\/basicinfo\/common-codes$/, () =>
      HttpResponse.json({ resultCode: 200, result: commonCodeStore }),
  ),

  // ponytail: 실제 서버는 빠진 그룹을 use_at='N'으로 숨기지만 목은 조회 결과가 같으므로 그냥 교체
  http.put(/.*\/api\/v1\/basicinfo\/common-codes\/groups$/, async ({ request }) => {
    const { groups } = (await request.json()) as Pick<CommonCodeData, 'groups'>;
    commonCodeStore = { ...commonCodeStore, groups };
    return HttpResponse.json({ resultCode: 200, result: { message: '저장되었습니다.' } });
  }),

  http.put(/.*\/api\/v1\/basicinfo\/common-codes\/items$/, async ({ request }) => {
    const { details } = (await request.json()) as Pick<CommonCodeData, 'details'>;
    const keyOf = (detail: CommonCodeData['details'][number]) => `${detail.groupCode}:${detail.code}`;
    const incoming = new Map(details.map((detail) => [keyOf(detail), detail]));
    const updated = commonCodeStore.details.map((detail) => incoming.get(keyOf(detail)) ?? detail);
    const existingKeys = new Set(commonCodeStore.details.map(keyOf));
    commonCodeStore = {
      ...commonCodeStore,
      details: [...updated, ...details.filter((detail) => !existingKeys.has(keyOf(detail)))],
    };
    return HttpResponse.json({ resultCode: 200, result: { message: '저장되었습니다.' } });
  }),

  http.get(/\/api\/v1\/workday(\?.*)?$/, ({ request }) => {
    const year = Number(new URL(request.url).searchParams.get('year'));
    return HttpResponse.json({ resultCode: 200, result: { items: workdayStore.get(year) ?? [] } });
  }),

  // ponytail: 업무일 생성 여부와 상관없이 ISO 주차를 계산해서 돌려줌
  http.get(/\/api\/v1\/workday\/weeks(\?.*)?$/, ({ request }) => {
    const url = new URL(request.url);
    const from = url.searchParams.get('from') ?? '';
    const to = url.searchParams.get('to') ?? '';
    const items: WeekItem[] = [];
    for (
        let monday = dayjs(from).startOf('isoWeek');
        monday.isValid() && monday.format('YYYY-MM-DD') <= to;
        monday = monday.add(1, 'week')
    ) {
      items.push({
        year: monday.isoWeekYear(),
        week: monday.isoWeek(),
        fromDate: monday.format('YYYY-MM-DD'),
        toDate: monday.add(6, 'day').format('YYYY-MM-DD'),
      });
    }
    return HttpResponse.json({ resultCode: 200, result: { items } });
  }),

  http.put(/\/api\/v1\/workday\/batch$/, async ({ request }) => {
    const { items } = (await request.json()) as { items: WorkdayItem[] };
    for (const changed of items) {
      const year = Number(changed.workdayDate.slice(0, 4));
      const stored = workdayStore.get(year) ?? [];
      workdayStore.set(
          year,
          stored.map((item) => (item.workdayDate === changed.workdayDate ? changed : item)),
      );
    }
    return HttpResponse.json({ resultCode: 200, result: { message: '저장되었습니다.' } });
  }),

  http.post(/\/api\/v1\/workday\/generate$/, async ({ request }) => {
    const body = (await request.json()) as {
      year: number;
      weeklyOffDays: number[];
      includePublicHolidays: boolean;
      overwrite: boolean;
    };
    if (workdayStore.has(body.year) && !body.overwrite) {
      return HttpResponse.json(
          { resultCode: 409, resultMessage: `${body.year}년 업무일이 이미 있습니다.` },
          { status: 409 },
      );
    }
    // 실제 백엔드처럼 직접 수정(MANUAL)한 날짜는 유지
    const manualByDate = new Map(
        (workdayStore.get(body.year) ?? [])
        .filter((item) => item.source === 'MANUAL')
        .map((item) => [item.workdayDate, item]),
    );
    workdayStore.set(
        body.year,
        buildMockWorkdays(body.year, body.weeklyOffDays, body.includePublicHolidays).map(
            (item) => manualByDate.get(item.workdayDate) ?? item,
        ),
    );
    return HttpResponse.json({ resultCode: 200, result: { message: '생성되었습니다.' } });
  }),

  http.get(/\/api\/v1\/metal-detection\/detectors$/, () =>
    HttpResponse.json({ resultCode: 200, result: { items: METAL_DETECTORS } }),
  ),

  http.get(/\/api\/v1\/metal-detection\/records$/, ({ request }) => {
    const url = new URL(request.url);
    const keyword = (url.searchParams.get('keyword') ?? '').trim();
    const items = getMetalDetectionRecords(
      url.searchParams.get('detectorId') ?? '',
      url.searchParams.get('date') ?? '',
    ).filter((item) => !keyword || item.itemName.includes(keyword));
    return HttpResponse.json({ resultCode: 200, result: { items } });
  }),

  http.put(/\/api\/v1\/metal-detection\/records\/[^/]+$/, async ({ request }) => {
    const id = decodeURIComponent(new URL(request.url).pathname.split('/').pop() ?? '');
    const body = (await request.json()) as Pick<MetalDetectionRecord, 'deviation' | 'correctiveAction' | 'checker'>;
    const target = [...metalDetectionStore.values()].flat().find((item) => item.id === id);
    if (!target) {
      return HttpResponse.json({ resultCode: 404, resultMessage: '기록을 찾을 수 없습니다.' }, { status: 404 });
    }
    Object.assign(target, body);
    return HttpResponse.json({ resultCode: 200, result: { message: '저장되었습니다.' } });
  }),

  http.post(/\/api\/v1\/metal-detection\/approvals$/, async ({ request }) => {
    const body = (await request.json()) as { detectorId: string; date: string };
    getMetalDetectionRecords(body.detectorId, body.date)
      .filter((item) => item.approvalStatus === '미작성')
      .forEach((item) => {
        item.approvalStatus = '결재진행중';
      });
    return HttpResponse.json({ resultCode: 200, result: { message: '결재신청되었습니다.' } });
  }),
];
