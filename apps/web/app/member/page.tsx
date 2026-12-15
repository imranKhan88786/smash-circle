'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  API_BASE_URL,
  DailyGameRecord,
  SessionRecord,
  TournamentRecord,
} from '../api';

type MemberProfile = {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: string;
};

type Registration = {
  sessionId: string;
  status: string;
};

export default function MemberPage() {
  const [member, setMember] = useState<MemberProfile | null>(null);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [tournaments, setTournaments] = useState<TournamentRecord[]>([]);
  const [dailyGames, setDailyGames] = useState<DailyGameRecord[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busySessionId, setBusySessionId] = useState('');
  const [error, setError] = useState('');
  const [view, setView] = useState<'all' | 'reserved'>('all');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('smash-circle-token');
    if (!token) return;

    Promise.all([
      fetch(`${API_BASE_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } }),
      fetch(`${API_BASE_URL}/public/sessions`),
      fetch(`${API_BASE_URL}/sessions/me/registrations`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`${API_BASE_URL}/public/tournaments`),
      fetch(`${API_BASE_URL}/daily-games`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ])
      .then(async ([profileResponse, sessionsResponse, registrationsResponse, tournamentsResponse, dailyGamesResponse]) => {
        if (!profileResponse.ok || !sessionsResponse.ok || !registrationsResponse.ok || !tournamentsResponse.ok || !dailyGamesResponse.ok) {
          throw new Error('Your sign-in has expired. Please sign in again.');
        }
        const profile: MemberProfile = await profileResponse.json();
        if (profile.role !== 'MEMBER') {
          window.location.assign('/admin');
          return;
        }
        setMember(profile);
        setSessions(await sessionsResponse.json());
        setRegistrations(await registrationsResponse.json());
        setTournaments(await tournamentsResponse.json());
        setDailyGames(await dailyGamesResponse.json());
      })
      .catch((loadError) => {
        localStorage.removeItem('smash-circle-token');
        setError(loadError instanceof Error ? loadError.message : 'Unable to load your account.');
      });
  }, []);

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/${isRegistering ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isRegistering
            ? { fullName, username, email, password }
            : { email: identifier, password },
        ),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(typeof payload.message === 'string' ? payload.message : 'Unable to sign in.');
      }
      localStorage.setItem('smash-circle-token', payload.accessToken);
      if (payload.user.role !== 'MEMBER') {
        window.location.assign('/admin');
        return;
      }
      window.location.assign('/member');
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const reserveSession = async (session: SessionRecord) => {
    const token = localStorage.getItem('smash-circle-token');
    setBusySessionId(session.id);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/sessions/${session.id}/registrations`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(typeof payload.message === 'string' ? payload.message : 'Unable to reserve this session.');
      }
      setRegistrations((current) =>
        current.some((item) => item.sessionId === session.id)
          ? current
          : [...current, payload],
      );
    } catch (reserveError) {
      setError(reserveError instanceof Error ? reserveError.message : 'Unable to reserve this session.');
    } finally {
      setBusySessionId('');
    }
  };

  const signOut = () => {
    localStorage.removeItem('smash-circle-token');
    setMember(null);
    setRegistrations([]);
  };

  if (!member) {
    return (
      <main className="page-shell member-shell">
        <section className="login-card member-auth">
          <Link className="back-link" href="/">← Smash Circle</Link>
          <span className="eyebrow">Player account</span>
          <h1>{isRegistering ? 'Join the club' : 'Welcome back'}</h1>
          <p className="subtitle">{isRegistering ? 'Create an account to reserve your place on court.' : 'Sign in to manage your session reservations.'}</p>
          <div className="auth-switch" role="group" aria-label="Account action">
            <button type="button" className={!isRegistering ? 'selected' : ''} onClick={() => setIsRegistering(false)}>Sign in</button>
            <button type="button" className={isRegistering ? 'selected' : ''} onClick={() => setIsRegistering(true)}>Create account</button>
          </div>
          <form className="login-form" onSubmit={handleAuth}>
            {isRegistering ? (
              <>
                <label className="form-field"><span>Full name</span><input required value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" /></label>
                <label className="form-field"><span>Username</span><input required minLength={3} value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" /></label>
                <label className="form-field"><span>Email</span><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></label>
              </>
            ) : (
              <label className="form-field"><span>Username or email</span><input required value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete="username" /></label>
            )}
            <label className="form-field"><span>Password</span><input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isRegistering ? 'new-password' : 'current-password'} /></label>
            {error ? <div className="error-box" role="alert">{error}</div> : null}
            <button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Please wait...' : isRegistering ? 'Create account' : 'Sign in'}</button>
          </form>
        </section>
      </main>
    );
  }

  const visibleSessions = view === 'reserved'
    ? sessions.filter((session) => registrations.some((registration) => registration.sessionId === session.id))
    : sessions;

  return (
    <main className="page-shell">
      <section className="admin-panel member-panel">
        <header className="panel-header">
          <div><span className="eyebrow">Player dashboard</span><h1>{member.fullName}</h1><p className="subtitle">{member.email}</p></div>
          <div className="member-header-actions"><Link className="back-link" href="/">Club home</Link><button type="button" className="logout-button" onClick={signOut}>Sign out</button></div>
        </header>
        <section className="sessions-panel" aria-labelledby="member-sessions-title">
          <div className="sessions-header">
            <div><span className="eyebrow">Your court time</span><h2 id="member-sessions-title">Sessions</h2></div>
            <div className="auth-switch member-view-switch" role="group" aria-label="Session view">
              <button type="button" className={view === 'all' ? 'selected' : ''} onClick={() => setView('all')}>All sessions</button>
              <button type="button" className={view === 'reserved' ? 'selected' : ''} onClick={() => setView('reserved')}>My reservations ({registrations.length})</button>
            </div>
          </div>
          {error ? <div className="error-box" role="alert">{error}</div> : null}
          {visibleSessions.length === 0 ? <p className="empty-state">{view === 'reserved' ? 'You have no reservations yet.' : 'No upcoming sessions are available.'}</p> : null}
          <div className="session-list">
            {visibleSessions.map((session) => {
              const isReserved = registrations.some((registration) => registration.sessionId === session.id);
              return (
                <article className="session-row member-session-row" key={session.id}>
                  <div className="session-details">
                    <div className="session-title-row"><h3>{session.title}</h3>{isReserved ? <span className="session-status">Reserved</span> : null}</div>
                    <p>{new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'short' }).format(new Date(session.startsAt))}</p>
                    <span className="session-meta">{session.courtName} · {session.capacity} player capacity</span>
                  </div>
                  <button type="button" className={isReserved ? 'secondary-button' : ''} disabled={isReserved || busySessionId === session.id} onClick={() => reserveSession(session)}>
                    {isReserved ? 'Reserved' : busySessionId === session.id ? 'Reserving...' : 'Reserve spot'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
        <section className="sessions-panel" aria-labelledby="member-daily-games-title">
          <div className="sessions-header">
            <div>
              <span className="eyebrow">Daily game attendance</span>
              <h2 id="member-daily-games-title">Players by day</h2>
            </div>
            <span className="session-count">{dailyGames.length} games</span>
          </div>
          {dailyGames.length === 0 ? (
            <p className="empty-state">No daily game attendance has been recorded.</p>
          ) : (
            <div className="session-list">
              {dailyGames.map((dailyGame) => (
                <article className="session-row" key={dailyGame.id}>
                  <div className="session-details">
                    <div className="session-title-row">
                      <h3>
                        {new Intl.DateTimeFormat(undefined, {
                          dateStyle: 'full',
                        }).format(new Date(dailyGame.gameDate))}
                      </h3>
                      <span className="session-status">
                        {dailyGame.players.length} attendees
                      </span>
                    </div>
                    <p>{dailyGame.gameTime}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        <section className="sessions-panel" aria-labelledby="member-tournaments-title">
          <div className="sessions-header">
            <div><span className="eyebrow">Competition calendar</span><h2 id="member-tournaments-title">Upcoming tournaments</h2></div>
            <span className="session-count">{tournaments.length} upcoming</span>
          </div>
          {tournaments.length === 0 ? (
            <p className="empty-state">No upcoming tournaments are listed.</p>
          ) : (
            <div className="session-list">
              {tournaments.map((tournament) => (
                <article className="session-row" key={tournament.id}>
                  <div className="session-details">
                    <div className="session-title-row"><h3>{tournament.title}</h3><span className="session-status">{tournament.gamesPlayed} games played</span></div>
                    <p>{new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'short' }).format(new Date(tournament.startsAt))}</p>
                    <span className="session-meta">{tournament.venue}</span>
                    <div className="tournament-roster">
                      <strong>Team members</strong>
                      {tournament.teamMembers.length === 0 ? (
                        <span>Roster to be announced</span>
                      ) : (
                        tournament.teamMembers.map((member) => (
                          <span key={member.id}>{member.name} · {member.role}</span>
                        ))
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}