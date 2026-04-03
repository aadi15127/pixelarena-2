import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [members, setMembers] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  // If team already registered, redirect
  const existingId = localStorage.getItem('teamId');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) return setError('Team name is required.');

    setLoading(true);
    try {
      const memberList = members
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);

      const { data } = await api.post('/teams/register', { name: name.trim(), members: memberList });

      localStorage.setItem('teamId', data.teamId);
      localStorage.setItem('teamName', data.name);
      setSuccess(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="page">
        <div className="page-header">
          <div className="page-title">You're <span className="accent">in!</span></div>
          <div className="page-subtitle">Save your Team ID — you'll need it to upload.</div>
        </div>
        <div className="card">
          <div className="alert alert-success">Team registered successfully!</div>
          <div className="form-group">
            <div className="form-label">Your Team ID</div>
            <div className="team-id-box">
              <div>
                <div className="team-id-label">Team ID</div>
                <div className="team-id-value">{success.teamId}</div>
              </div>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => {
                  navigator.clipboard.writeText(success.teamId);
                }}
              >
                Copy
              </button>
            </div>
          </div>
          <div className="form-group">
            <div className="form-label">Team Name</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: '700' }}>
              {success.name}
            </div>
          </div>
          {success.members?.length > 0 && (
            <div className="form-group">
              <div className="form-label">Members</div>
              <div style={{ color: 'var(--text-dim)' }}>{success.members.join(', ')}</div>
            </div>
          )}
          <hr className="divider" />
          <button className="btn btn-primary btn-full" onClick={() => navigate('/upload')}>
            Go to Upload →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">Register <span className="accent">Team</span></div>
        <div className="page-subtitle">
          {existingId
            ? `Already registered as ${localStorage.getItem('teamName') || existingId}`
            : 'Create your team to participate in the competition.'}
        </div>
      </div>

      {existingId && (
        <div className="alert alert-info" style={{ marginBottom: '24px' }}>
          You're already registered. Your Team ID: <strong>{existingId}</strong>
          <br />
          <button
            className="btn btn-outline btn-sm"
            style={{ marginTop: '8px' }}
            onClick={() => navigate('/upload')}
          >
            Go to Upload
          </button>
        </div>
      )}

      <div className="card">
        <form onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-group">
            <label className="form-label">Team Name *</label>
            <input
              className="form-input"
              placeholder="e.g., Team Thunderbolt"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Members (optional, comma-separated)</label>
            <input
              className="form-input"
              placeholder="e.g., Alice, Bob, Charlie"
              value={members}
              onChange={(e) => setMembers(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? <><span className="spinner" /> Registering...</> : 'Register Team →'}
          </button>
        </form>
      </div>
    </div>
  );
}
