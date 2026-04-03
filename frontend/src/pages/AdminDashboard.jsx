import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export default function AdminDashboard() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const goldenRef = useRef(null);

  const [data, setData] = useState({ teams: [], golden: null });
  const [loading, setLoading] = useState(true);
  const [goldenFile, setGoldenFile] = useState(null);
  const [goldenLoading, setGoldenLoading] = useState(false);
  const [recalcLoading, setRecalcLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [actionLoading, setActionLoading] = useState({});

  if (!isAdmin) {
    navigate('/admin/login');
    return null;
  }

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 4000);
  };

  const fetchData = async () => {
    try {
      const { data: res } = await api.get('/admin/teams');
      setData(res);
    } catch (err) {
      showMsg('error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleGoldenUpload = async () => {
    if (!goldenFile) return showMsg('error', 'Select a golden image first');
    setGoldenLoading(true);
    try {
      const form = new FormData();
      form.append('image', goldenFile);
      const { data: res } = await api.post('/admin/golden', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showMsg('success', res.message);
      setGoldenFile(null);
      fetchData();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Upload failed');
    } finally {
      setGoldenLoading(false);
    }
  };

  const handleRecalculate = async () => {
    setRecalcLoading(true);
    try {
      const { data: res } = await api.post('/admin/recalculate');
      showMsg('success', res.message);
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Recalculation failed');
    } finally {
      setRecalcLoading(false);
    }
  };

  const handleDisqualify = async (id, name, isDisqualified) => {
    setActionLoading((p) => ({ ...p, [id]: true }));
    try {
      const { data: res } = await api.put(`/admin/team/${id}/disqualify`);
      showMsg('success', res.message);
      fetchData();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading((p) => ({ ...p, [id]: false }));
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete team "${name}"? This cannot be undone.`)) return;
    setActionLoading((p) => ({ ...p, [id]: true }));
    try {
      await api.delete(`/admin/team/${id}`);
      showMsg('success', `Team "${name}" deleted`);
      fetchData();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Delete failed');
    } finally {
      setActionLoading((p) => ({ ...p, [id]: false }));
    }
  };

  const { teams, golden } = data;
  const totalTeams = teams.length;
  const withImages = teams.filter((t) => t.imageUrl).length;
  const calculated = teams.filter((t) => t.accuracy !== null).length;
  const disqualified = teams.filter((t) => t.isDisqualified).length;
  const topTeam = teams.filter((t) => t.accuracy !== null).sort((a, b) => b.accuracy - a.accuracy)[0];

  return (
    <div className="page page-wide">
      <div className="page-header">
        <div className="page-title">Admin <span className="accent">Dashboard</span></div>
        <div className="page-subtitle">Manage teams, golden image, and accuracy scoring.</div>
      </div>

      {msg.text && (
        <div className={`alert alert-${msg.type === 'success' ? 'success' : 'error'}`}>
          {msg.text}
        </div>
      )}

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Teams</div>
          <div className="stat-value">{totalTeams}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Images Uploaded</div>
          <div className="stat-value">{withImages}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Scored</div>
          <div className="stat-value">{calculated}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Disqualified</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{disqualified}</div>
        </div>
        {topTeam && (
          <div className="stat-card" style={{ borderColor: 'var(--accent)' }}>
            <div className="stat-label">Top Score</div>
            <div className="stat-value">{topTeam.accuracy.toFixed(1)}%</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{topTeam.name}</div>
          </div>
        )}
      </div>

      {/* Golden Image Panel */}
      <div className="card mb-24">
        <div className="section-header">
          <div className="section-title">Golden Image</div>
          {golden && (
            <img
              src={`${BACKEND_URL}${golden.imageUrl}`}
              alt="Golden"
              style={{ height: '48px', width: '72px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--accent)' }}
            />
          )}
        </div>

        {golden ? (
          <div className="alert alert-info" style={{ marginBottom: '16px' }}>
            Golden image active — uploaded {new Date(golden.createdAt).toLocaleString()}
          </div>
        ) : (
          <div className="alert alert-error" style={{ marginBottom: '16px' }}>
            No golden image uploaded yet. Upload one to begin scoring.
          </div>
        )}

        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '200px' }}>
            <div className="form-label" style={{ marginBottom: '6px' }}>Upload New Golden Image</div>
            <input
              ref={goldenRef}
              type="file"
              accept="image/png,image/jpeg"
              style={{ display: 'none' }}
              onChange={(e) => setGoldenFile(e.target.files[0])}
            />
            <div
              style={{
                border: '1px solid var(--border-bright)',
                borderRadius: 'var(--radius)',
                padding: '10px 14px',
                cursor: 'pointer',
                color: goldenFile ? 'var(--accent)' : 'var(--text-muted)',
                fontSize: '13px',
              }}
              onClick={() => goldenRef.current?.click()}
            >
              {goldenFile ? `✓ ${goldenFile.name}` : 'Click to select image…'}
            </div>
          </div>
          <button
            className="btn btn-primary"
            onClick={handleGoldenUpload}
            disabled={!goldenFile || goldenLoading}
          >
            {goldenLoading ? <><span className="spinner" /> Uploading...</> : '⬆ Upload & Score All'}
          </button>
          <button
            className="btn btn-outline"
            onClick={handleRecalculate}
            disabled={recalcLoading || !golden}
            title="Re-run comparison for all teams"
          >
            {recalcLoading ? <><span className="spinner" /> Working...</> : '↻ Recalculate All'}
          </button>
        </div>
      </div>

      {/* Teams Table */}
      <div className="section-header">
        <div className="section-title">All Teams ({totalTeams})</div>
        <button className="btn btn-outline btn-sm" onClick={fetchData}>↻ Refresh</button>
      </div>

      {loading ? (
        <div className="loading-full"><span className="spinner" /> Loading teams...</div>
      ) : teams.length === 0 ? (
        <div className="card">
          <div className="no-data">
            <div className="no-data-icon">👥</div>
            <div className="no-data-title">No Teams Registered</div>
          </div>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Team</th>
                <th>Members</th>
                <th>Image</th>
                <th>Accuracy</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {teams.map((team) => (
                <tr key={team._id}>
                  <td>
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: '700' }}>{team.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{team.teamId.slice(0, 12)}…</div>
                  </td>
                  <td style={{ color: 'var(--text-dim)', fontSize: '12px' }}>
                    {team.members?.length > 0 ? team.members.join(', ') : '—'}
                  </td>
                  <td>
                    {team.imageUrl ? (
                      <a href={`${BACKEND_URL}${team.imageUrl}`} target="_blank" rel="noreferrer">
                        <img
                          src={`${BACKEND_URL}${team.imageUrl}`}
                          alt="Team"
                          style={{ height: '36px', width: '54px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--border-bright)' }}
                        />
                      </a>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>No image</span>
                    )}
                  </td>
                  <td>
                    {team.accuracy !== null ? (
                      <span style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: '700',
                        color: team.accuracy >= 80 ? 'var(--accent)' : team.accuracy >= 50 ? 'var(--warning)' : 'var(--danger)',
                      }}>
                        {team.accuracy.toFixed(2)}%
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>Pending</span>
                    )}
                  </td>
                  <td>
                    {team.isDisqualified ? (
                      <span className="dq-badge">DQ</span>
                    ) : (
                      <span style={{ fontSize: '11px', color: 'var(--accent)' }}>Active</span>
                    )}
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        className={`btn btn-sm ${team.isDisqualified ? 'btn-outline' : 'btn-warning'}`}
                        onClick={() => handleDisqualify(team._id, team.name, team.isDisqualified)}
                        disabled={actionLoading[team._id]}
                      >
                        {actionLoading[team._id] ? <span className="spinner" /> : team.isDisqualified ? 'Reinstate' : 'DQ'}
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(team._id, team.name)}
                        disabled={actionLoading[team._id]}
                      >
                        {actionLoading[team._id] ? <span className="spinner" /> : 'Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
