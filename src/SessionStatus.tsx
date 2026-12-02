import { useEffect, useState } from 'react';
import { useAuth } from '@ulabase/kit-react';
import './SessionStatus.css';

/**
 * What the page shows while the session is being restored, above the routes, since the guard is
 * what waits (issue 23): a countdown when the service is busy and the kit waits before trying
 * again, a quiet "Loading…" when the check takes more than 300 ms, and "try again" when the
 * service did not answer at all. The user stays signed in through all of it.
 */
export function SessionStatus() {
  const { retrying, unavailable, initializing, isAuthenticated } = useAuth();
  const [now, setNow] = useState(() => Date.now());
  const [slow, setSlow] = useState(false);

  // the countdown, once a second while the kit waits
  useEffect(() => {
    if (!retrying) return;
    setNow(Date.now());
    const ticker = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(ticker);
  }, [retrying]);

  // "Loading…" only after 300 ms, so a fast check shows nothing
  useEffect(() => {
    if (!initializing || retrying) {
      setSlow(false);
      return;
    }
    const delay = setTimeout(() => setSlow(true), 300);
    return () => clearTimeout(delay);
  }, [initializing, retrying]);

  if (retrying) {
    const seconds = Math.max(0, Math.ceil((retrying.until - now) / 1000));
    return (
      <div className="session-status" role="status" aria-live="polite">
        <p className="session-status-title">The service is busy. Trying again in {seconds} s.</p>
        <p className="session-status-detail">
          Attempt {retrying.attempt + 1} of {retrying.attempts}.
        </p>
      </div>
    );
  }

  if (unavailable && !isAuthenticated) {
    return (
      <div className="session-status" role="alert">
        <p className="session-status-title">The service is not answering right now.</p>
        <button type="button" className="btn-primary" onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  if (slow) {
    return (
      <div className="session-status" role="status" aria-live="polite">
        <p className="session-status-detail">Loading…</p>
      </div>
    );
  }

  return null;
}
