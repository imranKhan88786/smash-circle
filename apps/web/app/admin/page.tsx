'use client';

import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  API_BASE_URL,
  DailyGameRecord,
  defaultContent,
  SessionRecord,
  SiteContent,
  TournamentRecord,
} from '../api';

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

type TournamentForm = {
  title: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  gamesPlayed: string;
  teamMembers: string;
};

type DailyGameForm = {
  gameDate: string;
  gameTime: string;
  courtCharges: string;
  shuttleCost: string;
};

type DailyGamePlayerForm = {
  id?: string;
  name: string;
  memberType: 'member' | 'non_member';
  paymentStatus: 'paid' | 'unpaid';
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

const emptyTournamentForm: TournamentForm = {
  title: '',
  venue: '',
  startsAt: '',
  endsAt: '',
  gamesPlayed: '0',
  teamMembers: '',
};

const emptyDailyGameForm: DailyGameForm = {
  gameDate: new Date().toISOString().slice(0, 10),
  gameTime: '',
  courtCharges: '',
  shuttleCost: '',
};

const toLocalDateTime = (value: string) => {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

const parseCourtCharges = (value: string) =>
  value
    .split(/[+,]/)
    .map((charge) => Number(charge.trim()))
    .filter((charge) => Number.isFinite(charge));

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [error, setError] = useState('');
  const [siteContent, setSiteContent] = useState<SiteContent>(defaultContent);
  const [saved, setSaved] = useState(false);
  const [isSavingContent, setIsSavingContent] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [contentError, setContentError] = useState('');
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [sessionForm, setSessionForm] = useState<SessionForm>(emptySessionForm);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState('');
  const [isSavingSession, setIsSavingSession] = useState(false);
  const [accessRequests, setAccessRequests] = useState<AccessRequestData[]>([]);
  const [accessRequestError, setAccessRequestError] = useState('');
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [userError, setUserError] = useState('');
  const [tournaments, setTournaments] = useState<TournamentRecord[]>([]);
  const [tournamentForm, setTournamentForm] = useState<TournamentForm>(emptyTournamentForm);
  const [editingTournamentId, setEditingTournamentId] = useState<string | null>(null);
  const [tournamentError, setTournamentError] = useState('');
  const [isSavingTournament, setIsSavingTournament] = useState(false);
  const [dailyGames, setDailyGames] = useState<DailyGameRecord[]>([]);
  const [dailyGameForm, setDailyGameForm] = useState<DailyGameForm>(emptyDailyGameForm);
  const [dailyGamePlayers, setDailyGamePlayers] = useState<DailyGamePlayerForm[]>([]);
  const [guestPlayerName, setGuestPlayerName] = useState('');
  const [dailyGameError, setDailyGameError] = useState('');
  const [dailyGameNotice, setDailyGameNotice] = useState('');
  const [isSavingDailyGame, setIsSavingDailyGame] = useState(false);
  const [editingDailyGameId, setEditingDailyGameId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'admin' | 'customer'>('admin');
  const [activeAdminTab, setActiveAdminTab] = useState<
    'home' | 'website' | 'requests' | 'users' | 'sessions' | 'daily-games' | 'tournaments'
  >('home');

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
      fetch(`${API_BASE_URL}/auth/users`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`${API_BASE_URL}/tournaments`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`${API_BASE_URL}/daily-games`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ])
      .then(async ([profileResponse, sessionsResponse, contentResponse, accessResponse, notificationsResponse, usersResponse, tournamentsResponse, dailyGamesResponse]) => {
        if (!profileResponse.ok || !sessionsResponse.ok || !contentResponse.ok || !accessResponse.ok || !notificationsResponse.ok || !usersResponse.ok || !tournamentsResponse.ok || !dailyGamesResponse.ok) {
          throw new Error('Unable to load admin data');
        }
        setUser(await profileResponse.json());
        setSessions(await sessionsResponse.json());
        setSiteContent({ ...defaultContent, ...(await contentResponse.json()) });
        setAccessRequests(await accessResponse.json());
        setNotifications(await notificationsResponse.json());
        setUsers(await usersResponse.json());
        setTournaments(await tournamentsResponse.json());
        setDailyGames(await dailyGamesResponse.json());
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

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const token = localStorage.getItem('smash-circle-token');
    setContentError('');
    setIsUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const response = await fetch(`${API_BASE_URL}/site-content/image`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload.message === 'string'
            ? payload.message
            : 'Unable to upload the image.',
        );
      }
      setSiteContent({ ...defaultContent, ...payload });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1800);
    } catch (uploadError) {
      setContentError(
        uploadError instanceof Error
          ? uploadError.message
          : 'Unable to upload the image.',
      );
    } finally {
      setIsUploadingImage(false);
      event.target.value = '';
    }
  };

  const handleDeleteImage = async () => {
    const token = localStorage.getItem('smash-circle-token');
    setContentError('');
    setIsUploadingImage(true);
    try {
      const response = await fetch(`${API_BASE_URL}/site-content/image`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload.message === 'string'
            ? payload.message
            : 'Unable to remove the image.',
        );
      }
      setSiteContent({ ...defaultContent, ...payload });
    } catch (deleteError) {
      setContentError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Unable to remove the image.',
      );
    } finally {
      setIsUploadingImage(false);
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

  const handleRequestStatus = async (
    requestId: string,
    status: 'approved' | 'rejected',
  ) => {
    const token = localStorage.getItem('smash-circle-token');
    setAccessRequestError('');
    try {
      const response = await fetch(
        `${API_BASE_URL}/auth/access-requests/${requestId}/${status === 'approved' ? 'approve' : 'reject'}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload.message === 'string'
            ? payload.message
            : `Unable to ${status === 'approved' ? 'approve' : 'reject'} this access request.`,
        );
      }
      setAccessRequests((current) =>
        current.map((item) => (item.id === payload.id ? payload : item)),
      );

      const refreshedNotifications = await fetch(`${API_BASE_URL}/auth/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (refreshedNotifications.ok) {
        setNotifications(await refreshedNotifications.json());
      }
    } catch (requestError) {
      setAccessRequestError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to update this access request.',
      );
    }
  };

  const handleUpdateUser = async (
    userId: string,
    updates: Partial<Pick<UserProfile, 'role' | 'status'>>,
  ) => {
    const token = localStorage.getItem('smash-circle-token');
    setUserError('');
    try {
      const response = await fetch(`${API_BASE_URL}/auth/users/${userId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload.message === 'string' ? payload.message : 'Unable to update this account.',
        );
      }
      setUsers((current) =>
        current.map((item) => (item.id === payload.id ? payload : item)),
      );
    } catch (updateError) {
      setUserError(
        updateError instanceof Error ? updateError.message : 'Unable to update this account.',
      );
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Delete this account? This action cannot be undone.')) {
      return;
    }
    const token = localStorage.getItem('smash-circle-token');
    setUserError('');
    try {
      const response = await fetch(`${API_BASE_URL}/auth/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(
          typeof payload.message === 'string' ? payload.message : 'Unable to delete this account.',
        );
      }
      setUsers((current) => current.filter((item) => item.id !== userId));
    } catch (deleteError) {
      setUserError(
        deleteError instanceof Error ? deleteError.message : 'Unable to delete this account.',
      );
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!window.confirm('Delete this session? This action cannot be undone.')) {
      return;
    }
    const token = localStorage.getItem('smash-circle-token');
    setSessionError('');
    try {
      const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(
          typeof payload.message === 'string' ? payload.message : 'Unable to delete this session.',
        );
      }
      setSessions((current) => current.filter((item) => item.id !== sessionId));
    } catch (deleteError) {
      setSessionError(
        deleteError instanceof Error ? deleteError.message : 'Unable to delete this session.',
      );
    }
  };

  const startEditingTournament = (tournament: TournamentRecord) => {
    setEditingTournamentId(tournament.id);
    setTournamentForm({
      title: tournament.title,
      venue: tournament.venue,
      startsAt: toLocalDateTime(tournament.startsAt),
      endsAt: toLocalDateTime(tournament.endsAt),
      gamesPlayed: String(tournament.gamesPlayed),
      teamMembers: tournament.teamMembers
        .map((member) => `${member.name}${member.role ? ` | ${member.role}` : ''}`)
        .join('\n'),
    });
    setTournamentError('');
  };

  const handleTournamentSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTournamentError('');
    setIsSavingTournament(true);
    const token = localStorage.getItem('smash-circle-token');
    const teamMembers = tournamentForm.teamMembers
      .split('\n')
      .map((line) => {
        const [name, role] = line.split('|');
        return { name: name?.trim() ?? '', role: role?.trim() ?? 'Player' };
      })
      .filter((member) => member.name);

    try {
      const response = await fetch(
        `${API_BASE_URL}/tournaments${editingTournamentId ? `/${editingTournamentId}` : ''}`,
        {
          method: editingTournamentId ? 'PATCH' : 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: tournamentForm.title,
            venue: tournamentForm.venue,
            startsAt: new Date(tournamentForm.startsAt).toISOString(),
            endsAt: new Date(tournamentForm.endsAt).toISOString(),
            gamesPlayed: Number(tournamentForm.gamesPlayed),
            teamMembers,
          }),
        },
      );
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload.message === 'string'
            ? payload.message
            : 'Unable to save this tournament.',
        );
      }
      setTournaments((current) =>
        editingTournamentId
          ? current.map((item) => (item.id === payload.id ? payload : item))
          : [...current, payload],
      );
      setTournamentForm(emptyTournamentForm);
      setEditingTournamentId(null);
    } catch (saveError) {
      setTournamentError(
        saveError instanceof Error ? saveError.message : 'Unable to save this tournament.',
      );
    } finally {
      setIsSavingTournament(false);
    }
  };

  const handleTournamentStatus = async (
    tournamentId: string,
    status: TournamentRecord['status'],
  ) => {
    const token = localStorage.getItem('smash-circle-token');
    setTournamentError('');
    try {
      const response = await fetch(`${API_BASE_URL}/tournaments/${tournamentId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload.message === 'string'
            ? payload.message
            : 'Unable to update this tournament.',
        );
      }
      setTournaments((current) =>
        current.map((item) => (item.id === payload.id ? payload : item)),
      );
    } catch (statusError) {
      setTournamentError(
        statusError instanceof Error
          ? statusError.message
          : 'Unable to update this tournament.',
      );
    }
  };

  const handleDeleteTournament = async (tournamentId: string) => {
    if (!window.confirm('Delete this tournament? This action cannot be undone.')) {
      return;
    }
    const token = localStorage.getItem('smash-circle-token');
    setTournamentError('');
    try {
      const response = await fetch(`${API_BASE_URL}/tournaments/${tournamentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(
          typeof payload.message === 'string'
            ? payload.message
            : 'Unable to delete this tournament.',
        );
      }
      setTournaments((current) => current.filter((item) => item.id !== tournamentId));
    } catch (deleteError) {
      setTournamentError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Unable to delete this tournament.',
      );
    }
  };

  const toggleDailyGamePlayer = (account: UserProfile) => {
    setDailyGamePlayers((current) => {
      const existing = current.find((player) => player.id === account.id);
      if (existing) {
        return current.filter((player) => player.id !== account.id);
      }
      return [
        ...current,
        {
          id: account.id,
          name: account.fullName,
          memberType:
            account.role === 'MEMBER' ||
            account.role === 'ADMIN' ||
            account.role === 'SUPER_ADMIN'
              ? 'member'
              : 'non_member',
          paymentStatus: 'paid',
        },
      ];
    });
  };

  const addGuestPlayer = () => {
    const name = guestPlayerName.trim();
    if (!name) return;
    setDailyGamePlayers((current) => [
      ...current,
      { name, memberType: 'non_member', paymentStatus: 'paid' },
    ]);
    setGuestPlayerName('');
  };

  const updateDailyGamePlayer = (
    index: number,
    updates: Partial<DailyGamePlayerForm>,
  ) => {
    setDailyGamePlayers((current) =>
      current.map((player, playerIndex) =>
        playerIndex === index ? { ...player, ...updates } : player,
      ),
    );
  };

  const removeDailyGamePlayer = (index: number) => {
    setDailyGamePlayers((current) =>
      current.filter((_, playerIndex) => playerIndex !== index),
    );
  };

  const startEditingDailyGame = (dailyGame: DailyGameRecord) => {
    setEditingDailyGameId(dailyGame.id);
    setDailyGameForm({
      gameDate: dailyGame.gameDate.slice(0, 10),
      gameTime: dailyGame.gameTime,
      courtCharges: dailyGame.courtCharges.join('+'),
      shuttleCost: String(dailyGame.shuttleCost),
    });
    setDailyGamePlayers(
      dailyGame.players.map((player) => ({
        id: player.id,
        name: player.name,
        memberType: player.memberType,
        paymentStatus: player.paymentStatus,
      })),
    );
    setDailyGameError('');
  };

  const handleDailyGameSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDailyGameError('');
    setDailyGameNotice('');
    setIsSavingDailyGame(true);
    const token = localStorage.getItem('smash-circle-token');
    const courtCharges = parseCourtCharges(dailyGameForm.courtCharges);
    const shuttleCost = Number(dailyGameForm.shuttleCost);
    const players = dailyGamePlayers.map(({ name, memberType, paymentStatus }) => ({
      name,
      memberType,
      paymentStatus,
    }));

    try {
      const response = await fetch(
        `${API_BASE_URL}/daily-games${editingDailyGameId ? `/${editingDailyGameId}` : ''}`,
        {
          method: editingDailyGameId ? 'PATCH' : 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            gameDate: `${dailyGameForm.gameDate}T12:00:00Z`,
            gameTime: dailyGameForm.gameTime,
            courtCharges,
            shuttleCost,
            players,
          }),
        },
      );
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload.message === 'string'
            ? payload.message
            : 'Unable to save this daily game.',
        );
      }
      setDailyGames((current) =>
        editingDailyGameId
          ? current.map((item) => (item.id === payload.id ? payload : item))
          : [payload, ...current],
      );
      setDailyGameForm(emptyDailyGameForm);
      setDailyGamePlayers([]);
      setEditingDailyGameId(null);
      setDailyGameNotice('Daily game saved.');
    } catch (saveError) {
      setDailyGameError(
        saveError instanceof Error
          ? saveError.message
          : 'Unable to save this daily game.',
      );
    } finally {
      setIsSavingDailyGame(false);
    }
  };

  const handlePostDailyGame = async (dailyGameId: string) => {
    const token = localStorage.getItem('smash-circle-token');
    setDailyGameError('');
    setDailyGameNotice('');
    try {
      const response = await fetch(`${API_BASE_URL}/daily-games/${dailyGameId}/post`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload.message === 'string'
            ? payload.message
            : 'Unable to prepare this WhatsApp update.',
        );
      }
      setDailyGames((current) =>
        current.map((item) => (item.id === payload.id ? payload : item)),
      );
      window.open(
        `https://api.whatsapp.com/send?text=${encodeURIComponent(payload.message)}`,
        '_blank',
        'noopener,noreferrer',
      );
      setDailyGameNotice('WhatsApp share opened. Choose the game group to post.');
    } catch (postError) {
      setDailyGameError(
        postError instanceof Error
          ? postError.message
          : 'Unable to prepare this WhatsApp update.',
      );
    }
  };

  const handleCopyDailyGame = async (message: string) => {
    setDailyGameError('');
    setDailyGameNotice('');
    try {
      await navigator.clipboard.writeText(message);
      setDailyGameNotice('Message copied.');
    } catch {
      setDailyGameError('Clipboard access is unavailable. Use the WhatsApp share button.');
    }
  };

  const handleDeleteDailyGame = async (dailyGameId: string) => {
    if (!window.confirm('Delete this daily game? This action cannot be undone.')) {
      return;
    }
    const token = localStorage.getItem('smash-circle-token');
    setDailyGameError('');
    try {
      const response = await fetch(`${API_BASE_URL}/daily-games/${dailyGameId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(
          typeof payload.message === 'string'
            ? payload.message
            : 'Unable to delete this daily game.',
        );
      }
      setDailyGames((current) => current.filter((item) => item.id !== dailyGameId));
    } catch (deleteError) {
      setDailyGameError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Unable to delete this daily game.',
      );
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('smash-circle-token');
    router.replace('/');
  };

  const dailyGameCourtCharges = parseCourtCharges(dailyGameForm.courtCharges);
  const dailyGameTotal =
    dailyGameCourtCharges.reduce((sum, charge) => sum + charge, 0) +
    (Number(dailyGameForm.shuttleCost) || 0);
  const dailyGamePerPerson =
    dailyGamePlayers.length > 0
      ? Math.round((dailyGameTotal / dailyGamePlayers.length) * 100) / 100
      : 0;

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
          <div className="admin-header-actions">
            <div className="auth-switch admin-view-switch" role="tablist" aria-label="Dashboard view">
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'admin'}
                className={activeView === 'admin' ? 'selected' : ''}
                onClick={() => setActiveView('admin')}
              >
                Admin
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'customer'}
                className={activeView === 'customer' ? 'selected' : ''}
                onClick={() => setActiveView('customer')}
              >
                Customer app
              </button>
            </div>
            <button type="button" className="logout-button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>

        {activeView === 'admin' ? (
          <>
        <nav className="admin-tab-nav" aria-label="Admin sections">
          {[
            ['home', 'Home'],
            ['website', 'Website'],
            ['requests', 'Requests'],
            ['users', 'Users'],
            ['sessions', 'Sessions'],
            ['daily-games', 'Daily calculation'],
            ['tournaments', 'Tournaments'],
          ].map(([id, label]) => (
            <button
              type="button"
              key={id}
              className={activeAdminTab === id ? 'selected' : ''}
              onClick={() =>
                setActiveAdminTab(
                  id as
                    | 'home'
                    | 'website'
                    | 'requests'
                    | 'users'
                    | 'sessions'
                    | 'daily-games'
                    | 'tournaments',
                )
              }
            >
              {label}
            </button>
          ))}
        </nav>

        {activeAdminTab === 'home' ? (
          <>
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
          </>
        ) : null}

        {activeAdminTab === 'website' ? (
          <>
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
            <div className="form-field full-width">
              <span>Customer homepage image</span>
              {siteContent.heroImageUrl ? (
                <img
                  className="admin-image-preview"
                  src={siteContent.heroImageUrl}
                  alt="Customer homepage preview"
                />
              ) : null}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageUpload}
                disabled={isUploadingImage}
              />
              <small>JPEG, PNG or WebP, up to 5 MB.</small>
              {siteContent.heroImageUrl ? (
                <button
                  className="secondary-button"
                  type="button"
                  onClick={handleDeleteImage}
                  disabled={isUploadingImage}
                >
                  Remove image
                </button>
              ) : null}
            </div>
          </div>

          <div className="admin-actions">
            <button type="button" onClick={handleSave} disabled={isSavingContent}>
              {isSavingContent ? 'Saving...' : saved ? 'Saved' : 'Publish website content'}
            </button>
          </div>
          {contentError ? <div className="error-box" role="alert">{contentError}</div> : null}
        </div>
          </>
        ) : null}

        {activeAdminTab === 'requests' ? (
          <>
        <section className="editor-panel access-requests-panel">
          <div className="sessions-header">
            <div>
              <span className="eyebrow">Access control</span>
              <h2>Platform requests</h2>
            </div>
            <span className="session-count">{accessRequests.filter((item) => item.status === 'pending').length} pending</span>
          </div>
          {accessRequestError ? (
            <div className="error-box" role="alert">
              {accessRequestError}
            </div>
          ) : null}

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
                      <>
                        <button type="button" onClick={() => handleRequestStatus(request.id, 'approved')}>Approve</button>
                        <button type="button" className="secondary-button" onClick={() => handleRequestStatus(request.id, 'rejected')}>Reject</button>
                      </>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
          </>
        ) : null}

        {activeAdminTab === 'users' ? (
          <>
        <section className="editor-panel">
          <div className="sessions-header">
            <div>
              <span className="eyebrow">Account control</span>
              <h2>User accounts</h2>
            </div>
            <span className="session-count">{users.length} accounts</span>
          </div>
          {userError ? <div className="error-box">{userError}</div> : null}
          <div className="request-list">
            {users.length === 0 ? (
              <p className="empty-state">No user accounts found.</p>
            ) : (
              users.map((account) => (
                <div key={account.id} className="request-card">
                  <div>
                    <strong>{account.fullName}</strong>
                    <p>{account.email}</p>
                    <small>@{account.username}</small>
                  </div>
                  <div className="request-meta">
                    <label className="form-field">
                      <span>Role</span>
                      <select
                        value={account.role}
                        disabled={
                          account.username === 'imran' || account.id === user?.id
                        }
                        onChange={(event) =>
                          handleUpdateUser(account.id, { role: event.target.value })
                        }
                      >
                        <option value="MEMBER">Member</option>
                        <option value="ADMIN">Admin</option>
                        <option value="SUPER_ADMIN">Super admin</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      className="secondary-button"
                      disabled={
                        account.username === 'imran' || account.id === user?.id
                      }
                      onClick={() =>
                        handleUpdateUser(account.id, {
                          status: account.status === 'active' ? 'inactive' : 'active',
                        })
                      }
                    >
                      {account.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      className="secondary-button"
                      disabled={account.username === 'imran' || account.id === user?.id}
                      onClick={() => handleDeleteUser(account.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
          </>
        ) : null}

        {activeAdminTab === 'sessions' ? (
          <>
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
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={() => handleDeleteSession(session.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
          </>
        ) : null}

        {activeAdminTab === 'daily-games' ? (
          <>
        <section className="sessions-panel" aria-labelledby="daily-games-heading">
          <div className="sessions-header">
            <div>
              <span className="eyebrow">Daily game calculation</span>
              <h2 id="daily-games-heading">Today&apos;s game update</h2>
            </div>
            <span className="session-count">{dailyGames.length} records</span>
          </div>

          <form className="session-form" onSubmit={handleDailyGameSubmit}>
            <h3>{editingDailyGameId ? 'Edit daily game' : 'Calculate today&apos;s game'}</h3>
            <div className="form-grid">
              <label className="form-field">
                <span>Game date</span>
                <input
                  required
                  type="date"
                  value={dailyGameForm.gameDate}
                  onChange={(event) =>
                    setDailyGameForm((current) => ({
                      ...current,
                      gameDate: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="form-field full-width">
                <span>Total game time / court details</span>
                <input
                  required
                  value={dailyGameForm.gameTime}
                  onChange={(event) =>
                    setDailyGameForm((current) => ({
                      ...current,
                      gameTime: event.target.value,
                    }))
                  }
                  placeholder="Court 7 (pre-booked)+ Court 6 (1.5hr)+Shuttle"
                />
              </label>
              <label className="form-field">
                <span>Court charges (₹, separated by + or comma)</span>
                <input
                  required
                  value={dailyGameForm.courtCharges}
                  onChange={(event) =>
                    setDailyGameForm((current) => ({
                      ...current,
                      courtCharges: event.target.value,
                    }))
                  }
                  placeholder="600+450"
                />
              </label>
              <label className="form-field">
                <span>Shuttle charges (₹)</span>
                <input
                  required
                  min="0"
                  step="1"
                  type="number"
                  value={dailyGameForm.shuttleCost}
                  onChange={(event) =>
                    setDailyGameForm((current) => ({
                      ...current,
                      shuttleCost: event.target.value,
                    }))
                  }
                  placeholder="220"
                />
              </label>
            </div>

            <div className="daily-game-player-controls">
              <strong>Select players who came</strong>
              <div className="player-selector">
                {users.map((account) => {
                  const selected = dailyGamePlayers.some(
                    (player) => player.id === account.id,
                  );
                  return (
                    <button
                      type="button"
                      key={account.id}
                      className={selected ? 'selected' : 'secondary-button'}
                      onClick={() => toggleDailyGamePlayer(account)}
                    >
                      {selected ? '✓ ' : ''}{account.fullName}
                    </button>
                  );
                })}
              </div>
              <div className="guest-player-row">
                <input
                  value={guestPlayerName}
                  onChange={(event) => setGuestPlayerName(event.target.value)}
                  placeholder="Add a guest player"
                />
                <button type="button" className="secondary-button" onClick={addGuestPlayer}>
                  Add guest
                </button>
              </div>
            </div>

            <div className="daily-game-player-list">
              {dailyGamePlayers.length === 0 ? (
                <p className="empty-state">Select at least one player.</p>
              ) : (
                dailyGamePlayers.map((player, index) => (
                  <div className="daily-game-player" key={player.id ?? `${player.name}-${index}`}>
                    <strong>{player.name}</strong>
                    <label className="form-field">
                      <span>Player type</span>
                      <select
                        value={player.memberType}
                        onChange={(event) =>
                          updateDailyGamePlayer(index, {
                            memberType: event.target.value as
                              | 'member'
                              | 'non_member',
                          })
                        }
                      >
                        <option value="member">Insider / monthly member</option>
                        <option value="non_member">Outsider / one-hour player</option>
                      </select>
                    </label>
                    <label className="form-field">
                      <span>Payment</span>
                      <select
                        value={player.paymentStatus}
                        onChange={(event) =>
                          updateDailyGamePlayer(index, {
                            paymentStatus: event.target.value as 'paid' | 'unpaid',
                          })
                        }
                      >
                        <option value="paid">Paid</option>
                        <option value="unpaid">Pending</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => removeDailyGamePlayer(index)}
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="cost-preview">
              <span>Total: ₹{dailyGameTotal}</span>
              <span>
                Per person: ₹{dailyGamePerPerson} ({dailyGamePlayers.length} players)
              </span>
            </div>
            {dailyGameError ? <div className="error-box">{dailyGameError}</div> : null}
            {dailyGameNotice ? <div className="success-box">{dailyGameNotice}</div> : null}
            <div className="admin-actions">
              {editingDailyGameId ? (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setEditingDailyGameId(null);
                    setDailyGameForm(emptyDailyGameForm);
                    setDailyGamePlayers([]);
                    setDailyGameError('');
                  }}
                >
                  Stop editing
                </button>
              ) : null}
              <button type="submit" disabled={isSavingDailyGame}>
                {isSavingDailyGame
                  ? 'Saving...'
                  : editingDailyGameId
                    ? 'Save daily game'
                    : 'Save calculation'}
              </button>
            </div>
          </form>

          <div className="session-list">
            {dailyGames.length === 0 ? (
              <p className="empty-state">No daily game records yet.</p>
            ) : (
              dailyGames.map((dailyGame) => (
                <article className="session-row" key={dailyGame.id}>
                  <div className="session-details">
                    <div className="session-title-row">
                      <h3>
                        {new Intl.DateTimeFormat(undefined, {
                          dateStyle: 'full',
                        }).format(new Date(dailyGame.gameDate))}
                      </h3>
                      {dailyGame.postedAt ? (
                        <span className="session-status">Posted</span>
                      ) : null}
                    </div>
                    <p>{dailyGame.gameTime}</p>
                    <span className="session-meta">
                      {dailyGame.players.length} players · ₹{dailyGame.totalCost} total ·
                      ₹{dailyGame.perPersonCost} per person
                    </span>
                    <pre className="daily-game-message">{dailyGame.message}</pre>
                  </div>
                  <div className="session-actions">
                    <button
                      type="button"
                      onClick={() => handlePostDailyGame(dailyGame.id)}
                    >
                      Share to WhatsApp
                    </button>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => handleCopyDailyGame(dailyGame.message)}
                    >
                      Copy message
                    </button>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => startEditingDailyGame(dailyGame)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => handleDeleteDailyGame(dailyGame.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
          </>
        ) : null}

        {activeAdminTab === 'tournaments' ? (
          <>
        <section className="sessions-panel" aria-labelledby="tournaments-heading">
          <div className="sessions-header">
            <div>
              <span className="eyebrow">Tournament control</span>
              <h2 id="tournaments-heading">Tournaments</h2>
            </div>
            <span className="session-count">{tournaments.length} tournaments</span>
          </div>

          <form className="session-form" onSubmit={handleTournamentSubmit}>
            <h3>{editingTournamentId ? 'Edit tournament' : 'Add a tournament'}</h3>
            <div className="form-grid">
              <label className="form-field">
                <span>Tournament title</span>
                <input
                  required
                  value={tournamentForm.title}
                  onChange={(event) =>
                    setTournamentForm((current) => ({ ...current, title: event.target.value }))
                  }
                  placeholder="City doubles championship"
                />
              </label>
              <label className="form-field">
                <span>Venue</span>
                <input
                  required
                  value={tournamentForm.venue}
                  onChange={(event) =>
                    setTournamentForm((current) => ({ ...current, venue: event.target.value }))
                  }
                  placeholder="Smash Circle Arena"
                />
              </label>
              <label className="form-field">
                <span>Starts</span>
                <input
                  required
                  type="datetime-local"
                  value={tournamentForm.startsAt}
                  onChange={(event) =>
                    setTournamentForm((current) => ({ ...current, startsAt: event.target.value }))
                  }
                />
              </label>
              <label className="form-field">
                <span>Ends</span>
                <input
                  required
                  type="datetime-local"
                  value={tournamentForm.endsAt}
                  onChange={(event) =>
                    setTournamentForm((current) => ({ ...current, endsAt: event.target.value }))
                  }
                />
              </label>
              <label className="form-field">
                <span>Games played</span>
                <input
                  required
                  min="0"
                  step="1"
                  type="number"
                  value={tournamentForm.gamesPlayed}
                  onChange={(event) =>
                    setTournamentForm((current) => ({
                      ...current,
                      gamesPlayed: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="form-field full-width">
                <span>Team members (one per line: Name | Role)</span>
                <textarea
                  value={tournamentForm.teamMembers}
                  onChange={(event) =>
                    setTournamentForm((current) => ({
                      ...current,
                      teamMembers: event.target.value,
                    }))
                  }
                  placeholder={'Aarav Shah | Captain\nMeera Patel | Player'}
                />
              </label>
            </div>
            {tournamentError ? <div className="error-box">{tournamentError}</div> : null}
            <div className="admin-actions">
              {editingTournamentId ? (
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => {
                    setEditingTournamentId(null);
                    setTournamentForm(emptyTournamentForm);
                    setTournamentError('');
                  }}
                >
                  Stop editing
                </button>
              ) : null}
              <button type="submit" disabled={isSavingTournament}>
                {isSavingTournament
                  ? 'Saving...'
                  : editingTournamentId
                    ? 'Save tournament'
                    : 'Add tournament'}
              </button>
            </div>
          </form>

          <div className="session-list">
            {tournaments.length === 0 ? (
              <p className="empty-state">No tournaments have been added.</p>
            ) : (
              tournaments.map((tournament) => (
                <article className="session-row" key={tournament.id}>
                  <div className="session-details">
                    <div className="session-title-row">
                      <h3>{tournament.title}</h3>
                      <span className={`session-status ${tournament.status}`}>
                        {tournament.status}
                      </span>
                    </div>
                    <p>
                      {new Intl.DateTimeFormat(undefined, {
                        dateStyle: 'full',
                        timeStyle: 'short',
                      }).format(new Date(tournament.startsAt))}
                    </p>
                    <span className="session-meta">
                      {tournament.venue} · {tournament.gamesPlayed} games played
                    </span>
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
                  </div>
                  <div className="session-actions">
                    <label className="form-field">
                      <span>Status</span>
                      <select
                        value={tournament.status}
                        onChange={(event) =>
                          handleTournamentStatus(
                            tournament.id,
                            event.target.value as TournamentRecord['status'],
                          )
                        }
                      >
                        <option value="upcoming">Upcoming</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </label>
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={() => startEditingTournament(tournament)}
                    >
                      Edit
                    </button>
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={() => handleDeleteTournament(tournament.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
          </>
        ) : null}

          </>
        ) : (
          <section className="customer-preview-panel" aria-label="Customer-facing app preview">
            <iframe
              className="customer-preview-frame"
              src="/customer"
              title="Customer-facing Smash Circle app"
            />
          </section>
        )}

      </section>
    </main>
  );
}
