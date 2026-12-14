'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_BASE_URL, defaultContent, SessionRecord, SiteContent } from '../api';

type UserProfile = {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: string;
  status: string;
  createdAt: string;
};

type SessionForm = {
  title: string;
  courtName: string;
  startsAt: string;
  endsAt: string;
  capacity: string;
};

type AccessRequestData = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  purpose: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
};

type NotificationData = {
  id: string;
  title: string;
  message: string;
  channel: string;
  target: string;
  read: boolean;
  createdAt: string;
};

const emptySessionForm: SessionForm = {
  title: '',
  courtName: '',
  startsAt: '',
  endsAt: '',
  capacity: '12',
};

const toLocalDateTime = (value: string) => {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [error, setError] = useState('');
  const [siteContent, setSiteContent] = useState<SiteContent>(defaultContent);
  const [saved, setSaved] = useState(false);
  const [isSavingContent, setIsSavingContent] = useState(false);
  const [contentError, setContentError] = useState('');
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [sessionForm, setSessionForm] = useState<SessionForm>(emptySessionForm);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState('');
  const [isSavingSession, setIsSavingSession] = useState(false);
  const [accessRequests, setAccessRequests] = useState<AccessRequestData[]>([]);
  const [notifications, setNotifications] = useState<NotificationData[]>([]);

  useEffect(() => {
    const token = localStorage.getItem('smash-circle-token');

    if (!token) {
      router.replace('/');
      return;
    }

    Promise.all([
      fetch(`${API_BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`${API_BASE_URL}/sessions`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`${API_BASE_URL}/site-content`),
      fetch(`${API_BASE_URL}/auth/access-requests`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`${API_BASE_URL}/auth/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ])
      .then(async ([profileResponse, sessionsResponse, contentResponse, accessResponse, notificationsResponse]) => {
        if (!profileResponse.ok || !sessionsResponse.ok || !contentResponse.ok || !accessResponse.ok || !notificationsResponse.ok) {
          throw new Error('Unable to load admin data');
        }
        setUser(await profileResponse.json());
        setSessions(await sessionsResponse.json());
        setSiteContent({ ...defaultContent, ...(await contentResponse.json()) });
        setAccessRequests(await accessResponse.json());
        setNotifications(await notificationsResponse.json());
      })
      .catch(() => {
        localStorage.removeItem('smash-circle-token');
        setError('Unable to load your admin session. Please sign in again.');
        router.replace('/');
      });
  }, [router]);

  const handleSave = async () => {
    const token = localStorage.getItem('smash-circle-token');
    setContentError('');
    setIsSavingContent(true);
    try {
      const response = await fetch(`${API_BASE_URL}/site-content`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(siteContent),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(typeof payload.message === 'string' ? payload.message : 'Unable to save website content.');
      }
      setSiteContent({ ...defaultContent, ...payload });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1800);
    } catch (saveError) {
      setContentError(saveError instanceof Error ? saveError.message : 'Unable to save website content.');
    } finally {
      setIsSavingContent(false);
    }
  };

  const handleSessionSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSessionError('');
    setIsSavingSession(true);
    const token = localStorage.getItem('smash-circle-token');

    try {
      const response = await fetch(
        `${API_BASE_URL}/sessions${editingSessionId ? `/${editingSessionId}` : ''}`,
        {
          method: editingSessionId ? 'PATCH' : 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...sessionForm,
            startsAt: new Date(sessionForm.startsAt).toISOString(),
            endsAt: new Date(sessionForm.endsAt).toISOString(),
            capacity: Number(sessionForm.capacity),
          }),
        },
      );
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload.message === 'string'
            ? payload.message
            : 'Unable to save this session.',
        );
      }

      const sessionsResponse = await fetch(`${API_BASE_URL}/sessions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!sessionsResponse.ok) {
        throw new Error('Session saved, but the schedule could not be refreshed.');
      }
      setSessions(await sessionsResponse.json());
      setSessionForm(emptySessionForm);
      setEditingSessionId(null);
    } catch (submitError) {
      setSessionError(
        submitError instanceof Error ? submitError.message : 'Unable to save this session.',
      );
    } finally {
      setIsSavingSession(false);
    }
  };

  const startEditingSession = (session: SessionRecord) => {
    setEditingSessionId(session.id);
    setSessionForm({
      title: session.title,
      courtName: session.courtName,
      startsAt: toLocalDateTime(session.startsAt),
      endsAt: toLocalDateTime(session.endsAt),
      capacity: String(session.capacity),
    });
    setSessionError('');
  };

  const updateSessionStatus = async (session: SessionRecord) => {
    const token = localStorage.getItem('smash-circle-token');
    const status = session.status === 'scheduled' ? 'cancelled' : 'scheduled';
    try {
      const response = await fetch(`${API_BASE_URL}/sessions/${session.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        throw new Error('Unable to update this session.');
      }
      setSessions((current) =>
        current.map((item) => (item.id === session.id ? { ...item, status } : item)),
      );
      setSessionError('');
    } catch (statusError) {
      setSessionError(
        statusError instanceof Error ? statusError.message : 'Unable to update this session.',
      );
    }
  };

  const handleApproveRequest = async (requestId: string) => {
    const token = localStorage.getItem('smash-circle-token');
    const response = await fetch(`${API_BASE_URL}/auth/access-requests/${requestId}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      setSessionError('Unable to approve this access request.');
      return;
    }

    const updatedRequest = await response.json();
    setAccessRequests((current) =>
      current.map((item) => (item.id === updatedRequest.id ? updatedRequest : item)),
    );

    const refreshedNotifications = await fetch(`${API_BASE_URL}/auth/notifications`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (refreshedNotifications.ok) {
      setNotifications(await refreshedNotifications.json());
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('smash-circle-token');
    router.replace('/');
  };

  if (!user) {
    return (
      <main className="page-shell">
        <section className="login-card admin-card">
          <span className="eyebrow">Admin dashboard</span>
          <h1>Loading...</h1>
          {error ? <div className="error-box">{error}</div> : null}
        </section>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <section className="admin-panel">
        <div className="panel-header">
          <div>
            <span className="eyebrow">Welcome back</span>
            <h1>{user.fullName}</h1>
          </div>
          <button type="button" className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span>Role</span>
            <strong>{user.role}</strong>
          </div>
          <div className="stat-card">
            <span>Username</span>
            <strong>{user.username}</strong>
          </div>
          <div className="stat-card">
            <span>Email</span>
            <strong>{user.email}</strong>
          </div>
          <div className="stat-card">
            <span>Status</span>
            <strong>{user.status}</strong>
          </div>
        </div>

        <div className="editor-panel">
          <h2>Website content</h2>
          <div className="form-grid">
            <label className="form-field">
              <span>Club name</span>
              <input
                value={siteContent.clubName}
                onChange={(event) =>
                  setSiteContent((current) => ({ ...current, clubName: event.target.value }))
                }
              />
            </label>
            <label className="form-field">
              <span>Status badge</span>
              <input
                value={siteContent.status}
                onChange={(event) =>
                  setSiteContent((current) => ({ ...current, status: event.target.value }))
                }
              />
            </label>
            <label className="form-field full-width">
              <span>Headline</span>
              <input
                value={siteContent.headline}
                onChange={(event) =>
                  setSiteContent((current) => ({ ...current, headline: event.target.value }))
                }
              />
            </label>
            <label className="form-field full-width">
              <span>Tagline</span>
              <textarea
                value={siteContent.tagline}
                onChange={(event) =>
                  setSiteContent((current) => ({ ...current, tagline: event.target.value }))
                }
              />
            </label>
            <label className="form-field full-width">
              <span>Tournament announcement</span>
              <textarea
                value={siteContent.announcement}
                onChange={(event) =>
                  setSiteContent((current) => ({ ...current, announcement: event.target.value }))
                }
              />
            </label>
            <label className="form-field full-width">
              <span>Schedule label</span>
              <input
                value={siteContent.schedule}
                onChange={(event) =>
                  setSiteContent((current) => ({ ...current, schedule: event.target.value }))
                }
              />
            </label>
          </div>

          <div className="admin-actions">
            <button type="button" onClick={handleSave} disabled={isSavingContent}>
              {isSavingContent ? 'Saving...' : saved ? 'Saved' : 'Publish website content'}
            </button>
          </div>
          {contentError ? <div className="error-box" role="alert">{contentError}</div> : null}
        </div>

        <section className="editor-panel access-requests-panel">
          <div className="sessions-header">
            <div>
              <span className="eyebrow">Access control</span>
              <h2>Platform requests</h2>
            </div>
            <span className="session-count">{accessRequests.filter((item) => item.status === 'pending').length} pending</span>
          </div>

          <div className="notification-list">
            {notifications.length === 0 ? (
              <p className="empty-state">No notifications yet.</p>
            ) : (
              notifications.slice(0, 4).map((notification) => (
                <div key={notification.id} className="notification-item">
                  <strong>{notification.title}</strong>
                  <span>{notification.channel} • {notification.target}</span>
                  <p>{notification.message}</p>
                </div>
              ))
            )}
          </div>

          <div className="request-list">
            {accessRequests.length === 0 ? (
              <p className="empty-state">No access requests yet.</p>
            ) : (
              accessRequests.map((request) => (
                <div key={request.id} className="request-card">
                  <div>
                    <strong>{request.fullName}</strong>
                    <p>{request.email}</p>
                    <p>{request.phone}</p>
                    <small>{request.purpose}</small>
                  </div>
                  <div className="request-meta">
                    <span className={`request-status ${request.status}`}>{request.status}</span>
                    {request.status === 'pending' ? (
                      <button type="button" onClick={() => handleApproveRequest(request.id)}>Approve</button>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="sessions-panel" aria-labelledby="sessions-heading">
          <div className="sessions-header">
            <div>
              <span className="eyebrow">Club operations</span>
              <h2 id="sessions-heading">Sessions</h2>
            </div>
            <span className="session-count">{sessions.length} sessions</span>
          </div>

          <form className="session-form" onSubmit={handleSessionSubmit}>
            <h3>{editingSessionId ? 'Edit session' : 'Schedule a session'}</h3>
            <div className="form-grid">
              <label className="form-field">
                <span>Session title</span>
                <input
                  required
                  value={sessionForm.title}
                  onChange={(event) =>
                    setSessionForm((current) => ({ ...current, title: event.target.value }))
                  }
                  placeholder="Open play"
                />
              </label>
              <label className="form-field">
                <span>Court or venue</span>
                <input
                  required
                  value={sessionForm.courtName}
                  onChange={(event) =>
                    setSessionForm((current) => ({ ...current, courtName: event.target.value }))
                  }
                  placeholder="Court 1"
                />
              </label>
              <label className="form-field">
                <span>Starts</span>
                <input
                  required
                  type="datetime-local"
                  value={sessionForm.startsAt}
                  onChange={(event) =>
                    setSessionForm((current) => ({ ...current, startsAt: event.target.value }))
                  }
                />
              </label>
              <label className="form-field">
                <span>Ends</span>
                <input
                  required
                  type="datetime-local"
                  value={sessionForm.endsAt}
                  onChange={(event) =>
                    setSessionForm((current) => ({ ...current, endsAt: event.target.value }))
                  }
                />
              </label>
              <label className="form-field">
                <span>Player capacity</span>
                <input
                  required
                  min="1"
                  step="1"
                  type="number"
                  value={sessionForm.capacity}
                  onChange={(event) =>
                    setSessionForm((current) => ({ ...current, capacity: event.target.value }))
                  }
                />
              </label>
            </div>
            {sessionError ? <div className="error-box">{sessionError}</div> : null}
            <div className="admin-actions">
              {editingSessionId ? (
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => {
                    setEditingSessionId(null);
                    setSessionForm(emptySessionForm);
                    setSessionError('');
                  }}
                >
                  Stop editing
                </button>
              ) : null}
              <button type="submit" disabled={isSavingSession}>
                {isSavingSession ? 'Saving...' : editingSessionId ? 'Save changes' : 'Add session'}
              </button>
            </div>
          </form>

          <div className="session-list">
            {sessions.length === 0 ? (
              <p className="empty-state">No sessions have been scheduled.</p>
            ) : (
              sessions.map((session) => (
                <article className="session-row" key={session.id}>
                  <div className="session-details">
                    <div className="session-title-row">
                      <h3>{session.title}</h3>
                      <span className={`session-status ${session.status}`}>{session.status}</span>
                    </div>
                    <p>
                      {new Intl.DateTimeFormat(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(new Date(session.startsAt))}
                      {' - '}
                      {new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(
                        new Date(session.endsAt),
                      )}
                    </p>
                    <span className="session-meta">
                      {session.courtName} | Capacity {session.capacity}
                    </span>
                  </div>
                  <div className="session-actions">
                    {session.status === 'scheduled' ? (
                      <button
                        className="secondary-button"
                        type="button"
                        onClick={() => startEditingSession(session)}
                      >
                        Edit
                      </button>
                    ) : null}
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={() => updateSessionStatus(session)}
                    >
                      {session.status === 'scheduled' ? 'Cancel' : 'Restore'}
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

      </section>
    </main>
  );
}
