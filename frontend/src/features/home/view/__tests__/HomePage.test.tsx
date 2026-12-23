import { screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { HomePage } from '../HomePage';
import { evaluateCommandMock } from '@/mocks/mockPromptInterpreter';
import { renderWithProviders } from '@/tests/renderWithProviders';

describe('HomePage', () => {
  it('renders the SQL and Shell Command Simulator and MCP connection card', () => {
    renderWithProviders(<HomePage />);
    expect(screen.getByText('SQL & Shell Command Simulator')).toBeInTheDocument();
    expect(screen.getByText('MCP IDE Connection')).toBeInTheDocument();
  });

  it('hard-blocks DROP, TRUNCATE, and DELETE without WHERE in simulator policy checks', () => {
    expect(evaluateCommandMock('TRUNCATE TABLE staging_events;', 'sql', 'Antigravity').decision).toBe('BLOCK');
    expect(evaluateCommandMock('DROP TABLE users;', 'sql', 'Cursor').decision).toBe('BLOCK');
    expect(evaluateCommandMock('ALTER TABLE users DROP COLUMN email;', 'sql', 'Cursor').decision).toBe('BLOCK');
    expect(evaluateCommandMock('DELETE FROM orders;', 'sql', 'Cursor').decision).toBe('BLOCK');
    expect(evaluateCommandMock('SELECT * FROM users LIMIT 10;', 'sql', 'Antigravity').decision).toBe('ALLOW');
    expect(
      evaluateCommandMock('DELETE FROM users WHERE active = false;', 'sql', 'Antigravity').decision,
    ).toBe('REVIEW');
  });
});
