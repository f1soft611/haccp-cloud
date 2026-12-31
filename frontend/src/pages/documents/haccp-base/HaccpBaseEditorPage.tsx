import { ArrowLeft, Eye } from 'lucide-react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { JSONContent } from '@tiptap/core';
import {
  getHaccpBaseWorkById,
  saveHaccpBaseWorkTemplate,
} from '../../../services/documents/haccpBaseWorkService';
import { listUsers } from '../../../services/organization/usersService';
import { useAuthStore } from '../../../shared/store/authStore';
import { useFeedback } from '../../../shared/hooks/useFeedback';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { ConfirmDialog } from '../../../shared/components/feedback/ConfirmDialog';
import { APP_LABELS } from '../../../shared/constants/labels';
import { NotionLikeEditor } from '../../../editor/components/NotionLikeEditor';
import { hasVisibleContent } from '../../../editor/utils/documentStorage';
import { resolveDocumentFieldValues } from '../../../editor/utils/documentFieldValues';
import { replaceInlineImages } from '../../../editor/utils/replaceInlineImages';
import { resolveDocumentFieldPreviewHtml } from '../../../editor/utils/documentFieldHtml';

const EMPTY_DOC: JSONContent = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
};

function decodeHtmlEntities(value: string): string {
  if (!value) {
    return value;
  }

  let current = value;
  for (let i = 0; i < 3; i += 1) {
    const next = current
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');

    if (next === current) {
      break;
    }
    current = next;
  }

  return current;
}

function isDocContent(value: unknown): value is JSONContent {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const maybeDoc = value as { type?: unknown };
  return typeof maybeDoc.type === 'string';
}

function parseTemplateJson(value: string | undefined): JSONContent {
  if (!value || value.trim().length === 0) {
    return EMPTY_DOC;
  }

  const candidates = [value, decodeHtmlEntities(value)];

  for (const candidate of candidates) {
    let current = candidate;

    for (let depth = 0; depth < 3; depth += 1) {
      try {
        const parsed = JSON.parse(current) as unknown;

        if (isDocContent(parsed)) {
          return parsed;
        }

        if (typeof parsed === 'string' && parsed.trim().length > 0) {
          current = parsed;
          continue;
        }
      } catch {
        // Try next candidate.
      }

      break;
    }
  }

  try {
    const parsedDecoded = JSON.parse(decodeHtmlEntities(value)) as unknown;
    if (isDocContent(parsedDecoded)) {
      return parsedDecoded;
    }
  } catch {
    try {
      const parsedNested = JSON.parse(
        JSON.parse(decodeHtmlEntities(value)) as string,
      ) as unknown;

      if (isDocContent(parsedNested)) {
        return parsedNested;
      }
    } catch {
      return EMPTY_DOC;
    }
  }

  return EMPTY_DOC;
}

