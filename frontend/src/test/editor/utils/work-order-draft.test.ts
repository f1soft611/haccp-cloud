import { getSchema, type JSONContent } from '@tiptap/core';
import { DOMParser, DOMSerializer, Node as PMNode } from '@tiptap/pm/model';
import { describe, expect, it } from 'vitest';
import { createBaseExtensions } from '../../../editor/extensions/baseExtensions';
import { DocumentFieldWorkOrderExtension } from '../../../editor/extensions/documentFieldWorkOrderExtension';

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