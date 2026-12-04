import { Alert, Stack } from '@mui/material';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../../../shared/components/feedback/ConfirmDialog';
import { ApprovalDraftContent } from './components/ApprovalDraftContent';
import { ApprovalDraftHeader } from './components/ApprovalDraftHeader';
import { useApprovalDraftComments } from './hooks/useApprovalDraftComments';
import { useApprovalDraftWriteActions } from './hooks/useApprovalDraftWriteActions';
import { useApprovalDraftWriteData } from './hooks/useApprovalDraftWriteData';
import { canDeleteDraft } from './utils/approvalDraftUtils';
import { NotionLikeEditor } from '../../../editor/components/NotionLikeEditor';
import { resolveApprovalStatusView } from '../../../shared/utils/approvalStatus';
import { ApprovalPrintView } from './components/ApprovalPrintView';
import { useApprovalPrint } from './hooks/useApprovalPrint';
import { useApprovalSubPrintFields } from './hooks/useApprovalSubPrintFields';
import { buildSignerLine } from './utils/approvalSignerLine';
import { getApprovalSubFieldConfig } from './utils/approvalSubFields';

export function ApprovalDraftWritePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [approveConfirmOpen, setApproveConfirmOpen] = useState(false);
  const [rejectConfirmOpen, setRejectConfirmOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [pendingAttachmentFiles, setPendingAttachmentFiles] = useState<File[]>([]);

  const {
    baseId,
    idType,
    tenantCode,
    displayName,
    userId,
    title,
    drafterDisplayName,
    setTitle,
    referenceIds,
    setReferenceIds,
    reportDate,
    changeReportDate,
    sub,
    setSub,
    users,
    workDetailQuery,
    work,
    documentFieldValues,
    resolvedEditorContent,
    resolvedEditorHtml,
    handleChangeEditor,
    missingWorkOrderRow,
    referenceOptions,
    selectedReferences,
    drafterProfile,
    reviewerProfile,
    approverProfile,
    isOwner,
    isReadOnly,
    canTempSave,
    canSubmit,
    canSubmitCancel,
    canApprove,
    canConfirm,
    canReject,
    isFinalOwnerConfirm,
    approvalEventType,
    referenceEventType,
    rejectEventType,
    submitLabel,
  } = useApprovalDraftWriteData();

  const isStatusResolved = !baseId || workDetailQuery.isFetched;
  const approvalApply = work?.approvalApply !== false;
  const resolvedSubmitLabel = approvalApply ? submitLabel : '저장';
  const returnTo = (searchParams.get('returnTo') || '').trim();
  const approvalIdForComments =
    idType === 'approval'
      ? (baseId ?? '').trim()
      : (work?.approvalId ?? '').trim();

  const handleBack = () => {
    if (returnTo) {
      navigate(returnTo);
      return;
    }
    navigate('/dashboard');
  };

  const {
    comments,
    replyDraftByCommentId,
    setReplyDraft,
    addComment,
    addReply,
    editComment,
    deleteComment,
    toggleLikeComment,
    refreshComments,
    commentLoadErrorMessage,
  } = useApprovalDraftComments(
    tenantCode,
    approvalIdForComments,
    displayName || userId,
    drafterProfile?.profileImage,
    userId,
  );

  const {
    isSubmitting,
    errorMessage,
    clearErrorMessage,
    approveDisabled,
    rejectDisabled,
    tempSaveDisabled,
    submitDisabled,
    cancelSubmitDisabled,
    confirmDisabled,deleteDisabled,
    handleApprove,
    handleConfirm,
    handleReject,
    handleCancelSubmit,
    handleTempSave,
    handleSubmitApproval,handleDelete,
  } = useApprovalDraftWriteActions({
    baseId,
    idType,
    tenantCode,
    workId: work?.id,
    approvalId: approvalIdForComments,
    onDeleted: handleBack,
    cycleDate: work?.cycleDate,
    reportDate,
    returnTo,
    isStatusResolved,
    approvalStatusType: work?.approvalStatusType,
    title,
    referenceIds,
    documentFieldValues,
    editorContent: resolvedEditorContent,
    editorHtml: resolvedEditorHtml,
    canTempSave,
    canSubmit,
    canSubmitCancel,
    canApprove,
    canConfirm,
    canReject,
    isFinalOwnerConfirm,
    approvalEventType,
    referenceEventType,
    rejectEventType,
    approvalApply,
    categoryCode: work?.categoryCode,
    expirationApply: work?.expirationApply,
    sub,
    pendingAttachmentFiles,
    onPendingAttachmentsSynced: () => setPendingAttachmentFiles([]),
  });

  const showApprove = canApprove && idType === 'approval';
  const showConfirm = canConfirm && idType === 'approval';
  const showReject = canReject && idType === 'approval';
  const showCancelSubmit =
    canSubmitCancel && idType === 'approval' && !canApprove;
  // 변경 -> 결재 미적용 문서는 임시저장 없이 저장(완료) 버튼 하나만 노출
  const showTempSave = canTempSave && approvalApply;
  const showSubmit = canSubmit;

  const showDelete = canDeleteDraft({
    isOwner,
    approvalStatusType: work?.approvalStatusType,
    draftNumber: work?.draftNumber,
    approvalId: approvalIdForComments,
  });

  const normalizedApprovalStatus = String(work?.approvalStatusType ?? '')
    .trim()
    .toLowerCase();
  const canUploadAttachmentsWhileInProgress = isOwner && normalizedApprovalStatus === 'in_progress';
  const attachmentReadOnly = isReadOnly && !canUploadAttachmentsWhileInProgress;

  const approveLabel = showConfirm
    ? isFinalOwnerConfirm
      ? '최종 확인'
      : '확인'
    : approvalEventType === 'final_approve'
      ? '최종 승인'
      : '검토 승인';

  // 저장된 문서(결재문서 ID 있음)만 출력. 새로 작성 중인 미저장 기안서는 버튼 숨김
  const canPrint = Boolean(approvalIdForComments);
  const {
    print,
    preparing: printPreparing,
    attachmentNames: printAttachmentNames,
    printedAt,
  } = useApprovalPrint({ tenantCode, approvalId: approvalIdForComments });
  const subFieldConfig = getApprovalSubFieldConfig(work?.categoryCode, work?.expirationApply);
  const subPrintFields = useApprovalSubPrintFields(tenantCode, subFieldConfig, sub, users);

  return (
    <Stack spacing={2.25}>
      <ApprovalDraftHeader
          onBack={handleBack}
          onDelete={showDelete ? () => setDeleteConfirmOpen(true) : undefined}
          deleteDisabled={deleteDisabled}
          onTempSave={showTempSave ? handleTempSave : undefined}
        onApprove={
          showConfirm
            ? () => setApproveConfirmOpen(true)
            : showApprove
              ? () => setApproveConfirmOpen(true)
              : undefined
        }
        approveLabel={approveLabel}
        onReject={showReject ? () => setRejectConfirmOpen(true) : undefined}
        onCancelSubmit={
          !showCancelSubmit
            ? undefined
            : () => {
                if (isSubmitting) {
                  return;
                }
                setCancelConfirmOpen(true);
              }
        }
        onSubmitApproval={
          !showSubmit
            ? undefined
            : () => {
                if (submitDisabled || isSubmitting) {
                  return;
                }
                setSubmitConfirmOpen(true);
              }
        }
          submitLabel={resolvedSubmitLabel}
        isSubmitting={isSubmitting}
        approveDisabled={showConfirm ? confirmDisabled : approveDisabled}
        rejectDisabled={rejectDisabled}
        tempSaveDisabled={tempSaveDisabled}
        submitDisabled={submitDisabled}
        cancelSubmitDisabled={cancelSubmitDisabled}
        onPrint={canPrint ? () => void print() : undefined}
        printDisabled={printPreparing}
      />

      {errorMessage ? (
        <Alert severity="error" onClose={clearErrorMessage}>
          {errorMessage}
        </Alert>
      ) : null}

      {missingWorkOrderRow ? (
        <Alert severity="info">
          이 업무 템플릿에는 작업지시 행이 없습니다. 템플릿 표의 한 행에 작업지시 필드를 넣으면 선택한 작업지시가 채워집니다.
        </Alert>
      ) : null}

      {idType === 'work' && work?.cycleLocked ? (
        <Alert severity="warning">이미 결재신청된 업무입니다.</Alert>
      ) : null}

      {isReadOnly ? (
        <Alert severity="info">
          {isOwner
            ? canUploadAttachmentsWhileInProgress
              ? '결재 진행중 문서는 본문 편집은 잠겨 있지만 첨부파일 업로드는 가능합니다.'
              : '문서 상태상 현재는 읽기 전용입니다.'
            : '이 문서의 소유자가 아니므로 편집할 수 없습니다.'}
        </Alert>
      ) : null}

      <ApprovalDraftContent
        baseId={baseId}
        idType={idType}
        workDetailError={workDetailQuery.isError}
        workDetailFetched={workDetailQuery.isFetched}
        work={work}
        title={title}
        onTitleChange={isReadOnly ? undefined : setTitle}
        reportDate={reportDate}
        onReportDateChange={isReadOnly ? undefined : changeReportDate}
        sub={sub}
        onSubChange={isReadOnly ? undefined : setSub}
        users={users}
        drafterDisplayName={drafterDisplayName}
        userId={userId}
        content={resolvedEditorContent}
        onChangeEditor={isReadOnly ? undefined : handleChangeEditor}
        documentFieldValues={documentFieldValues}
        drafterProfile={drafterProfile}
        reviewerProfile={reviewerProfile}
        approverProfile={approverProfile}
        referenceOptions={referenceOptions}
        selectedReferences={selectedReferences}
        onChangeReferences={isReadOnly ? undefined : setReferenceIds}
        comments={comments}
        replyDraftByCommentId={replyDraftByCommentId}
        onChangeReplyDraft={setReplyDraft}
        onAddComment={addComment}
        onAddReply={addReply}
        onEditComment={editComment}
        onDeleteComment={deleteComment}
        onToggleLikeComment={toggleLikeComment}
        currentUserLoginCode={userId}
        tenantCode={tenantCode}
        approvalId={approvalIdForComments}
        // 기존 -> canWriteComments={true} / 변경 -> 저장 전(approvalId 없음)에는 댓글 작성 비활성
        canWriteComments={Boolean(approvalIdForComments)}
        commentLoadErrorMessage={commentLoadErrorMessage}
        onAttachmentChanged={refreshComments}
        isReadOnly={isReadOnly}
        attachmentReadOnly={attachmentReadOnly}
        pendingAttachmentFiles={pendingAttachmentFiles}
        onChangePendingAttachmentFiles={
          attachmentReadOnly ? undefined : setPendingAttachmentFiles
        }
        showApprovalLine={approvalApply}
      />

      <ConfirmDialog
        open={submitConfirmOpen}
        title={`${resolvedSubmitLabel} 확인`}
        description={
          approvalApply
              ? `작성한 내용을 ${submitLabel}하시겠습니까?`
              : '작성한 내용을 저장하시겠습니까? 저장 후에는 수정할 수 없습니다.'
        }
        confirmText={resolvedSubmitLabel}
        confirmColor="primary"
        loading={isSubmitting}
        onConfirm={() => {
          setSubmitConfirmOpen(false);
          handleSubmitApproval();
        }}
        onClose={() => setSubmitConfirmOpen(false)}
      />

      <ConfirmDialog
        open={cancelConfirmOpen}
        title="결재 취소 확인"
        description="현재 결재 진행을 취소하시겠습니까?"
        confirmText="결재 취소"
        confirmColor="error"
        loading={isSubmitting}
        onConfirm={() => {
          setCancelConfirmOpen(false);
          handleCancelSubmit();
        }}
        onClose={() => setCancelConfirmOpen(false)}
      />

      <ConfirmDialog
        open={approveConfirmOpen}
        title={showConfirm ? approveLabel : `${approveLabel} 확인`}
        description={
          showConfirm
            ? isFinalOwnerConfirm
              ? '문서를 최종 확인 처리하시겠습니까?'
              : '문서를 확인 처리하시겠습니까?'
            : `${approveLabel}를 진행하시겠습니까?`
        }
        confirmText={approveLabel}
        confirmColor="primary"
        loading={isSubmitting}
        onConfirm={() => {
          setApproveConfirmOpen(false);
          if (showConfirm) {
            handleConfirm();
            return;
          }
          handleApprove();
        }}
        onClose={() => setApproveConfirmOpen(false)}
      />

      <ConfirmDialog
        open={rejectConfirmOpen}
        title="반려 확인"
        description="현재 문서를 반려하시겠습니까?"
        confirmText="반려"
        confirmColor="error"
        loading={isSubmitting}
        onConfirm={() => {
          setRejectConfirmOpen(false);
          handleReject();
        }}
        onClose={() => setRejectConfirmOpen(false)}
      />

      <ConfirmDialog
          open={deleteConfirmOpen}
          title="기안 삭제 확인"
          description="임시저장된 기안을 삭제하시겠습니까? 삭제 후 복구할 수 없습니다."
          confirmText="삭제"
          confirmColor="error"
          loading={isSubmitting}
          onConfirm={() => {
            setDeleteConfirmOpen(false);
            handleDelete();
          }}
          onClose={() => setDeleteConfirmOpen(false)}
      />
      {canPrint ? (
        <ApprovalPrintView
          title={title || '-'}
          statusLabel={
            resolveApprovalStatusView({ approvalStatusType: normalizedApprovalStatus }).label
          }
          fields={[
            { label: '업무분류', value: work?.categoryName || '-' },
            { label: '업무명', value: work?.divisionName || '-' },
            { label: '기안번호', value: work?.draftNumber || '-' },
            { label: '기안자', value: drafterDisplayName || userId },
            { label: '기안일', value: work?.createdAt || '-' },
            // 화면과 같이 만료일 관리 업무는 검사일이 업무 기준일
            { label: '업무 기준일', value: (subFieldConfig ? sub.inspectedDate : reportDate) || '-' },
            ...subPrintFields,
          ]}
          signers={
            approvalApply
              ? buildSignerLine({
                  work,
                  drafterName: drafterDisplayName || userId,
                  drafterProfile,
                  reviewerProfile,
                  approverProfile,
                })
              : undefined
          }
          body={
            <NotionLikeEditor
              content={resolvedEditorContent}
              editable={false}
              showToolbar={false}
              enableSlashCommand={false}
              enableTableContextMenu={false}
              documentFieldDisplayMode="value"
              canvasMinHeight={0}
              editorMinHeight={0}
              paperSx={{ border: 'none', boxShadow: 'none', bgcolor: '#fff' }}
              onChange={() => undefined}
              documentFieldValues={documentFieldValues}
            />
          }
          attachmentNames={printAttachmentNames}
          printedAt={printedAt}
          printedBy={displayName || userId}
        />
      ) : null}
    </Stack>
  );
}
