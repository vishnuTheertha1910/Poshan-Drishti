import React, { useEffect, useState } from 'react';

const API = 'http://localhost:8000';
const NUTRIENTS = ['Iron','Vitamin_B12','Vitamin_A','Calcium','Zinc','Folate'];
const ICONS = { Iron:'🩸', Vitamin_B12:'💊', Vitamin_A:'🟠', Calcium:'🦴', Zinc:'⚡', Folate:'🍃' };

export default function History({ go, user }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.username) { go('landing'); return; }
    fetch(`${API}/history/${encodeURIComponent(user.username)}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    })
      .then(r => {
        if (!r.ok) throw new Error('Failed to load history');
        return r.json();
      })
      .then(d => { setHistory(d.history || []); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [user, go]);

  if (!user) { go('landing'); return null; }

  return (
    <div className="page">
      <div className="top-bar">
        <button className="back-btn" onClick={() => go('results')}>←</button>
        <span className="page-title">Assessment History</span>
      </div>

      <div className="content" style={{ paddingBottom: '40px' }}>
        <p style={{ fontSize: '0.85rem', color: '#6B7280', marginBottom: '20px', lineHeight: 1.5 }}>
          Your past weekly assessments. Results are weighted — recent weeks count more.
        </p>

        {/* Weighting explanation */}
        <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '12px', padding: '14px', marginBottom: '20px' }}>
          <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#1D4ED8', marginBottom: '8px' }}>📅 How history affects your results</div>
          <div style={{ fontSize: '0.78rem', color: '#3B82F6', lineHeight: 1.6 }}>
            This week → <strong>50%</strong> weight<br />
            Last week → <strong>25%</strong> weight<br />
            2 weeks ago → <strong>15%</strong> weight<br />
            3 weeks ago → <strong>10%</strong> weight<br />
            <br />
            One bad week alone won't push you to High Risk.
          </div>
        </div>

        {loading && <div className="spinner" />}

        {!loading && error && (
          <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '10px', padding: '14px', fontSize: '0.85rem', color: '#DC2626', textAlign: 'center' }}>
            ⚠️ {error}. Make sure the backend is running.
          </div>
        )}

        {!loading && !error && history.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9CA3AF' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📋</div>
            <div style={{ fontWeight: 600, marginBottom: '8px', color: '#374151' }}>No assessments yet</div>
            <div style={{ fontSize: '0.85rem' }}>Complete your first weekly assessment to see history here.</div>
            <button className="btn-primary" style={{ marginTop: '20px' }} onClick={() => go('food')}>
              Start Assessment
            </button>
          </div>
        )}

        {history.map((entry, idx) => {
          const date = new Date(entry.created_at).toLocaleDateString('en-IN', {
            day: 'numeric', month: 'short', year: 'numeric',
          });
          const probs = entry.weighted_probs || {};
          const high  = NUTRIENTS.filter(n => (probs[n] || 0) >= 0.65);
          const mod   = NUTRIENTS.filter(n => (probs[n] || 0) >= 0.35 && (probs[n] || 0) < 0.65);

          return (
            <div key={idx} className="card" style={{ marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Week {entry.week_number}</div>
                  <div style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{date}</div>
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {high.length > 0 && <span className="tag tag-high">{high.length} High</span>}
                  {mod.length > 0  && <span className="tag tag-moderate">{mod.length} Mod</span>}
                  {high.length === 0 && mod.length === 0 && <span className="tag tag-low">All Clear</span>}
                </div>
              </div>

              {/* Nutrient mini bars */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {NUTRIENTS.map(n => {
                  const prob  = probs[n] || 0;
                  const color = prob >= 0.65 ? '#DC2626' : prob >= 0.35 ? '#D97706' : '#16A34A';
                  return (
                    <div key={n}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#6B7280', marginBottom: '3px' }}>
                        <span>{ICONS[n]} {n.replace('_',' ')}</span>
                        <span style={{ color, fontWeight: 600 }}>{(prob*100).toFixed(0)}%</span>
                      </div>
                      <div className="progress-bar-bg" style={{ height: '5px' }}>
                        <div className="progress-bar-fill" style={{ width: `${prob*100}%`, background: color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {history.length > 0 && (
          <button className="btn-primary" onClick={() => go('food')} style={{ marginTop: '8px' }}>
            + Add This Week's Assessment
          </button>
        )}
      </div>
    </div>
  );
}
