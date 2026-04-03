import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import { getSocket } from '../utils/socket';

function AccuracyDisplay({ accuracy }) {
  if (accuracy === null || accuracy === undefined) {
    return <span className="lb-accuracy pending">PENDING</span>;
  }
  const cls = accuracy >= 80 ? 'high' : accuracy >= 50 ? 'mid' : 'low';
  return <span className={`lb-accuracy ${cls}`}>{accuracy.toFixed(2)}%</span>;
}

function RankDisplay({ rank }) {
  if (rank === 1) return <span className="lb-rank rank-1">🥇</span>;
  if (rank === 2) return <span className="lb-rank rank-2">🥈</span>;
  if (rank === 3) return <span className="lb-rank rank-3">🥉</span>;
  return <span className="lb-rank rank-other">#{rank}</span>;
}

export default function LeaderboardPage() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);

  const sortTeams = (list) => {
    const scored = list.filter((t) => t.accuracy !== null).sort((a, b) => b.accuracy - a.accuracy);
    const pending = list.filter((t) => t.accuracy === null);
    return [...scored, ...pending];
  };

  const fetchLeaderboard = useCallback(async () => {
    try {
      const { data } = await api.get('/teams/leaderboard');
      setTeams(sortTeams(data));
    } catch (err) {
      console.error('Failed to fetch leaderboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();

    const socket = getSocket();

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    if (socket.connected) setConnected(true);

    // Live update handler
    socket.on('team-update', (updatedTeam) => {
      setLastUpdate(new Date());
      setTeams((prev) => {
        const exists = prev.find((t) => t.teamId === updatedTeam.teamId);
        const updated = exists
          ? prev.map((t) => (t.teamId === updatedTeam.teamId ? { ...t, ...updatedTeam } : t))
          : [...prev, updatedTeam];
        return sortTeams(updated);
      });
    });

    return () => {
      socket.off('team-update');
      socket.off('connect');
      socket.off('disconnect');
    };
  }, [fetchLeaderboard]);

  return (
    <div className="page page-wide">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div className="page-title">Leader<span className="accent">board</span></div>
            <div className="page-subtitle">
              {lastUpdate
                ? `Last updated ${lastUpdate.toLocaleTimeString()}`
                : 'Live accuracy rankings'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span className={`live-badge`}>
              <span className="live-dot" style={{ background: connected ? 'var(--accent)' : 'var(--danger)' }} />
              {connected ? 'LIVE' : 'OFFLINE'}
            </span>
            <button className="btn btn-outline btn-sm" onClick={fetchLeaderboard}>
              ↻ Refresh
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading-full">
          <span className="spinner" style={{ width: '32px', height: '32px', borderWidth: '3px' }} />
          Loading leaderboard...
        </div>
      ) : teams.length === 0 ? (
        <div className="card">
          <div className="no-data">
            <div className="no-data-icon">🏆</div>
            <div className="no-data-title">No Teams Yet</div>
            <p className="text-muted">Be the first to register and submit!</p>
          </div>
        </div>
      ) : (
        <div className="leaderboard">
          {teams.map((team, idx) => {
            const rank = idx + 1;
            const hasScore = team.accuracy !== null;
            return (
              <div key={team.teamId} className={`lb-row ${team.isDisqualified ? 'dq' : ''}`}>
                <RankDisplay rank={rank} />
                <div>
                  <div className="lb-team-name">
                    {team.name}
                    {team.isDisqualified && (
                      <span className="dq-badge" style={{ marginLeft: '10px' }}>DQ</span>
                    )}
                  </div>
                  {team.members?.length > 0 && (
                    <div className="lb-team-members">{team.members.join(', ')}</div>
                  )}
                  {hasScore && (
                    <div className="lb-bar-wrap" style={{ marginTop: '8px', width: '160px' }}>
                      <div
                        className="lb-bar"
                        style={{
                          width: `${team.accuracy}%`,
                          background: team.accuracy >= 80
                            ? 'var(--accent)'
                            : team.accuracy >= 50
                            ? 'var(--warning)'
                            : 'var(--danger)',
                        }}
                      />
                    </div>
                  )}
                </div>
                <AccuracyDisplay accuracy={team.accuracy} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
