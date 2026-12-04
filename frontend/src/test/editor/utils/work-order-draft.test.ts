import { getSchema, type JSONContent } from '@tiptap/core';
import { DOMParser, DOMSerializer, Node as PMNode } from '@tiptap/pm/model';
import { describe, expect, it } from 'vitest';
import { createBaseExtensions } from '../../../editor/extensions/baseExtensions';
import { DocumentFieldWorkOrderExtension } from '../../../editor/extensions/documentFieldWorkOrderExtension';
import { applyWorkOrdersToContent, applyWorkOrdersToHtml } from '../../../editor/utils/workOrderDraft';
import type { WorkOrderFieldValues } from '../../../editor/utils/workOrderFields';

const schema = getSchema([...createBaseExtensions(), DocumentFieldWorkOrderExtension]);

const token = (fieldKey: string): JSONContent => ({ type: 'documentFieldWorkOrder', attrs: { fieldKey } });

describe('DocumentFieldWorkOrderExtension', () => {
    it('HTML 로 내보냈다가 다시 읽어도 필드 키가 유지된다', () => {
        const doc = PMNode.fromJSON(schema, {
            type: 'doc',
            content: [{ type: 'paragraph', content: [token('itemName')] }],
        });
        const container = document.createElement('div');
        container.appendChild(DOMSerializer.fromSchema(schema).serializeFragment(doc.content));

        expect(container.innerHTML).toContain('data-work-order-field="itemName"');
        expect(container.textContent).toBe('작업지시 품명');

        const parsed = DOMParser.fromSchema(schema).parse(container).toJSON();
        expect(parsed.content[0].content[0]).toEqual(token('itemName'));
    });
});

const text = (value: string): JSONContent => ({ type: 'text', text: value });
const para = (...content: JSONContent[]): JSONContent =>
    content.length ? { type: 'paragraph', content } : { type: 'paragraph' };
const cell = (...content: JSONContent[]): JSONContent => ({
    type: 'tableCell',
    attrs: { colspan: 1, rowspan: 1, colwidth: null },
    content: [para(...content)],
});
const row = (...cells: JSONContent[]): JSONContent => ({ type: 'tableRow', content: cells });

const order = (overrides: Partial<WorkOrderFieldValues>): WorkOrderFieldValues => ({
    workdtNo: '', itemName: '', productionDate: '', packingDate: '', expiryDate: '',
    quantity: '', unit: '', spec: '', remark: '',
    ...overrides,
});

// 머리말 / 표(머리글 행, 반복 행, 합계 행) / 표 바깥 토큰 문단
const template: JSONContent = {
    type: 'doc',
    content: [
        para(text('생산일지')),
        {
            type: 'table',
            content: [
                row(cell(text('번호')), cell(text('품명')), cell(text('확인'))),
                row(cell(token('workdtNo')), cell(token('itemName'), text(' 제품')), cell()),
                row(cell(text('합계')), cell(), cell()),
            ],
        },
        para(text('생산일: '), token('productionDate')),
    ],
};

const rowTexts = (doc: JSONContent) =>
    doc.content![1].content!.map((r) =>
        r.content!.map((c) => (c.content![0].content ?? []).map((n) => n.text).join('')),
    );

describe('applyWorkOrdersToContent', () => {
    const orders = [
        order({ workdtNo: '202612040001', itemName: '배추김치', productionDate: '2026-12-04' }),
        order({ workdtNo: '202612040002', itemName: '깍두기', productionDate: '2026-12-04' }),
    ];

    it('토큰이 든 행만 작업지시 건수만큼 복제하고 앞뒤 행과 순서를 유지한다', () => {
        const { content, foundRow } = applyWorkOrdersToContent(template, orders);

        expect(foundRow).toBe(true);
        expect(rowTexts(content)).toEqual([
            ['번호', '품명', '확인'],
            ['202612040001', '배추김치 제품', ''],
            ['202612040002', '깍두기 제품', ''],
            ['합계', '', ''],
        ]);
        expect(content.content![0]).toEqual(para(text('생산일지')));
    });

    it('표 바깥 토큰은 값의 중복을 빼고 쉼표로 이어 붙인다', () => {
        const { content } = applyWorkOrdersToContent(template, [
            ...orders,
            order({ productionDate: '2026-12-05' }),
        ]);
        expect(content.content![2]).toEqual(para(text('생산일: '), text('2026-12-04, 2026-12-05')));
    });

    it('작업지시가 없으면 반복 행을 한 줄 남기고 토큰을 빈칸으로 바꾼다', () => {
        const { content, foundRow } = applyWorkOrdersToContent(template, []);

        expect(foundRow).toBe(true);
        expect(rowTexts(content)).toEqual([
            ['번호', '품명', '확인'],
            ['', ' 제품', ''],
            ['합계', '', ''],
        ]);
        expect(content.content![2]).toEqual(para(text('생산일: ')));
    });

    it('반복 행이 없으면 foundRow=false 를 돌려준다', () => {
        const { foundRow } = applyWorkOrdersToContent(
            { type: 'doc', content: [para(text('본문'))] },
            orders,
        );
        expect(foundRow).toBe(false);
    });

    it('치환 결과는 편집기 스키마에 맞는 문서다 (빈 text 노드 없음)', () => {
        const { content } = applyWorkOrdersToContent(template, [order({ workdtNo: 'A' })]);
        expect(() => PMNode.fromJSON(schema, content).check()).not.toThrow();
    });
});

describe('applyWorkOrdersToHtml', () => {
    const tokenHtml = (key: string) =>
        `<span data-work-order-field="${key}" class="document-field-token">작업지시</span>`;
    const html =
        '<p>생산일지</p><table><tbody>' +
        '<tr><td><p>번호</p></td><td><p>품명</p></td></tr>' +
        `<tr><td><p>${tokenHtml('workdtNo')}</p></td><td><p>${tokenHtml('itemName')}</p></td></tr>` +
        '<tr><td><p>합계</p></td><td><p></p></td></tr>' +
        `</tbody></table><p>생산일: ${tokenHtml('productionDate')}</p>`;

    it('토큰이 든 행을 작업지시 건수만큼 복제하고 바깥 토큰은 쉼표로 잇는다', () => {
        const result = applyWorkOrdersToHtml(html, [
            order({ workdtNo: 'A1', itemName: '배추김치', productionDate: '2026-12-04' }),
            order({ workdtNo: 'A2', itemName: '깍두기', productionDate: '2026-12-05' }),
        ]);
        const container = document.createElement('div');
        container.innerHTML = result;

        const rows = [...container.querySelectorAll('tr')].map((tr) =>
            [...tr.querySelectorAll('td')].map((td) => td.textContent),
        );
        expect(rows).toEqual([
            ['번호', '품명'],
            ['A1', '배추김치'],
            ['A2', '깍두기'],
            ['합계', ''],
        ]);
        expect(container.querySelector('[data-work-order-field]')).toBeNull();
        expect(container.lastElementChild?.textContent).toBe('생산일: 2026-12-04, 2026-12-05');
    });

    it('작업지시가 없으면 반복 행 한 줄을 빈칸으로 남긴다', () => {
        const container = document.createElement('div');
        container.innerHTML = applyWorkOrdersToHtml(html, []);
        expect(container.querySelectorAll('tr')).toHaveLength(3);
        expect(container.querySelector('[data-work-order-field]')).toBeNull();
    });

    it('빈 문자열은 그대로 돌려준다', () => {
        expect(applyWorkOrdersToHtml('', [])).toBe('');
    });
});