import React, { useState } from 'react';

const NUTRIENT_META = {
  Iron:        { icon: '🩸', unit: 'mg',  rdaKey: 'iron' },
  Vitamin_B12: { icon: '💊', unit: 'mcg', rdaKey: 'vitamin_b12' },
  Vitamin_A:   { icon: '🟠', unit: 'mcg', rdaKey: 'vitamin_a' },
  Calcium:     { icon: '🦴', unit: 'mg',  rdaKey: 'calcium' },
  Zinc:        { icon: '⚡', unit: 'mg',  rdaKey: 'zinc' },
  Folate:      { icon: '🍃', unit: 'mcg', rdaKey: 'folate' },
};

const LEVEL_STYLE = {
  High:     { bg: '#FEF2F2', border: '#FECACA', color: '#DC2626', tag: 'tag-high',     dot: '🔴' },
  Moderate: { bg: '#FFFBEB', border: '#FDE68A', color: '#D97706', tag: 'tag-moderate', dot: '🟡' },
  Low:      { bg: '#F0FDF4', border: '#BBF7D0', color: '#16A34A', tag: 'tag-low',      dot: '🟢' },
};

export default function Results({ go, user, results }) {
  const [tab, setTab] = useState('risk');

  if (!results) { go('food'); return null; }

  const { risk_results, nutrients, rda, week_number, recommendation } = results;

  if (!risk_results || !nutrients || !rda) {
    return (
      <div className="page">
        <div className="content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
          <div style={{ fontSize: '2rem', marginBottom: '12px' }}>⚠️</div>
          <div style={{ fontWeight: 700, marginBottom: '8px' }}>Incomplete results</div>
          <div style={{ fontSize: '0.85rem', color: '#6B7280', marginBottom: '20px' }}>Something went wrong loading your results.</div>
          <button className="btn-primary" onClick={() => go('food')}>Try Again</button>
        </div>
      </div>
    );
  }

  const nutKeys = Object.keys(NUTRIENT_META);
  const highCount = nutKeys.filter(n => risk_results[n]?.level === 'High').length;
  const modCount  = nutKeys.filter(n => risk_results[n]?.level === 'Moderate').length;

  return (
    <div className="page">
      <div className="top-bar">
        <button className="back-btn" onClick={() => go('food')}>←</button>
        <span className="page-title">Results — Week {week_number}</span>
      </div>

      <div className="content" style={{ paddingBottom: '100px' }}>
        {/* Summary banner */}
        <div style={{
          background: highCount > 0 ? '#FEF2F2' : modCount > 0 ? '#FFFBEB' : '#F0FDF4',
          border: `1.5px solid ${highCount > 0 ? '#FECACA' : modCount > 0 ? '#FDE68A' : '#BBF7D0'}`,
          borderRadius: '14px', padding: '16px', marginBottom: '20px',
          display: 'flex', alignItems: 'center', gap: '14px',
        }}>
          <span style={{ fontSize: '2rem' }}>{highCount > 0 ? '⚠️' : modCount > 0 ? '📋' : '✅'}</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '4px' }}>
              {highCount > 0
                ? `${highCount} High Risk Nutrient${highCount > 1 ? 's' : ''} Found`
                : modCount > 0
                ? `${modCount} Moderate Risk Nutrient${modCount > 1 ? 's' : ''}`
                : 'No Deficiencies Detected'}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#6B7280' }}>
              {week_number > 1
                ? `Weighted across ${Math.min(week_number, 4)} week${week_number > 1 ? 's' : ''} of history — more reliable result`
                : 'First assessment — add more weekly data for better accuracy'}
            </div>
          </div>
        </div>

        {/* Historical weighting note */}
        {week_number > 1 && (
          <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '10px', padding: '10px 14px', marginBottom: '16px', fontSize: '0.8rem', color: '#1D4ED8' }}>
            📅 <strong>History considered:</strong> This week is weighted with your past {Math.min(week_number - 1, 3)} assessment{week_number > 2 ? 's' : ''}. A single bad week won't over-diagnose you.
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', background: '#F3F4F6', borderRadius: '12px', padding: '4px', marginBottom: '20px' }}>
          {['risk', 'intake', 'advice'].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex: 1, padding: '10px', border: 'none', borderRadius: '9px', cursor: 'pointer',
              background: tab === t ? '#fff' : 'transparent',
              fontWeight: tab === t ? 700 : 500, fontSize: '0.82rem',
              color: tab === t ? '#111' : '#6B7280',
              boxShadow: tab === t ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
              fontFamily: 'Inter, sans-serif',
              transition: 'all 0.15s',
            }}>
              {t === 'risk' ? '🎯 Risk' : t === 'intake' ? '📊 Intake' : '💡 Advice'}
            </button>
          ))}
        </div>

        {/* ── RISK TAB ── */}
        {tab === 'risk' && (
          <div>
            {nutKeys.map(nutrient => {
              const r   = risk_results[nutrient];
              if (!r) return null;
              const m   = NUTRIENT_META[nutrient];
              const s   = LEVEL_STYLE[r.level] || LEVEL_STYLE['Low'];
              const raw = r.raw_prob != null ? (r.raw_prob * 100).toFixed(0) : null;
              return (
                <div key={nutrient} style={{
                  background: s.bg, border: `1.5px solid ${s.border}`,
                  borderRadius: '14px', padding: '16px', marginBottom: '10px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '1.4rem' }}>{m.icon}</span>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{nutrient.replace('_', ' ')}</span>
                    </div>
                    <span className={`tag ${s.tag}`}>{s.dot} {r.level} Risk</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#6B7280', marginBottom: '4px' }}>
                    <span>Weighted risk probability</span>
                    <span style={{ color: s.color, fontWeight: 700 }}>{(r.prob * 100).toFixed(1)}%</span>
                  </div>
                  <div className="progress-bar-bg">
                    <div className="progress-bar-fill" style={{ width: `${r.prob * 100}%`, background: s.color }} />
                  </div>
                  {raw && week_number > 1 && (
                    <div style={{ fontSize: '0.72rem', color: '#9CA3AF', marginTop: '6px' }}>
                      This week only: {raw}% → adjusted by history to {(r.prob * 100).toFixed(1)}%
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── INTAKE TAB ── */}
        {tab === 'intake' && (
          <div>
            <p style={{ fontSize: '0.82rem', color: '#6B7280', marginBottom: '16px', lineHeight: 1.5 }}>
              Estimated daily intake based on your food selection this week.
            </p>
            {nutKeys.map(nutrient => {
              const m    = NUTRIENT_META[nutrient];
              const val  = nutrients[m.rdaKey] || 0;
              const req  = rda[m.rdaKey] || 1;
              const pct  = (val / req) * 100;
              const color = pct < 75 ? '#DC2626' : pct < 100 ? '#D97706' : '#16A34A';
              return (
                <div key={nutrient} className="card" style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>{m.icon}</span>
                      <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{nutrient.replace('_', ' ')}</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color }}>{val.toFixed(1)} {m.unit}</div>
                      <div style={{ fontSize: '0.72rem', color: '#9CA3AF' }}>{pct.toFixed(0)}% of RDA</div>
                    </div>
                  </div>
                  <div className="progress-bar-bg">
                    <div className="progress-bar-fill" style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#9CA3AF', marginTop: '4px' }}>
                    <span>0</span>
                    <span>RDA: {req} {m.unit}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── ADVICE TAB ── */}
        {tab === 'advice' && (
          <div>
            {recommendation ? (
              <div style={{
                background: '#F0FDF4', border: '1.5px solid #BBF7D0',
                borderRadius: '14px', padding: '18px',
                fontSize: '0.88rem', lineHeight: 1.8, color: '#111',
                whiteSpace: 'pre-wrap',
              }}>
                {recommendation}
              </div>
            ) : (
              <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '12px', padding: '16px', fontSize: '0.85rem', color: '#92400E' }}>
                ⚠️ Could not load AI recommendations. Make sure GEMINI_API_KEY is set in the backend's .env file and the backend is running.
              </div>
            )}
            <div style={{ marginTop: '16px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '12px', fontSize: '0.75rem', color: '#94A3B8', textAlign: 'center' }}>
              ⚕️ These are general dietary suggestions, not medical advice. Consult a doctor for clinical guidance.
            </div>
          </div>
        )}
      </div>

      {/* Bottom actions */}
      <div style={{
        position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: '480px',
        background: '#fff', borderTop: '1.5px solid #E5E7EB',
        padding: '14px 20px 28px', display: 'flex', gap: '10px',
      }}>
        <button className="btn-secondary" style={{ margin: 0 }} onClick={() => go('history')}>
          📅 View History
        </button>
        <button className="btn-primary" onClick={() => go('food')}>
          New Week →
        </button>
      </div>
    </div>
  );
}
