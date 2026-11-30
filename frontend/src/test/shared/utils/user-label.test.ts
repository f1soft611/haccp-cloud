import { describe, expect, it } from 'vitest';
import { formatUserLabel } from '../../../shared/utils/userLabel';

describe('formatUserLabel', () => {
    it('shows department in parentheses', () => {
        expect(formatUserLabel({ name: '홍길동', department: '품질팀' })).toBe('홍길동(품질팀)');
    });

    it('trims department', () => {
        expect(formatUserLabel({ name: '홍길동', department: ' 품질팀 ' })).toBe('홍길동(품질팀)');
    });

    it('shows name only when department is empty or blank', () => {
        expect(formatUserLabel({ name: '홍길동', department: '' })).toBe('홍길동');
        expect(formatUserLabel({ name: '홍길동', department: '   ' })).toBe('홍길동');
    });
});