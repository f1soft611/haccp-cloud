import { Node, mergeAttributes } from '@tiptap/core';
import {
    WORK_ORDER_FIELD_LABELS,
    isWorkOrderFieldKey,
    type WorkOrderFieldKey,
} from '../utils/workOrderFields';

declare module '@tiptap/core' {
    interface Commands<ReturnType> {
        documentFieldWorkOrder: {
            insertDocumentFieldWorkOrder: (fieldKey: WorkOrderFieldKey) => ReturnType;
        };
    }
}

// 용도: 업무 템플릿의 작업지시 필드 토큰. 이 토큰이 든 표 행은 업무 작성 시 작업지시 건수만큼 복제된다 (workOrderDraft.ts)
// ponytail: React 노드뷰 없이 renderHTML 만 사용, 편집기에서 클릭 동작이 필요해지면 노드뷰 추가
export const DocumentFieldWorkOrderExtension = Node.create({
    name: 'documentFieldWorkOrder',
    inline: true,
    group: 'inline',
    atom: true,
    selectable: true,

    addAttributes() {
        return {
            fieldKey: {
                default: 'itemName',
                parseHTML: (element: HTMLElement) => element.getAttribute('data-work-order-field'),
                renderHTML: (attributes: Record<string, unknown>) => ({
                    'data-work-order-field': attributes.fieldKey,
                }),
            },
        };
    },

    parseHTML() {
        return [{ tag: 'span[data-work-order-field]' }];
    },

    renderHTML({ node, HTMLAttributes }) {
        const fieldKey = node.attrs.fieldKey;
        const label = isWorkOrderFieldKey(fieldKey) ? WORK_ORDER_FIELD_LABELS[fieldKey] : '';
        return [
            'span',
            mergeAttributes(HTMLAttributes, { class: 'document-field-token document-field-token--work-order' }),
            `작업지시 ${label}`,
        ];
    },

    addCommands() {
        return {
            insertDocumentFieldWorkOrder:
                (fieldKey: WorkOrderFieldKey) =>
                ({ commands }) =>
                    commands.insertContent({ type: this.name, attrs: { fieldKey } }),
        };
    },
});