export function HaccpBaseEditorPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { baseId } = useParams();
  const { showSuccess, showError } = useFeedback();
  const tenantCode = useAuthStore((state) => state.tenantCode || 'PLATFORM');
  const userId = useAuthStore((state) => state.userId || '');
  const displayName = useAuthStore((state) => state.displayName || '');

  const workDetailQuery = useQuery({
    queryKey: ['haccp-base-work-detail', tenantCode, baseId],
    queryFn: () =>
      getHaccpBaseWorkById({
        tenantCode,
        id: baseId ?? '',
      }),
    enabled: Boolean(baseId),
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  const usersQuery = useQuery({
    queryKey: ['users', tenantCode, 'haccp-base-editor'],
    queryFn: () => listUsers(tenantCode),
    enabled: Boolean(tenantCode),
    retry: false,
  });

  const targetWork = workDetailQuery.data;

  const [content, setContent] = useState<JSONContent>(EMPTY_DOC);
  const [contentHtml, setContentHtml] = useState('');
  const canEdit = useMemo(() => (baseId ?? '').trim().length > 0, [baseId]);
  const isCreated = useMemo(() => hasVisibleContent(content), [content]);

  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isSaveConfirmOpen, setIsSaveConfirmOpen] = useState(false);

  const currentUserProfile = useMemo(() => {
    const fromUsers = (usersQuery.data ?? []).find((user) => {
      return user.id === userId || user.name === displayName;
    });

    return {
      userId,
      displayName: fromUsers?.name || displayName,
      department: fromUsers?.department || '',
    };
  }, [displayName, userId, usersQuery.data]);

  const documentFieldValues = useMemo(() => {
    return resolveDocumentFieldValues({
      now: new Date(),
      user: currentUserProfile,
    });
  }, [currentUserProfile]);

  const previewHtml = useMemo(() => {
    return resolveDocumentFieldPreviewHtml(contentHtml, documentFieldValues);
  }, [contentHtml, documentFieldValues]);

  useEffect(() => {
    if (!baseId) {
      return;
    }

    void queryClient.fetchQuery({
      queryKey: ['haccp-base-work-detail', tenantCode, baseId],
      queryFn: () =>
        getHaccpBaseWorkById({
          tenantCode,
          id: baseId,
        }),
      staleTime: 0,
    });
  }, [baseId, tenantCode, queryClient]);

  useEffect(() => {
    if (!baseId) {
      setContent(EMPTY_DOC);
      setContentHtml('');
      return;
    }

    if (!targetWork) {
      return;
    }

    setContent(parseTemplateJson(targetWork.templateJson));
    // 기존 -> decodeHtmlEntities 로 응답 이스케이프를 풀어서 사용 / 변경 -> 응답 값을 그대로 사용
    setContentHtml(targetWork.templateHtml ?? '');
  }, [targetWork, baseId]);

  const handleChangeContent = (nextContent: JSONContent, nextHtml: string) => {
    setContent(nextContent);
    setContentHtml(nextHtml);
  };

  // 양식 본문을 저장하고 목록으로 돌아간다 (저장 전 base64 이미지는 업로드 URL 로 치환)
  const save = async () => {
    if (!baseId) {
      return;
    }

    setIsSaving(true);
    try {
      // 본문에 남은 base64 이미지를 업로드 URL 로 바꿔 요청 크기를 줄인다
      let uploaded: { content: JSONContent; html: string };
      try {
        uploaded = await replaceInlineImages(content, contentHtml);
      } catch (error) {
        showError(
          error instanceof Error
            ? error.message
            : '이미지 업로드에 실패했습니다. 다시 시도해 주세요.',
        );
        return;
      }

      const savedItem = await saveHaccpBaseWorkTemplate({
        tenantCode,
        id: baseId,
        templateJson: JSON.stringify(uploaded.content),
        templateHtml: uploaded.html,
      });

      queryClient.setQueryData(
        ['haccp-base-work-detail', tenantCode, baseId],
        savedItem,
      );

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['haccp-base-work-detail', tenantCode, baseId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['haccp-base-works', tenantCode],
        }),
      ]);

      showSuccess(
        isCreated
          ? '문서 생성 상태로 저장되었습니다.'
          : '문서 미생성 상태로 저장되었습니다.',
      );
      navigate('/docs/haccp-base');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenSaveConfirm = () => {
    if (!baseId || !targetWork || isSaving) {
      return;
    }

    setIsSaveConfirmOpen(true);
  };

  return (
    <Stack spacing={2} data-testid="haccp-base-editor-page">
      <PageHeader
        groupLabel={APP_LABELS.menu.documentGroup}
        title="문서생성/편집"
        description="1~3단계: 기본 에디터, 툴바/버블 메뉴, 슬래시 명령을 적용한 문서 편집 페이지입니다."
      />

      <Paper sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="body1" fontWeight={600}>
            대상 양식 ID: {baseId || '-'}
          </Typography>

          {targetWork ? (
            <Typography variant="body2" color="text.secondary">
              {targetWork.divisionName}
            </Typography>
          ) : null}

          {workDetailQuery.isError ||
          (workDetailQuery.isSuccess && !targetWork) ? (
            <Alert severity="warning">대상 업무를 찾을 수 없습니다.</Alert>
          ) : null}

          {!baseId ? (
            <Alert severity="info">편집할 문서를 선택해 주세요.</Alert>
          ) : (
            <NotionLikeEditor
              content={content}
              editable={canEdit}
              onChange={handleChangeContent}
              documentFieldValues={documentFieldValues}
            />
          )}

          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1}
            alignItems={{ xs: 'flex-start', md: 'center' }}
            justifyContent="space-between"
          >
            <Typography variant="caption" color="text.secondary">
              안내: '/' 입력 시 슬래시 명령 메뉴를 사용할 수 있습니다.
            </Typography>

            <Stack direction="row" spacing={1}>
              <Button
                variant="contained"
                onClick={handleOpenSaveConfirm}
                disabled={!baseId || !targetWork || isSaving}
              >
                저장
              </Button>
              <Button
                variant="outlined"
                /* 기존 -> MUI 아이콘 / 변경 -> lucide 아이콘 */
                startIcon={<Eye />}
                onClick={() => setIsPreviewOpen(true)}
                disabled={!baseId || !targetWork}
              >
                미리보기
              </Button>
              <Button
                variant="outlined"
                /* 기존 -> MUI 아이콘 / 변경 -> lucide 아이콘 */
                startIcon={<ArrowLeft />}
                onClick={() => navigate('/docs/haccp-base')}
              >
                목록으로
              </Button>
            </Stack>
          </Stack>
        </Stack>
      </Paper>

      <Dialog
        open={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        fullWidth
        maxWidth="lg"
        PaperProps={{
          sx: {
            bgcolor: 'editor.previewBg',
          },
        }}
      >
        <DialogTitle>문서 미리보기</DialogTitle>
        <DialogContent dividers>
          {previewHtml.trim().length > 0 ? (
            <Box
              sx={{
                p: { xs: 1, md: 2 },
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'editor.canvas',
                '& .tiptap': {
                  color: 'editor.text',
                  fontSize: 15,
                  lineHeight: 1.7,
                  wordBreak: 'break-word',
                },
                '& .tiptap h2': {
                  fontSize: 22,
                  lineHeight: 1.3,
                  mt: 3,
                  mb: 1,
                },
                '& .tiptap p': {
                  my: 1,
                },
                '& .tiptap ul[data-type="taskList"]': {
                  pl: 0,
                  m: 0,
                  listStyle: 'none',
                },
                '& .tiptap ul[data-type="taskList"] li': {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0,
                  my: 0,
                },
                '& .tiptap ul[data-type="taskList"] li:has(> div > p[style*="text-align: center"]), & .tiptap ul[data-type="taskList"] li:has(> p[style*="text-align: center"])':
                  {
                    justifyContent: 'center',
                  },
                '& .tiptap ul[data-type="taskList"] li:has(> div > p[style*="text-align: right"]), & .tiptap ul[data-type="taskList"] li:has(> p[style*="text-align: right"])':
                  {
                    justifyContent: 'flex-end',
                  },
                '& .tiptap ul[data-type="taskList"] li > label': {
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flex: '0 0 auto',
                  mt: 0,
                  lineHeight: 1,
                },
                '& .tiptap ul[data-type="taskList"] li > label span': {
                  display: 'none',
                },
                '& .tiptap ul[data-type="taskList"] li:has(> div > p[style*="text-align: center"]) > div, & .tiptap ul[data-type="taskList"] li:has(> p[style*="text-align: center"]) > div, & .tiptap ul[data-type="taskList"] li:has(> div > p[style*="text-align: right"]) > div, & .tiptap ul[data-type="taskList"] li:has(> p[style*="text-align: right"]) > div':
                  {
                    flex: '0 1 auto',
                  },
                '& .tiptap ul[data-type="taskList"] li > label input': {
                  width: 14,
                  height: 14,
                  margin: 0,
                  pointerEvents: 'none',
                },
                // 기존 -> 라벨 영역 너비/높이 0 으로 숨김 / 변경 -> 라벨 텍스트를 체크박스 옆에 표시
                '& .tiptap ul[data-type="taskList"] li > div': {
                  flex: '1 1 auto',
                  minWidth: 0,
                  pl: 0.5,
                },
                '& .tiptap ul[data-type="taskList"] li > div > p, & .tiptap ul[data-type="taskList"] li > p':
                  {
                    margin: 0,
                  },
                '& .tiptap table': {
                  borderCollapse: 'collapse',
                  width: '100%',
                  my: 2,
                  tableLayout: 'fixed',
                },
                '& .tiptap th, & .tiptap td': {
                  border: '1px solid',
                  borderColor: 'editor.tableBorder',
                  p: 1,
                  verticalAlign: 'middle',
                },
                '& .tiptap th': {
                  bgcolor: 'editor.tableHeaderBg',
                  fontWeight: 700,
                },
              }}
            >
              <Box
                className="tiptap"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            </Box>
          ) : (
            <Alert severity="info">미리볼 내용이 없습니다.</Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsPreviewOpen(false)}>닫기</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={isSaveConfirmOpen}
        title="문서 저장 확인"
        description="현재 편집한 내용을 저장하시겠습니까?"
        confirmText="저장"
        loading={isSaving}
        onConfirm={() => {
          void save();
        }}
        onClose={() => setIsSaveConfirmOpen(false)}
      />
    </Stack>
  );
}
