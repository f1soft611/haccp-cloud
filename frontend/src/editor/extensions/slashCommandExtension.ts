import { Extension } from '@tiptap/core';
import type { Editor, Range } from '@tiptap/core';
import Suggestion, {
  type SuggestionKeyDownProps,
  type SuggestionProps,
} from '@tiptap/suggestion';
import { ReactRenderer } from '@tiptap/react';
import tippy, { type Instance as TippyInstance } from 'tippy.js';
import {
  SlashCommandList,
  type SlashCommandItem,
  type SlashCommandListHandle,
} from '../components/SlashCommandList';
import {
  WORK_ORDER_FIELD_KEYS,
  WORK_ORDER_FIELD_LABELS,
  isWorkOrderFieldKey,
} from '../utils/workOrderFields';

type SlashCommandKey =
  | 'heading1'
  | 'heading2'
  | 'table'
  | 'image'
  | 'documentFieldImage'
  | 'code'
  | 'divider'
  | 'quote'
  | 'todo'
  | 'documentFieldCreatedAt'
  | 'documentFieldDepartment'
    | 'documentFieldAuthor'
    | 'documentFieldAttendees'
    | 'documentFieldCombo'
    | 'documentFieldRadio'
    | `workOrder:${string}`;

type SlashCommandOption = {
  key: SlashCommandKey;
  title: string;
  description: string;
  searchTerms: string[];
};

const SLASH_OPTIONS: SlashCommandOption[] = [
  {
    key: 'heading1',
    title: '제목 1',
    description: '큰 제목을 추가합니다.',
    searchTerms: ['heading', 'h1', 'title'],
  },
  {
    key: 'heading2',
    title: '제목 2',
    description: '중간 제목을 추가합니다.',
    searchTerms: ['heading', 'h2'],
  },
  {
    key: 'table',
    title: '표',
    description: '4x4 기본 표를 삽입합니다.',
    searchTerms: ['table', 'grid'],
  },
  {
    key: 'documentFieldImage',
    title: '문서필드 이미지',
    description:
      '클릭 시 이미지 URL을 삽입할 수 있는 문서필드 이미지를 추가합니다.',
    searchTerms: ['문서필드', '이미지', 'image', 'img', 'photo'],
  },
  // {
  //   key: 'code',
  //   title: '코드 블록',
  //   description: '코드 블록을 삽입합니다.',
  //   searchTerms: ['code', 'snippet'],
  // },
  {
    key: 'divider',
    title: '구분선',
    description: '수평선을 추가합니다.',
    searchTerms: ['divider', 'hr', 'line'],
  },
  // {
  //   key: 'quote',
  //   title: '인용문',
  //   description: '인용문 블록을 추가합니다.',
  //   searchTerms: ['quote', 'blockquote'],
  // },
  {
    key: 'todo',
    title: '할 일 목록',
    description: '체크 가능한 Todo 리스트를 추가합니다.',
    searchTerms: ['todo', 'task', 'checklist'],
  },
  {
    key: 'documentFieldCreatedAt',
    title: '문서필드: 작성일자',
    description: '현재 문서의 작성일자를 자동 표시합니다.',
    searchTerms: ['문서필드', '작성일자', '날짜', 'createdAt'],
  },
  {
    key: 'documentFieldDepartment',
    title: '문서필드: 부서',
    description: '현재 로그인 사용자의 부서를 자동 표시합니다.',
    searchTerms: ['문서필드', '부서', 'department'],
  },
  {
    key: 'documentFieldAuthor',
    title: '문서필드: 작성자',
    description: '현재 로그인 사용자를 자동 표시합니다.',
    searchTerms: ['문서필드', '작성자', 'author', 'user'],
  },
  {
    key: 'documentFieldAttendees',
    title: '문서필드: 참석자',
    description: '클릭해서 참석자를 고르면 이름과 서명칸을 표시합니다.',
    searchTerms: ['문서필드', '참석자', '서명', 'attendee', 'signature'],
  },
  {
    key: 'documentFieldCombo',
    title: '콤보박스',
    description: '공통코드(EDITOR_COMBO) 선택지로 된 콤보박스를 추가합니다.',
    searchTerms: ['콤보', 'combo', 'select', '선택', '문서필드'],
  },
  {
    key: 'documentFieldRadio',
    title: '라디오버튼',
    description: '공통코드(EDITOR_RADIO) 선택지로 된 라디오버튼을 추가합니다.',
    searchTerms: ['라디오', 'radio', '예아니오', '적합', '문서필드'],
  },
  // 작업지시 필드 토큰: 토큰을 넣은 표 행이 작업지시 건수만큼 복제된다
  ...WORK_ORDER_FIELD_KEYS.map(
    (fieldKey): SlashCommandOption => ({
      key: `workOrder:${fieldKey}`,
      title: `작업지시: ${WORK_ORDER_FIELD_LABELS[fieldKey]}`,
      description: '작업지시에서 업무 작성 시 이 행이 작업지시 건수만큼 복제되어 값이 채워집니다.',
      searchTerms: ['작업지시', WORK_ORDER_FIELD_LABELS[fieldKey], fieldKey],
    }),
  ),
];

