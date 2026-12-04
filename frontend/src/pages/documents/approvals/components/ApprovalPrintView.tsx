import { ThemeProvider } from '@mui/material';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { appTheme } from '../../../../app/theme';
import type { ApprovalPrintField } from '../utils/approvalSubFields';
import type { SignerLineItem } from '../utils/approvalSignerLine';

type ApprovalPrintViewProps = {
  title: string;
  statusLabel: string;
  fields: ApprovalPrintField[];
  // 결재 미적용 문서는 undefined (결재란 생략)
  signers?: SignerLineItem[];
  body: ReactNode;
  attachmentNames: string[];
  printedAt: string;
  printedBy: string;
};

// 화면에서는 숨기고, 인쇄 때는 body 의 다른 요소를 모두 숨기고 이것만 A4 세로로 찍는다
// ponytail: 쪽 번호는 @page 여백 박스 지원 브라우저(Chrome 131+)에서만 찍힘
// 인쇄 대화상자 여백을 '없음' 으로 고르면 @page margin 은 무시된다(브라우저 동작)
const PRINT_CSS = `
.approval-print-root { display: none; }
@page {
  size: A4 portrait;
  margin: 15mm 12mm;
  @bottom-center { content: counter(page) " / " counter(pages); font-size: 9pt; }
}
@media print {
  body > *:not(.approval-print-root) { display: none !important; }
  .approval-print-root { display: block; color: #000; background: #fff; font-size: 10pt; }
  .approval-print-root table { width: 100% !important; max-width: 100%; border-collapse: collapse; }
  .approval-print-root .tableWrapper { overflow: visible !important; }
  .approval-print-root tr,
  .approval-print-root img { break-inside: avoid; }
  .approval-print-root img { max-width: 100%; }
  .approval-print-meta th,
  .approval-print-meta td,
  .approval-print-signers th,
  .approval-print-signers td { border: 1px solid #000; padding: 4px 6px; }
  .approval-print-meta th { width: 18%; background: #f2f2f2; text-align: left; }
  .approval-print-signers th,
  .approval-print-signers td { font-size: 8pt; padding: 2px 4px; }
  /* .approval-print-root table(0,1,1) 의 width: 100% 를 이기려고 선택자 우선순위를 0,2,0 으로 */
  .approval-print-root .approval-print-signers { width: auto !important; margin-left: auto; }
  .approval-print-signers td { width: 18mm; height: 12mm; text-align: center; vertical-align: middle; }
  .approval-print-signers img { width: 10mm; height: 10mm; object-fit: contain; }
}
`;

export function ApprovalPrintView(props: ApprovalPrintViewProps) {
  // statusLabel 은 출력물에서 일단 숨김 (prop 은 되살리기 쉽게 유지)
  const { title, fields, signers, body, attachmentNames, printedAt, printedBy } = props;

  // 표제부는 한 줄에 항목 2개씩
  const fieldRows: ApprovalPrintField[][] = [];
  for (let index = 0; index < fields.length; index += 2) {
    fieldRows.push(fields.slice(index, index + 2));
  }

  return createPortal(
    <div className="approval-print-root">
      <style>{PRINT_CSS}</style>
      <ThemeProvider theme={appTheme}>
        <h1 style={{ fontSize: '18pt', textAlign: 'center', margin: '0 0 6mm' }}>{title}</h1>

        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end', gap: '6mm', marginBottom: '4mm' }}>
          {/* 상태값은 출력물에서 일단 숨김
          <div>상태: <strong>{props.statusLabel}</strong></div> */}
          {signers ? (
            <table className="approval-print-signers">
              <thead>
                <tr>
                  {signers.map((signer) => (
                    <th key={signer.role}>{signer.roleLabel}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {signers.map((signer) => (
                    <td key={signer.role}>
                      {signer.imageSrc ? (
                        <img
                          src={signer.imageSrc}
                          alt={`${signer.roleLabel} 도장`}
                          onError={(event) => {
                            const target = event.currentTarget;
                            if (!target.src.endsWith(signer.fallbackImageSrc)) {
                              target.src = signer.fallbackImageSrc;
                            }
                          }}
                        />
                      ) : null}
                    </td>
                  ))}
                </tr>
                <tr>
                  {signers.map((signer) => (
                    <td key={signer.role} style={{ height: 'auto' }}>
                      <div>{signer.name}</div>
                      <div>{signer.statusLabel}</div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          ) : null}
        </div>

        <table className="approval-print-meta" style={{ marginBottom: '5mm' }}>
          <tbody>
            {fieldRows.map((row) => (
              <tr key={row.map((field) => field.label).join('|')}>
                {row.map((field) => (
                  <FieldCells key={field.label} field={field} />
                ))}
                {row.length === 1 ? <td colSpan={2} /> : null}
              </tr>
            ))}
          </tbody>
        </table>

        <div>{body}</div>

        {attachmentNames.length > 0 ? (
          <section style={{ marginTop: '6mm', breakInside: 'avoid' }}>
            <h2 style={{ fontSize: '11pt', margin: '0 0 2mm' }}>첨부파일</h2>
            <ol style={{ margin: 0, paddingLeft: '5mm' }}>
              {attachmentNames.map((name, index) => (
                <li key={`${index}-${name}`}>{name}</li>
              ))}
            </ol>
          </section>
        ) : null}

        <p style={{ marginTop: '6mm', fontSize: '8pt', textAlign: 'right' }}>
          출력일시 {printedAt} / 출력자 {printedBy}
        </p>
      </ThemeProvider>
    </div>,
    document.body,
  );
}

function FieldCells({ field }: { field: ApprovalPrintField }) {
  return (
    <>
      <th>{field.label}</th>
      <td>{field.value}</td>
    </>
  );
}