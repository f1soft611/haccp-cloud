import { ChevronRight } from 'lucide-react';
import {
  Autocomplete,
  Box,
  Chip,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { HaccpBaseWorkItem } from '../../../../services/documents/haccpBaseWorkService';
import type { UserItem } from '../../../../services/organization/usersService';
import { ApprovalStatusChip } from '../../../../shared/components/data/ApprovalStatusChip';
import { AppSelectIcon, appSelectPaperSx } from '../../../../shared/components/forms/AppSelect';
import { buildSignerLine } from '../utils/approvalSignerLine';

type ApprovalDraftSidebarProps = {
  embedded?: boolean;
  work?: HaccpBaseWorkItem;
  drafterName: string;
  drafterProfile?: UserItem;
  reviewerProfile?: UserItem;
  approverProfile?: UserItem;
  referenceOptions: UserItem[];
  selectedReferences: UserItem[];
  onChangeReferences?: (next: string[]) => void;
  isReadOnly?: boolean;
};

export function ApprovalDraftSidebar(props: ApprovalDraftSidebarProps) {
  const {
    embedded = false,
    work,
    drafterName,
    drafterProfile,
    reviewerProfile,
    approverProfile,
    referenceOptions,
    selectedReferences,
    onChangeReferences,
    isReadOnly = false,
  } = props;

  const signerLine = buildSignerLine({
      work,
      drafterName,
      drafterProfile,
      reviewerProfile,
      approverProfile,
    });

  const content = (
    <Stack
      divider={<Box sx={{ borderTop: '1px solid', borderColor: 'divider' }} />}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.25}
        sx={{ py: 1 }}
      >
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ minWidth: 76, pt: { md: 0.75 } }}
        >
          결재선
        </Typography>

        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          flexWrap="wrap"
          alignItems="center"
          sx={{ flex: 1 }}
        >
          {signerLine.map((item, index) => (
            <Stack
              key={item.role}
              direction="row"
              spacing={1}
              alignItems="center"
            >
              <Stack
                direction="row"
                spacing={0.9}
                alignItems="center"
                sx={{
                  px: 1,
                  py: 0.7,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'panel.lineBorder',
                  bgcolor: 'panel.signerBg',
                }}
              >
                <Chip
                  size="small"
                  variant="outlined"
                  color={
                    item.role === 'drafter'
                      ? 'default'
                      : item.role === 'reviewer'
                        ? 'info'
                        : 'warning'
                  }
                  label={item.roleLabel}
                />
                <Typography variant="body2" fontWeight={700}>
                  {item.name}
                </Typography>
                <ApprovalStatusChip label={item.statusLabel} />
                {item.imageSrc ? (
                  <Box sx={{
                      width: 34,
                      height: 34,
                      borderRadius: 1,
                      border: '1px solid',
                      borderColor: 'panel.lineBorder',
                      bgcolor: 'rgba(255,255,255,0.96)',
                      display: 'grid',
                      placeItems: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    <Box
                      component="img"
                      src={item.imageSrc}
                      alt={`${item.roleLabel} 이미지`}
                      onError={(event) => {
                        const target = event.currentTarget;
                        if (target.src.endsWith(item.fallbackImageSrc)) {
                          return;
                        }
                        target.src = item.fallbackImageSrc;
                      }}
                      sx={{
                        width: 30,
                        height: 30,
                        objectFit: 'contain',
                        display: 'block',
                      }}
                    />
                  </Box>
                ) : (
                  <Typography variant="caption" color="text.disabled">
                    미결
                  </Typography>
                )}
              </Stack>

              {index < signerLine.length - 1 ? (
                <Box component={ChevronRight} sx={{ color: 'text.disabled' }} />
              ) : null}
            </Stack>
          ))}
        </Stack>
      </Stack>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.25}
        sx={{ py: 1 }}
      >
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ minWidth: 76, pt: { md: 1.2 } }}
        >
          참조
        </Typography>

        <Box sx={{ flex: 1 }}>
          <Autocomplete
            multiple
            disabled={isReadOnly}
            options={referenceOptions}
            value={selectedReferences}
            getOptionLabel={(option) => option.name}
            isOptionEqualToValue={(option, selected) =>
              option.id === selected.id
            }
            onChange={(_, selected) => {
              onChangeReferences?.(selected.map((item) => item.id));
            }}
            popupIcon={<AppSelectIcon />}
            slotProps={{ paper: { sx: appSelectPaperSx } }}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="참조자 이름으로 검색"
                size="small"
                data-select-state={selectedReferences.length ? 'selected' : 'empty'}
              />
            )}
          />
        </Box>
      </Stack>
    </Stack>
  );

  if (embedded) {
    return <Box sx={{ pt: 0.25 }}>{content}</Box>;
  }

  return (
    <Paper
      sx={{
        p: { xs: 1.25, md: 1.75 },
        borderRadius: 3,
        border: '1px solid',
        borderColor: 'panel.lineBorder',
        bgcolor: 'background.paper',
      }}
    >
      {content}
    </Paper>
  );
}
