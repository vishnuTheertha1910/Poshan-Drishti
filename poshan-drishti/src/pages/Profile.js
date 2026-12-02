import React, { useState } from 'react';

const API = 'http://localhost:8000';

export default function Profile({ go, setUser }) {
  const [form, setForm] = useState({
    username: '', password: '', name: '', age: 25, sex: 'Female',
    weight: 55, diet_type: 'Vegetarian',
    activity: 'Moderate', monthly_budget: 5000,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.username.trim() || !form.name.trim()) {
      setError('Please fill in username and name.'); return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.'); return;
    }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}/user/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, age: Number(form.age), weight: Number(form.weight), monthly_budget: Number(form.monthly_budget) }),
      });
      if (res.status === 409) {
        setError('That username is taken, or the password is wrong.'); setLoading(false); return;
      }
      if (!res.ok) throw new Error('Registration failed');
      const data = await res.json();
      // Keep the token in memory only; never keep the password.
      const { password, ...profile } = form;
      setUser({ ...profile, token: data.token });
      go('food');
    } catch (e) {
      setError('Could not connect to server. Make sure the backend is running.');
    }
    setLoading(false);
  };

  return (
    <div className="page">
      <div className="top-bar">
        <button className="back-btn" onClick={() => go('landing')}>←</button>
        <span className="page-title">Your Profile</span>
      </div>

      <div className="content">
        <p style={{ fontSize: '0.85rem', color: '#6B7280', marginBottom: '20px', lineHeight: 1.5 }}>
          Enter your details once. We use these to personalise your nutrient risk assessment.
        </p>

        <p className="section-label">Account</p>
        <div className="field">
          <label>Username (unique ID)</label>
          <input placeholder="e.g. priya_sharma" value={form.username} onChange={e => set('username', e.target.value)} />
        </div>
        <div className="field">
          <label>Password (min 8 characters)</label>
          <input type="password" autoComplete="current-password" value={form.password} onChange={e => set('password', e.target.value)} />
        </div>
        <div className="field">
          <label>Full Name</label>
          <input placeholder="e.g. Priya Sharma" value={form.name} onChange={e => set('name', e.target.value)} />
        </div>

        <p className="section-label">Personal Details</p>
        <div className="field-row">
          <div className="field">
            <label>Age</label>
            <input type="number" min={5} max={80} value={form.age} onChange={e => set('age', e.target.value)} />
          </div>
          <div className="field">
            <label>Sex</label>
            <select value={form.sex} onChange={e => set('sex', e.target.value)}>
              <option>Female</option>
              <option>Male</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label>Weight (kg)</label>
          <input type="number" min={20} max={150} value={form.weight} onChange={e => set('weight', e.target.value)} />
        </div>

        <p className="section-label">Lifestyle</p>
        <div className="field">
          <label>Diet Type</label>
          <select value={form.diet_type} onChange={e => set('diet_type', e.target.value)}>
            <option>Vegetarian</option>
            <option>Eggetarian</option>
            <option>Non-Vegetarian</option>
          </select>
        </div>
        <div className="field">
          <label>Physical Activity</label>
          <select value={form.activity} onChange={e => set('activity', e.target.value)}>
            <option>Sedentary</option>
            <option>Moderate</option>
            <option>Active</option>
          </select>
        </div>
        <div className="field">
          <label>Monthly Food Budget (Rs.)</label>
          <input type="number" min={500} max={50000} step={500} value={form.monthly_budget} onChange={e => set('monthly_budget', e.target.value)} />
        </div>

        {error && (
          <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '10px', padding: '12px', marginBottom: '16px', fontSize: '0.85rem', color: '#DC2626' }}>
            ⚠️ {error}
          </div>
        )}

        <button className="btn-primary" onClick={submit} disabled={loading}>
          {loading ? 'Saving...' : 'Continue to Food Selection →'}
        </button>
      </div>
    </div>
  );
}
