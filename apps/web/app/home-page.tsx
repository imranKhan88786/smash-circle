'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  API_BASE_URL,
  defaultContent,
  SessionRecord,
  SiteContent,
  TournamentRecord,
} from './api';

export function HomePage({
  customerOnly = false,
}: {
  customerOnly?: boolean;
}) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [siteContent, setSiteContent] = useState<SiteContent>(defaultContent);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [tournaments, setTournaments] = useState<TournamentRecord[]>([]);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [scheduleError, setScheduleError] = useState('');
  const [contentError, setContentError] = useState('');
  const [showAccessRequest, setShowAccessRequest] = useState(false);
  const [requestFullName, setRequestFullName] = useState('');
  const [requestEmail, setRequestEmail] = useState('');
  const [requestPhone, setRequestPhone] = useState('9738948943');
  const [requestPurpose, setRequestPurpose] = useState('Tournament access');
  const [requestAccessStatus, setRequestAccessStatus] = useState('');
  useEffect(() => {
    const loadSiteContent = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/site-content`);
        if (!response.ok) {
          throw new Error('Unable to load club information.');
        }

        setSiteContent({ ...defaultContent, ...(await response.json()) });
      } catch (loadError) {
        setContentError(
          loadError instanceof Error ? loadError.message : 'Unable to load club information.',
        );
      }

    };

    const loadSchedule = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/public/sessions`);
        if (!response.ok) {
          throw new Error('The club schedule is temporarily unavailable.');
        }
        setSessions(await response.json());
      } catch (loadError) {
        setScheduleError(
          loadError instanceof Error ? loadError.message : 'Unable to load the club schedule.',
        );
      } finally {
        setScheduleLoading(false);
      }
    };

    const loadTournaments = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/public/tournaments`);
        if (!response.ok) {
          throw new Error('Upcoming tournaments are temporarily unavailable.');
        }
        setTournaments(await response.json());
      } catch {
        setTournaments([]);
      }
    };

    void Promise.all([loadSiteContent(), loadSchedule(), loadTournaments()]);
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: identifier.trim(),
          password,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message ?? 'Login failed');
      }

      localStorage.setItem('smash-circle-token', payload.accessToken);
      router.push(payload.user.role === 'MEMBER' ? '/member' : '/admin');
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Unable to sign in right now.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestAccess = async (event: FormEvent) => {
    event.preventDefault();
    setRequestAccessStatus('');

    try {
      const response = await fetch(`${API_BASE_URL}/auth/request-access`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: requestFullName.trim(),
          email: requestEmail.trim(),
          phone: requestPhone.trim(),
          purpose: requestPurpose.trim(),
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.message ?? 'Unable to send your access request.');
      }

      setRequestAccessStatus(
        `Your request has been sent to the admin team. A WhatsApp notification is queued for +91 9738948943.`,
      );
      setShowAccessRequest(false);
      setRequestFullName('');
      setRequestEmail('');
      setRequestPhone('9738948943');
      setRequestPurpose('Tournament access');
    } catch (requestError) {
      setRequestAccessStatus(
        requestError instanceof Error ? requestError.message : 'Unable to send your request.',
      );
    }
  };

  const clubInitials = siteContent.clubName
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const courtCount = new Set(sessions.map((session) => session.courtName)).size;
  const totalSessionCapacity = sessions.reduce((total, session) => total + session.capacity, 0);
  const scheduleUnavailable = scheduleLoading || Boolean(scheduleError);

  return (
    <main className="page-shell">
      <div className="landing-grid">
        <section className="public-card premium-hero">
          <div className="club-masthead">
            <div className="club-brand">
              <span className="club-mark" aria-hidden="true">{clubInitials}</span>
              <span className="club-name">{siteContent.clubName}</span>
            </div>
            <span className="eyebrow">{siteContent.status}</span>
          </div>

          <div className="brand-lockup" aria-label="Smash Circle brand mark">
            <div className="brand-ring">
              <div className="brand-shuttlecock" aria-hidden="true">
                <span className="shuttle-head" />
                <span className="shuttle-feather feather-one" />
                <span className="shuttle-feather feather-two" />
                <span className="shuttle-feather feather-three" />
                <span className="shuttle-feather feather-four" />
                <span className="shuttle-feather feather-five" />
              </div>
              <div className="brand-wordmark">
                <span className="brand-word smash">SMASH</span>
                <span className="brand-word circle">CIRCLE</span>
              </div>
            </div>
          </div>

          {siteContent.heroImageUrl ? (
            <div className="customer-hero-image">
              <img src={siteContent.heroImageUrl} alt={`${siteContent.clubName} hero`} />
            </div>
          ) : null}

          <div className="hero-copy">
            <p className="hero-kicker">Premium badminton club</p>
            <p className="lead">{siteContent.headline}</p>
            <p className="muted-line">{siteContent.tagline}</p>
          </div>
          {contentError ? (
            <div className="error-box content-load-error" role="alert">
              {contentError}
            </div>
          ) : null}

          <div className="hero-metrics">
            <div>
              <strong>{scheduleUnavailable ? '—' : sessions.length}</strong>
              <span>upcoming sessions</span>
            </div>
            <div>
              <strong>{scheduleUnavailable ? '—' : courtCount}</strong>
              <span>courts in rotation</span>
            </div>
            <div>
              <strong>{scheduleUnavailable ? '—' : totalSessionCapacity}</strong>
              <span>total session capacity</span>
            </div>
          </div>

          <section className="club-gallery" aria-labelledby="club-gallery-title">
            <div className="public-section-heading">
              <div>
                <span className="eyebrow">Club moments</span>
                <h2 id="club-gallery-title">Around the club</h2>
              </div>
            </div>
            <div className="gallery-grid">
              <figure className="gallery-card gallery-card-large">
                <img
                  src="https://images.unsplash.com/photo-1547347298-4074fc3086f0?auto=format&fit=crop&w=900&q=80"
                  alt="Badminton club members standing together"
                />
                <figcaption>Group training session</figcaption>
              </figure>
              <figure className="gallery-card">
                <img
                  src="https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=900&q=80"
                  alt="Badminton players during a match"
                />
                <figcaption>Tournament energy</figcaption>
              </figure>
              <figure className="gallery-card">
                <img
                  src="https://images.unsplash.com/photo-1521417531038-92838fbc7d3e?auto=format&fit=crop&w=900&q=80"
                  alt="Players celebrating after a game"
                />
                <figcaption>Club celebrations</figcaption>
              </figure>
            </div>

          </section>

          {siteContent.announcement ? (
            <div className="announcement-banner" role="note">
              <span className="eyebrow">Tournament info</span>
              <p>{siteContent.announcement}</p>
            </div>
          ) : null}

          <section className="public-schedule" aria-labelledby="schedule-title">
            <div className="public-section-heading">
              <div>
                <span className="eyebrow">On court</span>
                <h2 id="schedule-title">{siteContent.schedule}</h2>
              </div>
              <span className="session-count">{sessions.length} scheduled</span>
            </div>
            {scheduleLoading ? <p className="empty-state">Loading the latest schedule...</p> : null}
            {scheduleError ? <div className="error-box" role="alert">{scheduleError}</div> : null}
            {!scheduleLoading && !scheduleError && sessions.length === 0 ? (
              <p className="empty-state">No upcoming sessions yet. Check back soon.</p>
            ) : null}
            <div className="public-session-list">
              {sessions.map((session) => (
                <article className="public-session" key={session.id}>
                  <div className="session-date">
                    <strong>{new Intl.DateTimeFormat(undefined, { day: '2-digit' }).format(new Date(session.startsAt))}</strong>
                    <span>{new Intl.DateTimeFormat(undefined, { month: 'short' }).format(new Date(session.startsAt))}</span>
                  </div>
                  <div className="public-session-info">
                    <h3>{session.title}</h3>
                    <p>{session.courtName} · {new Intl.DateTimeFormat(undefined, { weekday: 'short', timeStyle: 'short' }).format(new Date(session.startsAt))}</p>
                  </div>
                  <span className="session-capacity">{session.capacity} capacity</span>
                </article>
              ))}
            </div>
          </section>
          <section className="public-schedule" aria-labelledby="tournaments-title">
            <div className="public-section-heading">
              <div>
                <span className="eyebrow">Competitive play</span>
                <h2 id="tournaments-title">Upcoming tournaments</h2>
              </div>
              <span className="session-count">{tournaments.length} upcoming</span>
            </div>
            {tournaments.length === 0 ? (
              <p className="empty-state">No upcoming tournaments are listed.</p>
            ) : (
              <div className="public-session-list">
                {tournaments.map((tournament) => (
                  <article className="public-session-card" key={tournament.id}>
                    <div>
                      <strong>{tournament.title}</strong>
                      <p>
                        {new Intl.DateTimeFormat(undefined, {
                          dateStyle: 'full',
                          timeStyle: 'short',
                        }).format(new Date(tournament.startsAt))}
                      </p>
                      <span className="session-meta">
                        {tournament.venue} · {tournament.gamesPlayed} games played
                      </span>
                    </div>
                    <div className="tournament-roster">
                      <strong>Team members</strong>
                      {tournament.teamMembers.length === 0 ? (
                        <span>Roster to be announced</span>
                      ) : (
                        tournament.teamMembers.map((member) => (
                          <span key={member.id}>
                            {member.name} · {member.role}
                          </span>
                        ))
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </section>

        <section className="login-card login-inline">
          <span className="eyebrow">
            {customerOnly ? 'Player access' : 'Club operations'}
          </span>
          <h2>{customerOnly ? 'Welcome to the club' : 'Sign in'}</h2>
          <p className="subtitle">
            {customerOnly
              ? 'Sign in to reserve sessions and view your player dashboard.'
              : 'Manage the club website and court schedule.'}
          </p>
          <Link className="member-link" href="/member">
            Member sign in
          </Link>
          <p className="member-link-hint">
            Sign in or create a player account to reserve sessions.
          </p>

          {!customerOnly ? (
            <>
              <div className="access-request-toggle">
                <button
                  type="button"
                  className="secondary-button full-width-button"
                  onClick={() => setShowAccessRequest((current) => !current)}
                >
                  {showAccessRequest ? 'Hide request form' : 'Request access'}
                </button>
              </div>

              {showAccessRequest ? (
                <form className="request-access-form" onSubmit={handleRequestAccess}>
                  <label className="form-field">
                    <span>Full name</span>
                    <input value={requestFullName} onChange={(event) => setRequestFullName(event.target.value)} placeholder="Your name" required />
                  </label>
                  <label className="form-field">
                    <span>Email</span>
                    <input type="email" value={requestEmail} onChange={(event) => setRequestEmail(event.target.value)} placeholder="you@example.com" required />
                  </label>
                  <label className="form-field">
                    <span>Mobile number</span>
                    <input value={requestPhone} onChange={(event) => setRequestPhone(event.target.value)} placeholder="9738948943" required />
                  </label>
                  <label className="form-field">
                    <span>Purpose</span>
                    <input value={requestPurpose} onChange={(event) => setRequestPurpose(event.target.value)} placeholder="Tournament access" required />
                  </label>
                  {requestAccessStatus ? <div className="success-box">{requestAccessStatus}</div> : null}
                  <button type="submit">Send request</button>
                </form>
              ) : null}

              <form className="login-form" onSubmit={handleSubmit}>
                <label className="form-field">
                  <span>Username or email</span>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    placeholder="Username or email"
                  />
                </label>

                <label className="form-field">
                  <span>Password</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Password"
                  />
                </label>

                {error ? <div className="error-box">{error}</div> : null}

                <button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Signing in...' : 'Admin login'}
                </button>
              </form>
            </>
          ) : null}
        </section>
      </div>
    </main>
  );
}

