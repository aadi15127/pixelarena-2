import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export default function UploadPage() {
  const navigate = useNavigate();
  const teamId = localStorage.getItem('teamId');
  const teamName = localStorage.getItem('teamName');
  const fileRef = useRef(null);

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Validate team still exists on the server when page loads
  useEffect(() => {
    if (!teamId) {
      setValidating(false);
      return;
    }
    api.get(`/teams/leaderboard`)
      .then((res) => {
        const exists = res.data.some((t) => t.teamId === teamId);
        if (!exists) {
          // Team was deleted by admin — clear local session and redirect
          localStorage.removeItem('teamId');
          localStorage.removeItem('teamName');
          navigate('/register', { replace: true });
        }
      })
      .catch(() => {
        // Network error — allow page to load, upload will catch the real error
      })
      .finally(() => setValidating(false));
  }, [teamId, navigate]);

  if (!teamId) {
    return (
      <div className="page">
        <div className="card">
          <div className="no-data">
            <div className="no-data-icon">🔐</div>
            <div className="no-data-title">Not Registered</div>
            <p className="text-muted">You need to register your team first.</p>
            <br />
            <button className="btn btn-primary" onClick={() => navigate('/register')}>
              Register Now →
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (validating) {
    return (
      <div className="page">
        <div className="card" style={{ textAlign: 'center', padding: '48px' }}>
          <span className="spinner" /> Verifying team session...
        </div>
      </div>
    );
  }

  const handleFile = (f) => {
    setError('');
    if (!f) return;
    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(f.type)) {
      return setError('Only PNG or JPG files are allowed.');
    }
    if (f.size > MAX_SIZE) {
      return setError('File size must be under 5MB.');
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async () => {
    if (!file) return setError('Please select an image.');
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const formData = new FormData();
      formData.append('image', file);
      await api.post(`/teams/upload/${teamId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccess('Image uploaded! Accuracy will be calculated once the golden image is set.');
      setFile(null);
      setPreview(null);
    } catch (err) {
      // If team was deleted, api interceptor already redirects.
      // Show message for other errors (e.g. disqualified)
      setError(err.response?.data?.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">Upload <span className="accent">Image</span></div>
        <div className="page-subtitle">Submit your screenshot for accuracy comparison.</div>
      </div>

      <div className="team-id-box" style={{ marginBottom: '24px' }}>
        <div>
          <div className="team-id-label">Active Team</div>
          <div className="team-id-value">{teamName || teamId}</div>
        </div>
        <span className="text-muted" style={{ fontSize: '11px' }}>{teamId.slice(0, 8)}...</span>
      </div>

      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div
          className={`dropzone ${dragging ? 'drag-over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg"
            style={{ display: 'none' }}
            onChange={(e) => handleFile(e.target.files[0])}
          />
          {preview ? (
            <img
              src={preview}
              alt="Preview"
              style={{ maxHeight: '240px', maxWidth: '100%', borderRadius: '8px', objectFit: 'contain' }}
            />
          ) : (
            <>
              <span className="dropzone-icon">🖼️</span>
              <div className="dropzone-text">Drop image here or click to browse</div>
              <div className="dropzone-hint">PNG or JPG — max 5MB</div>
            </>
          )}
        </div>

        {file && (
          <div style={{ marginTop: '12px', color: 'var(--text-dim)', fontSize: '12px' }}>
            {file.name} — {(file.size / 1024).toFixed(1)} KB
            <button
              onClick={(e) => { e.stopPropagation(); setFile(null); setPreview(null); }}
              style={{ marginLeft: '12px', background: 'none', color: 'var(--danger)', fontSize: '12px' }}
            >
              ✕ Remove
            </button>
          </div>
        )}

        <hr className="divider" />

        <button
          className="btn btn-primary btn-full"
          onClick={handleSubmit}
          disabled={!file || loading}
        >
          {loading ? <><span className="spinner" /> Uploading...</> : 'Submit Image →'}
        </button>

        <div style={{ marginTop: '12px', textAlign: 'center' }}>
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/leaderboard')}>
            View Leaderboard
          </button>
        </div>
      </div>
    </div>
  );
}
