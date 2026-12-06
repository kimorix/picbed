import '@testing-library/jest-dom/vitest';
import { beforeEach, vi } from 'vitest';

if (typeof URL.createObjectURL !== 'function') {
  URL.createObjectURL = vi.fn(() => 'blob:mock-object-url');
}
if (typeof URL.revokeObjectURL !== 'function') {
  URL.revokeObjectURL = vi.fn();
}

beforeEach(() => {
  localStorage.clear();
});
