import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { JSONContent } from '@tiptap/core';
import {
  deleteHaccpWorkDraft,
  saveHaccpWorkTempDraft,
  submitHaccpWorkDraft,
  updateHaccpWorkApprovalStatus,
} from '../../../../services/documents/haccpBaseWorkService';
import type { ApprovalSubValues } from '../../../../services/documents/haccpBaseWorkService';
import {
  EMPTY_APPROVAL_SUB,
  getApprovalSubFieldConfig,
  validateApprovalSub,
} from '../utils/approvalSubFields';
import { extractApiErrorMessage } from '../../../../services/api/errorMessage';
import { syncApprovalAttachmentsAfterSave } from '../utils/approvalAttachmentUpload';
import { useFeedback } from '../../../../shared/hooks/useFeedback';
import type { DocumentFieldValues } from '../../../../editor/utils/documentFieldValues';
import {
  resolveDocumentFieldSnapshotContent,
  resolveDocumentFieldSnapshotHtml,
} from '../../../../editor/utils/documentFieldSnapshot';
import { replaceInlineImages } from '../../../../editor/utils/replaceInlineImages';

type UseApprovalDraftWriteActionsParams = {
  baseId?: string;
  idType: 'work' | 'approval';
  tenantCode: string;
  workId?: string;
  approvalId?: string;
  onDeleted?: () => void;
  cycleDate?: string;
  reportDate?: string;
  returnTo?: string;
  isStatusResolved?: boolean;
  approvalStatusType?: string;
  title: string;
  referenceIds: string[];
  editorContent: JSONContent;
  editorHtml: string;
  documentFieldValues: DocumentFieldValues;
  canTempSave: boolean;
  canSubmit: boolean;
  canSubmitCancel: boolean;
  canApprove: boolean;
  canConfirm: boolean;
  canReject: boolean;
  isFinalOwnerConfirm?: boolean;
  approvalEventType?: 'review_approve' | 'final_approve';
  referenceEventType?: 'reference_confirm';
  rejectEventType?: 'review_return' | 'final_return';
  approvalApply?: boolean;
  categoryCode?: string;
  expirationApply?: boolean;
  sub?: ApprovalSubValues;
  pendingAttachmentFiles?: File[];
  onPendingAttachmentsSynced?: () => void;
};

type UseApprovalDraftWriteActionsResult = {
  isSubmitting: boolean;
  errorMessage: string;
  clearErrorMessage: () => void;
  cancelSubmitDisabled: boolean;
  deleteDisabled: boolean;
  tempSaveDisabled: boolean;
  submitDisabled: boolean;
  approveDisabled: boolean;
  confirmDisabled: boolean;
  rejectDisabled: boolean;
  handleCancelSubmit: () => void;
  handleDelete: () => void;
  handleTempSave: () => void;
  handleSubmitApproval: () => void;
  handleApprove: () => void;
  handleConfirm: () => void;
  handleReject: () => void;
};

