import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiError, RetryWait } from '@ulabase/kit-react';
import { SessionStatus } from './SessionStatus';

// The component only reads the session state: the kit's hook is replaced by this one.
const state = {
  retrying: null as RetryWait | null,
  unavailable: null as ApiError | null,
  initializing: false,
  isAuthenticated: false,
};
vi.mock('@ulabase/kit-react', () => ({ useAuth: () => state }));

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(state, { retrying: null, unavailable: null, initializing: false, isAuthenticated: false });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('SessionStatus', () => {
  it('counts down while the service is busy, with the attempt', () => {
    state.retrying = { status: 429, attempt: 1, attempts: 4, seconds: 5, until: Date.now() + 5000 };
    render(<SessionStatus />);
    expect(screen.getByText('The service is busy. Trying again in 5 s.')).toBeTruthy();
    expect(screen.getByText('Attempt 2 of 4.')).toBeTruthy();

    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText('The service is busy. Trying again in 3 s.')).toBeTruthy();
  });

  it('says the service is not answering, with try again, when the check gave up', () => {
    state.unavailable = { status: 503, message: 'down' };
    render(<SessionStatus />);
    expect(screen.getByText('The service is not answering right now.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });

  it('shows nothing about the service to a user already signed in', () => {
    state.unavailable = { status: 503, message: 'down' };
    state.isAuthenticated = true;
    const { container } = render(<SessionStatus />);
    expect(container.textContent).toBe('');
  });

  it('shows Loading only after 300 ms of session check', () => {
    state.initializing = true;
    render(<SessionStatus />);
    expect(screen.queryByText('Loading…')).toBeNull();
    act(() => vi.advanceTimersByTime(300));
    expect(screen.getByText('Loading…')).toBeTruthy();
  });

  it('shows nothing when the session is restored', () => {
    const { container } = render(<SessionStatus />);
    act(() => vi.advanceTimersByTime(1000));
    expect(container.textContent).toBe('');
  });
});