function runSlashCommand(editor: Editor, range: Range, key: SlashCommandKey) {
  if (key === 'heading1') {
    editor
      .chain()
      .focus()
      .deleteRange(range)
      .setNode('heading', { level: 1 })
      .run();
    return;
  }

  if (key === 'heading2') {
    editor
      .chain()
      .focus()
      .deleteRange(range)
      .setNode('heading', { level: 2 })
      .run();
    return;
  }

  if (key === 'table') {
    editor
      .chain()
      .focus()
      .deleteRange(range)
      .insertTable({ rows: 4, cols: 4, withHeaderRow: false })
      .run();
    return;
  }

  if (key === 'image') {
    editor
      .chain()
      .focus()
      .deleteRange(range)
      .insertContent([
        {
          type: 'blockquote',
          content: [
            { type: 'text', text: '이미지 업로드 블록 (다음 단계에서 구현)' },
          ],
        },
        { type: 'paragraph' },
      ])
      .run();
    return;
  }

  if (key === 'documentFieldImage') {
    editor.chain().focus().deleteRange(range).insertDocumentFieldImage().run();
    return;
  }

  if (key === 'documentFieldCreatedAt') {
    editor
      .chain()
      .focus()
      .deleteRange(range)
      .insertDocumentField('createdAt')
      .run();
    return;
  }

  if (key === 'documentFieldDepartment') {
    editor
      .chain()
      .focus()
      .deleteRange(range)
      .insertDocumentField('department')
      .run();
    return;
  }

  if (key === 'documentFieldAuthor') {
    editor
      .chain()
      .focus()
      .deleteRange(range)
      .insertDocumentField('author')
      .run();
    return;
  }

  if (key === 'documentFieldAttendees') {
    editor
    .chain()
    .focus()
    .deleteRange(range)
    .insertDocumentFieldAttendees()
    .run();
    return;
  }

  if (key === 'documentFieldCombo') {
    editor.chain().focus().deleteRange(range).insertDocumentFieldCombo().run();
    return;
  }

  if (key === 'documentFieldRadio') {
    editor.chain().focus().deleteRange(range).insertDocumentFieldRadio().run();
    return;
  }

  if (key.startsWith('workOrder:')) {
    const fieldKey = key.slice('workOrder:'.length);
    if (isWorkOrderFieldKey(fieldKey)) {
      editor.chain().focus().deleteRange(range).insertDocumentFieldWorkOrder(fieldKey).run();
    }
    return;
  }

  if (key === 'code') {
    editor.chain().focus().deleteRange(range).toggleCodeBlock().run();
    return;
  }

  if (key === 'divider') {
    editor.chain().focus().deleteRange(range).setHorizontalRule().run();
    return;
  }

  if (key === 'quote') {
    editor.chain().focus().deleteRange(range).toggleBlockquote().run();
    return;
  }

  editor.chain().focus().deleteRange(range).toggleTaskList().run();
}

function toSlashItem(option: SlashCommandOption): SlashCommandItem {
  return {
    title: option.title,
    description: option.description,
    searchTerms: option.searchTerms,
    command: () => {
      // Suggestion command callback에서 실제 실행한다.
    },
  };
}

export const SlashCommandExtension = Extension.create({
  name: 'slash-command',

  addProseMirrorPlugins() {
    return [
      Suggestion<SlashCommandItem>({
        editor: this.editor,
        char: '/',
        startOfLine: false,
        allowSpaces: true,
        items: ({ query }) => {
          const normalized = query.toLowerCase().trim();

          return SLASH_OPTIONS.filter((option) => {
            if (!normalized) {
              return true;
            }

            return (
              option.title.toLowerCase().includes(normalized) ||
              option.description.toLowerCase().includes(normalized) ||
              option.searchTerms.some((term) => term.includes(normalized))
            );
          })
            // .slice(0, 8)
            .map(toSlashItem);
        },
        command: ({ editor, range, props }) => {
          const matchedOption = SLASH_OPTIONS.find(
            (option) => option.title === props.title,
          );

          if (!matchedOption) {
            return;
          }

          runSlashCommand(editor, range, matchedOption.key);
        },
        render: () => {
          let reactRenderer: ReactRenderer<SlashCommandListHandle> | null =
            null;
          let popup: TippyInstance | null = null;

          return {
            onStart: (props: SuggestionProps<SlashCommandItem>) => {
              reactRenderer = new ReactRenderer(SlashCommandList, {
                props: {
                  items: props.items,
                  command: (item: SlashCommandItem) => props.command(item),
                },
                editor: props.editor,
              });

              if (!props.clientRect) {
                return;
              }

              const instance = tippy(document.body, {
                getReferenceClientRect: () =>
                  props.clientRect?.() ?? new DOMRect(),
                appendTo: () => document.body,
                content: reactRenderer.element,
                showOnCreate: true,
                interactive: true,
                trigger: 'manual',
                placement: 'bottom-start',
              });

              popup = instance;
            },

            onUpdate: (props: SuggestionProps<SlashCommandItem>) => {
              reactRenderer?.updateProps({
                items: props.items,
                command: (item: SlashCommandItem) => props.command(item),
              });

              popup?.setProps({
                getReferenceClientRect: () =>
                  props.clientRect?.() ?? new DOMRect(),
              });
            },

            onKeyDown: (props: SuggestionKeyDownProps) => {
              if (props.event.key === 'Escape') {
                popup?.hide();
                return true;
              }

              return (
                reactRenderer?.ref?.onKeyDown(props.event as KeyboardEvent) ??
                false
              );
            },

            onExit: () => {
              popup?.destroy();
              reactRenderer?.destroy();
            },
          };
        },
      }),
    ];
  },
});