export function useApprovalDraftWriteActions(
  params: UseApprovalDraftWriteActionsParams,
): UseApprovalDraftWriteActionsResult {
  const {
    baseId,
    idType,
    tenantCode,
    workId,
    approvalId,
    onDeleted,
    isStatusResolved = true,
    approvalStatusType,
    title,
    referenceIds,
    cycleDate,
    reportDate,
    returnTo,
    editorContent,
    editorHtml,
    documentFieldValues,
    canTempSave,
    canSubmit,
    canSubmitCancel,
    canApprove,
    canConfirm,
    canReject,
    isFinalOwnerConfirm = false,
    approvalEventType,
    referenceEventType,
    rejectEventType,
    approvalApply = true,
    categoryCode,
    expirationApply,
    sub,
    pendingAttachmentFiles = [],
    onPendingAttachmentsSynced,
  } = params;

  // Note: ownership check is based on work.owner (actual draft author),
  // not work.createdBy (template creator)

  const navigate = useNavigate();
  const withReturnTo = (path: string) =>
      returnTo ? `${path}&returnTo=${encodeURIComponent(returnTo)}` : path;
  const queryClient = useQueryClient();
  // 기존 -> const { showError, showSuccess } = useFeedback();
  // 변경 -> 첨부 일부 실패 경고용 showWarning 추가
  const { showError, showSuccess, showWarning } = useFeedback();
  const [errorMessage, setErrorMessage] = useState('');
  const approvalCommentsQueryKey = [
    'approval-comments',
    tenantCode,
    baseId ?? '',
  ];
  const subFieldConfig = getApprovalSubFieldConfig(categoryCode, expirationApply);
  // HCP 업무가 아니면 undefined, 필수값이 비면 오류를 던져 onError 로 보낸다
  const resolveSubPayload = () => {
    if (!subFieldConfig) {
      return undefined;
    }
    const target = sub ?? EMPTY_APPROVAL_SUB;
    const message = validateApprovalSub(subFieldConfig, target);
    if (message) {
      throw new Error(message);
    }
    return target;
  };

  // 임시저장 문서를 연 경우만 그 문서를 수정, 새 문서(fresh)나 반려 재기안은 새 문서로 저장
  const editableApprovalId =
      String(approvalStatusType ?? '').trim().toLowerCase() === 'pre_apply'
          ? (approvalId ?? '').trim()
          : '';

  // 반려 문서에서 저장하면 새 문서가 생기므로 반려 문서 첨부를 새 문서로 복사
  const rejectedSourceApprovalId =
      String(approvalStatusType ?? '').trim().toLowerCase() === 'rejected'
          ? (approvalId ?? '').trim()
          : '';

  const syncAttachmentsAfterSave = async (
    savedApprovalId?: string | number | null,
  ) => {
    const { warningMessage } = await syncApprovalAttachmentsAfterSave({
      tenantCode,
      savedApprovalId,
      sourceApprovalId: rejectedSourceApprovalId,
      files: pendingAttachmentFiles,
    });
    onPendingAttachmentsSynced?.();
    return warningMessage;
  };

  const tempSaveMutation = useMutation({
    mutationFn: async () => {
      const targetId = (
        idType === 'approval' ? (workId ?? baseId) : (baseId ?? workId)
      )?.trim();
      if (!targetId) {
        throw new Error('저장 대상 ID를 찾을 수 없습니다.');
      }
      const subPayload = resolveSubPayload();

      const snapshotContent = resolveDocumentFieldSnapshotContent(
        editorContent,
        documentFieldValues,
      );
      const snapshotHtml = resolveDocumentFieldSnapshotHtml(
        editorHtml,
        documentFieldValues,
      );

      // 본문에 남은 base64 이미지를 업로드 URL 로 바꿔 요청 크기를 줄인다
      const uploaded = await replaceInlineImages(snapshotContent, snapshotHtml);

      return saveHaccpWorkTempDraft({
        tenantCode,
        id: targetId,
        title,
        templateJson: JSON.stringify(uploaded.content),
        templateHtml: uploaded.html,
        referenceIds,
        cycleDate,
        reportDate,
        approvalId: editableApprovalId || undefined,
        sub: subPayload,
      });
    },
    // 기존 -> 저장 후 바로 쿼리 무효화, navigate, 성공 토스트
    // 변경 -> 첨부 복사/대기 파일 업로드를 먼저 끝낸 뒤 무효화(시스템 댓글 반영), 첨부 실패 시 경고 토스트
    onSuccess: async (result) => {
      setErrorMessage('');
      const attachmentWarning = await syncAttachmentsAfterSave(result.approvalId);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['haccp-work-draft-template', tenantCode, baseId, idType],
        }),
        queryClient.invalidateQueries({
          queryKey: ['dashboard-todos', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: approvalCommentsQueryKey,
        }),
      ]);
      if (result.approvalId && idType !== 'approval') {
        navigate(withReturnTo(`/approvals/draft/${result.approvalId}?idType=approval`), {
          replace: true,
        });
      }
      if (attachmentWarning) {
        showWarning(attachmentWarning);
        return;
      }
      showSuccess('임시저장이 완료되었습니다.');
    },
    onError: (error: unknown) => {
      const message = extractApiErrorMessage(
        error,
        '임시저장 처리 중 오류가 발생했습니다.',
      );
      setErrorMessage(message);
      showError(message);
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const targetId = (
        idType === 'approval' ? (workId ?? baseId) : (baseId ?? workId)
      )?.trim();
      if (!targetId) {
        throw new Error('결재신청 대상 ID를 찾을 수 없습니다.');
      }

      const normalizedTitle = title.trim();
      if (!normalizedTitle) {
        // 기존 -> throw new Error('기안 제목은 필수입니다.');
        // 변경 -> 제목 라벨에 맞춤
        throw new Error('제목은 필수입니다.');
      }
      const subPayload = resolveSubPayload();

      const snapshotContent = resolveDocumentFieldSnapshotContent(
        editorContent,
        documentFieldValues,
      );
      const snapshotHtml = resolveDocumentFieldSnapshotHtml(
        editorHtml,
        documentFieldValues,
      );

      // 본문에 남은 base64 이미지를 업로드 URL 로 바꿔 요청 크기를 줄인다
      const uploaded = await replaceInlineImages(snapshotContent, snapshotHtml);

      return submitHaccpWorkDraft({
        tenantCode,
        id: targetId,
        title: normalizedTitle,
        templateJson: JSON.stringify(uploaded.content),
        templateHtml: uploaded.html,
        referenceIds,
        cycleDate,
        reportDate,
        approvalId: editableApprovalId || undefined,
        sub: subPayload,
      });
    },
    // 기존 -> 저장 후 바로 쿼리 무효화, 성공 토스트, navigate
    // 변경 -> 첨부 복사/대기 파일 업로드를 먼저 끝낸 뒤 진행, 첨부 실패 시 경고 토스트
    onSuccess: async (result) => {
      setErrorMessage('');
      const attachmentWarning = await syncAttachmentsAfterSave(result.approvalId);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['haccp-documents', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['dashboard-todos', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['haccp-work-draft-template', tenantCode, baseId, idType],
        }),
        queryClient.invalidateQueries({
          queryKey: approvalCommentsQueryKey,
        }),
      ]);

      if (attachmentWarning) {
        showWarning(attachmentWarning);
      } else {
        showSuccess(
            approvalApply
                ? result.message || '결재신청이 완료되었습니다.'
                : '저장이 완료되었습니다.',
        );
      }
      if (result.approvalId) {
        navigate(withReturnTo(`/approvals/draft/${result.approvalId}?idType=approval`), {
          replace: true,
        });
        return;
      }
      navigate(returnTo || '/dashboard');
    },
    onError: (error: unknown) => {
      // 결재 미적용 문서는 저장 오류 문구
      const message = extractApiErrorMessage(
          error,
          approvalApply
              ? '결재신청 처리 중 오류가 발생했습니다.'
              : '저장 처리 중 오류가 발생했습니다.',
      );
      setErrorMessage(message);
      showError(message);
    },
  });

  const cancelSubmitMutation = useMutation({
    mutationFn: async () => {
      const approvalId = idType === 'approval' ? (baseId ?? '').trim() : '';
      if (!approvalId) {
        throw new Error('결재취소 대상 결재 ID를 찾을 수 없습니다.');
      }

      return updateHaccpWorkApprovalStatus({
        tenantCode,
        approvalId,
        eventType: 'submit_cancel',
      });
    },
    onSuccess: async () => {
      setErrorMessage('');
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['haccp-documents', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['dashboard-todos', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['haccp-work-draft-template', tenantCode, baseId, idType],
        }),
        queryClient.invalidateQueries({
          queryKey: approvalCommentsQueryKey,
        }),
      ]);
      showSuccess(
        '결재 신청이 취소되었습니다. 임시저장/결재신청을 다시 할 수 있습니다.',
      );
    },
    onError: (error: unknown) => {
      const message = extractApiErrorMessage(
        error,
        '결재취소 처리 중 오류가 발생했습니다.',
      );
      setErrorMessage(message);
      showError(message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const targetId = (approvalId ?? '').trim();
      if (!targetId) {
        throw new Error('삭제 대상 기안을 찾을 수 없습니다.');
      }
      return deleteHaccpWorkDraft({ tenantCode, approvalId: targetId });
    },
    onSuccess: async () => {
      setErrorMessage('');
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['haccp-documents', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['dashboard-todos', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['haccp-work-todos', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['haccp-work-todo-cycles', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['haccp-work-draft-template', tenantCode],
        }),
      ]);
      showSuccess('기안이 삭제되었습니다.');
      onDeleted?.();
    },
    onError: (error: unknown) => {
      const message = extractApiErrorMessage(
          error,
          '기안 삭제 중 오류가 발생했습니다.',
      );
      setErrorMessage(message);
      showError(message);
    },
  });

  const approveMutation = useMutation({
    mutationFn: async () => {
      const approvalId = idType === 'approval' ? (baseId ?? '').trim() : '';
      if (!approvalId) {
        throw new Error('결재 대상 결재 ID를 찾을 수 없습니다.');
      }
      if (!approvalEventType) {
        throw new Error('현재 결재 처리 단계 정보를 확인할 수 없습니다.');
      }

      return updateHaccpWorkApprovalStatus({
        tenantCode,
        approvalId,
        eventType: approvalEventType,
      });
    },
    onSuccess: async () => {
      setErrorMessage('');
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['haccp-documents', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['dashboard-todos', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['dashboard-approval-alerts', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['haccp-work-draft-template', tenantCode, baseId, idType],
        }),
        queryClient.invalidateQueries({
          queryKey: approvalCommentsQueryKey,
        }),
      ]);
      showSuccess('결재 처리가 완료되었습니다.');
    },
    onError: (error: unknown) => {
      const message = extractApiErrorMessage(
        error,
        '결재 처리 중 오류가 발생했습니다.',
      );
      setErrorMessage(message);
      showError(message);
    },
  });

  const confirmMutation = useMutation({
    mutationFn: async () => {
      const approvalId = idType === 'approval' ? (baseId ?? '').trim() : '';
      if (!approvalId) {
        throw new Error('확인 대상 결재 ID를 찾을 수 없습니다.');
      }
      if (!referenceEventType) {
        throw new Error('현재 확인 단계 정보를 확인할 수 없습니다.');
      }

      return updateHaccpWorkApprovalStatus({
        tenantCode,
        approvalId,
        eventType: referenceEventType,
      });
    },
    onSuccess: async () => {
      setErrorMessage('');
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['haccp-documents', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['dashboard-todos', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['dashboard-approval-alerts', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['haccp-work-draft-template', tenantCode, baseId, idType],
        }),
        queryClient.invalidateQueries({
          queryKey: approvalCommentsQueryKey,
        }),
      ]);
      showSuccess(
        isFinalOwnerConfirm
          ? '최종 확인이 완료되었습니다.'
          : '확인이 완료되었습니다.',
      );
    },
    onError: (error: unknown) => {
      const message = extractApiErrorMessage(
        error,
        '확인 처리 중 오류가 발생했습니다.',
      );
      setErrorMessage(message);
      showError(message);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async () => {
      const approvalId = idType === 'approval' ? (baseId ?? '').trim() : '';
      if (!approvalId) {
        throw new Error('반려 대상 결재 ID를 찾을 수 없습니다.');
      }
      if (!rejectEventType) {
        throw new Error('현재 반려 처리 단계 정보를 확인할 수 없습니다.');
      }

      return updateHaccpWorkApprovalStatus({
        tenantCode,
        approvalId,
        eventType: rejectEventType,
      });
    },
    onSuccess: async () => {
      setErrorMessage('');
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['haccp-documents', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['dashboard-todos', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['dashboard-approval-alerts', tenantCode],
        }),
        queryClient.invalidateQueries({
          queryKey: ['haccp-work-draft-template', tenantCode, baseId, idType],
        }),
      ]);
      showSuccess('반려 처리가 완료되었습니다.');
    },
    onError: (error: unknown) => {
      const message = extractApiErrorMessage(
        error,
        '반려 처리 중 오류가 발생했습니다.',
      );
      setErrorMessage(message);
      showError(message);
    },
  });

  const isSubmitting =
    tempSaveMutation.isPending ||
    submitMutation.isPending ||
    cancelSubmitMutation.isPending ||
      deleteMutation.isPending ||
    approveMutation.isPending ||
    confirmMutation.isPending ||
    rejectMutation.isPending;
  const normalizedApprovalStatus = String(approvalStatusType ?? '')
    .trim()
    .toLowerCase();
  const isPostSubmitLocked =
    normalizedApprovalStatus === 'in_progress' ||
    normalizedApprovalStatus === 'approved';
  const isStatusPending = Boolean(baseId) && !isStatusResolved;
  const deleteDisabled = !(approvalId ?? '').trim() || isStatusPending;
  const tempSaveDisabled =
    !canTempSave || !baseId || isStatusPending || isPostSubmitLocked;
  const submitDisabled =
    !canSubmit ||
    !title.trim() ||
    !baseId ||
    isStatusPending ||
    isPostSubmitLocked;
  const cancelSubmitDisabled =
    !canSubmitCancel || idType !== 'approval' || isStatusPending || !baseId;
  const approveDisabled =
    !canApprove ||
    !approvalEventType ||
    idType !== 'approval' ||
    isStatusPending ||
    !baseId;
  const confirmDisabled =
    !canConfirm ||
    !referenceEventType ||
    idType !== 'approval' ||
    isStatusPending ||
    !baseId;
  const rejectDisabled =
    !canReject ||
    !rejectEventType ||
    idType !== 'approval' ||
    isStatusPending ||
    !baseId;

  const handleCancelSubmit = () => {
    if (isSubmitting || cancelSubmitDisabled) {
      return;
    }
    cancelSubmitMutation.mutate();
  };

  const handleDelete = () => {
    if (isSubmitting || deleteDisabled) {
      return;
    }
    setErrorMessage('');
    deleteMutation.mutate();
  };

  const handleTempSave = () => {
    if (isSubmitting) {
      return;
    }
    if (isPostSubmitLocked) {
      const message = '결재 취소 후에 임시저장할 수 있습니다.';
      setErrorMessage(message);
      showError(message);
      return;
    }
    setErrorMessage('');
    tempSaveMutation.mutate();
  };

  const handleSubmitApproval = () => {
    if (isSubmitting) {
      return;
    }

    if (!title.trim()) {
      // 기존 -> const message = '기안 제목은 필수입니다.';
      // 변경 -> 제목 라벨에 맞춤
      const message = '제목은 필수입니다.';
      setErrorMessage(message);
      showError(message);
      return;
    }

    if (isPostSubmitLocked) {
      const message = '결재 취소 후에 결재신청할 수 있습니다.';
      setErrorMessage(message);
      showError(message);
      return;
    }

    setErrorMessage('');
    submitMutation.mutate();
  };

  const handleApprove = () => {
    if (isSubmitting || approveDisabled) {
      return;
    }
    setErrorMessage('');
    approveMutation.mutate();
  };

  const handleConfirm = () => {
    if (isSubmitting || confirmDisabled) {
      return;
    }
    setErrorMessage('');
    confirmMutation.mutate();
  };

  const handleReject = () => {
    if (isSubmitting || rejectDisabled) {
      return;
    }
    setErrorMessage('');
    rejectMutation.mutate();
  };

  return {
    isSubmitting,
    errorMessage,
    clearErrorMessage: () => setErrorMessage(''),
    cancelSubmitDisabled,
    deleteDisabled,
    tempSaveDisabled,
    submitDisabled,
    approveDisabled,
    confirmDisabled,
    rejectDisabled,
    handleCancelSubmit,
    handleDelete,
    handleTempSave,
    handleSubmitApproval,
    handleApprove,
    handleConfirm,
    handleReject,
  };
}
