import { fireEvent, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { HomePage } from '../HomePage';
import { evaluateCommandMock } from '@/mocks/mockPromptInterpreter';
import { renderWithProviders } from '@/tests/renderWithProviders';

describe('HomePage', () => {
  it('renders the SQL and Shell Command Simulator, MCP card, and opens Get MCP modal', () => {
    renderWithProviders(<HomePage />);
    expect(screen.getByText('SQL & Shell Command Simulator')).toBeInTheDocument();
    expect(screen.getByText('MCP IDE Connection')).toBeInTheDocument();

    const getMcpButtons = screen.getAllByRole('button', { name: /Get MCP/i });
    expect(getMcpButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(getMcpButtons[0]);
    expect(screen.getByText('Connect PromptSafe MCP')).toBeInTheDocument();
    expect(screen.getAllByText(/\/mcp/).length).toBeGreaterThanOrEqual(1);
  });

  it('shows public How It Works, Case Studies, Create Account, and Sign In CTAs when logged out', () => {
    renderWithProviders(<HomePage />, { authenticated: false });
    expect(screen.getAllByRole('button', { name: /Create Account/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('button', { name: /How It Works/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('button', { name: /Case Studies/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('button', { name: /Sign In/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('SQL & Shell Command Simulator')).not.toBeInTheDocument();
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
