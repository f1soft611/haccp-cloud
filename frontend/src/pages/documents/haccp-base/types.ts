export type HaccpCycle = '일' | '주' | '월' | '발생시';

export type HaccpCategoryOption = {
  id: string;
  code: string;
  name: string;
};

export type HaccpBaseRow = {
  id: string;
  no: number;
  divisionCode: string;
  divisionName: string;
  categoryId: string;
  categoryName: string;
  cycle: string;
  cycleName: string;
  createdBy: string;
  createdAt: string;
  owner: string;
  assigneeSummary: string;
  assigneeIds: string[];
  reviewerId: string;
  reviewerName: string;
  approverId: string;
  approverName: string;
  assigneeMapped: boolean;
  hasDocument: boolean;
  expirationApply: 'Y' | 'N';
  expirationNoticeStatus: string;
  expirationNoticeCount: number | null;
  workStartDate: string;
  cycleAnchorType: string;
  cycleAnchorWeek: number | null;
  cycleAnchorWeekday: number | null;
  approvalApply: 'Y' | 'N';
  duplicateApply: 'Y' | 'N';
  useAt: 'Y' | 'N';
};

export type HaccpBaseCreateForm = {
  divisionCode: string;
  divisionName: string;
  categoryId: string;
  cycle: string;
  reviewerId: string;
  approverId: string;
  assigneeIds: string[];
  expirationApply: 'Y' | 'N';
  expirationNoticeStatus: string;
  expirationNoticeCount: string;
  // 업무 시작일. 일자 기준은 workStartDate, 주기 기준은 workStartMonth + 주차 + 요일 (서버가 시작일 계산)
  cycleAnchorType: 'DATE' | 'WEEKDAY';
  workStartDate: string;
  workStartMonth: string;
  cycleAnchorWeek: string;
  cycleAnchorWeekday: string;
  approvalApply: 'Y' | 'N';
  duplicateApply: 'Y' | 'N';
  useAt: 'Y' | 'N';
};

// 기존 -> HACCP_CYCLE_OPTIONS = ['일', '주', '월', '발생시'] / 변경 -> 공통코드로 대체
