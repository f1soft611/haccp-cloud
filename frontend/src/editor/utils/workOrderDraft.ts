import type { JSONContent } from '@tiptap/core';
import { isWorkOrderFieldKey, type WorkOrderFieldValues } from './workOrderFields';

const TOKEN_TYPE = 'documentFieldWorkOrder';

type ValueOf = (fieldKey: unknown) => string;

// 용도: 반복 행이 아닌 곳의 토큰 값. 선택한 작업지시들의 값을 중복 없이 쉼표로 잇는다
function joinedValue(rows: WorkOrderFieldValues[]): ValueOf {
    return (fieldKey) =>
        isWorkOrderFieldKey(fieldKey)
            ? [...new Set(rows.map((row) => row[fieldKey]).filter(Boolean))].join(', ')
            : '';
}

// 용도: 작업지시 한 건의 토큰 값
function rowValue(row: WorkOrderFieldValues): ValueOf {
    return (fieldKey) => (isWorkOrderFieldKey(fieldKey) ? row[fieldKey] : '');
}

function hasToken(node: JSONContent): boolean {
    return node.type === TOKEN_TYPE || (node.content ?? []).some(hasToken);
}

// ProseMirror 는 빈 text 노드를 허용하지 않으므로 빈 값 토큰은 제거한다
function dropEmptyText(nodes: JSONContent[]): JSONContent[] {
    return nodes.filter((node) => node.type !== 'text' || Boolean(node.text));
}

// 용도: 노드 아래 모든 토큰을 valueOf 값의 text 로 바꾼다
function fillTokens(node: JSONContent, valueOf: ValueOf): JSONContent {
    if (node.type === TOKEN_TYPE) {
        return { type: 'text', text: valueOf(node.attrs?.fieldKey) };
    }
    if (!node.content) return node;
    return { ...node, content: dropEmptyText(node.content.map((child) => fillTokens(child, valueOf))) };
}

export type WorkOrderApplyResult = {
    content: JSONContent;
    // 토큰이 든 표 행(반복 행)이 하나라도 있었는지
    foundRow: boolean;
};

// 용도: 업무 템플릿 JSON 의 작업지시 토큰 치환.
// 토큰이 든 표 행은 작업지시 건수만큼 복제(0건이면 한 줄 유지, 빈칸), 그 밖의 토큰은 값들을 쉼표로 결합
// ponytail: 표 안의 표(중첩 표)는 바깥 행째 복제됨, 그런 양식이 나오면 가장 안쪽 행만 반복하도록 변경
export function applyWorkOrdersToContent(
    content: JSONContent,
    rows: WorkOrderFieldValues[],
): WorkOrderApplyResult {
    let foundRow = false;
    const joined = joinedValue(rows);

    const visit = (node: JSONContent): JSONContent => {
        if (node.type === TOKEN_TYPE) return fillTokens(node, joined);
        if (!node.content) return node;

        const next: JSONContent[] = [];
        for (const child of node.content) {
            if (child.type === 'tableRow' && hasToken(child)) {
                foundRow = true;
                if (rows.length === 0) {
                    next.push(fillTokens(child, () => ''));
                } else {
                    rows.forEach((row) => next.push(fillTokens(child, rowValue(row))));
                }
            } else {
                next.push(visit(child));
            }
        }
        return { ...node, content: dropEmptyText(next) };
    };

    return { content: visit(content), foundRow };
}

const TOKEN_SELECTOR = 'span[data-work-order-field]';

// 용도: 업무 템플릿 HTML 의 작업지시 토큰 치환 (applyWorkOrdersToContent 와 같은 규칙)
export function applyWorkOrdersToHtml(html: string, rows: WorkOrderFieldValues[]): string {
    if (!html) return html;

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const fill = (root: ParentNode, valueOf: ValueOf) => {
        root.querySelectorAll(TOKEN_SELECTOR).forEach((token) => {
            token.replaceWith(doc.createTextNode(valueOf(token.getAttribute('data-work-order-field'))));
        });
    };

    doc.querySelectorAll('tr').forEach((tr) => {
        if (!tr.querySelector(TOKEN_SELECTOR)) return;
        if (rows.length === 0) {
            fill(tr, () => '');
            return;
        }
        rows.forEach((row) => {
            const clone = tr.cloneNode(true) as HTMLElement;
            fill(clone, rowValue(row));
            tr.before(clone);
        });
        tr.remove();
    });

    fill(doc.body, joinedValue(rows));
    return doc.body.innerHTML;
}