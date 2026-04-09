import React from 'react';

export default function Landing({ go }) {
  return (
    <div className="page" style={{ background: '#fff' }}>
      {/* Hero */}
      <div style={{
        background: 'linear-gradient(160deg, #14532D 0%, #16A34A 100%)',
        padding: '60px 28px 48px',
        color: '#fff',
      }}>
        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🌿</div>
        <h1 style={{ fontSize: '1.9rem', fontWeight: 800, lineHeight: 1.2, marginBottom: '12px' }}>
          Poshan Drishti
        </h1>
        <p style={{ fontSize: '0.95rem', opacity: 0.85, lineHeight: 1.6, marginBottom: '8px' }}>
          Hidden Hunger Detector
        </p>
        <p style={{ fontSize: '0.82rem', opacity: 0.65, lineHeight: 1.6 }}>
          Assess your micronutrient deficiency risk based on your weekly diet — built for Indian food patterns.
        </p>
      </div>

      {/* Stats row */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3,1fr)',
        gap: '1px', background: '#E5E7EB',
        borderBottom: '1px solid #E5E7EB',
      }}>
        {[
          { num: '6', label: 'Nutrients' },
          { num: '91%', label: 'Accuracy' },
          { num: 'ICMR', label: 'Standards' },
        ].map(s => (
          <div key={s.label} style={{ background: '#fff', padding: '18px 10px', textAlign: 'center' }}>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#16A34A' }}>{s.num}</div>
            <div style={{ fontSize: '0.7rem', color: '#9CA3AF', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Features */}
      <div style={{ padding: '24px 20px' }}>
        <p className="section-label">What this app does</p>
        {[
          { icon: '🥗', title: 'Food-based assessment', desc: 'Select foods you eat from 40+ Indian items across 10 food groups' },
          { icon: '🤖', title: 'ML risk prediction', desc: 'Random Forest & XGBoost models trained on NNMB + NFHS-5 data' },
          { icon: '📅', title: 'Tracks your history', desc: 'Results are weighted across weeks — one bad week won\'t over-diagnose you' },
          { icon: '💡', title: 'AI recommendations', desc: 'Personalised, budget-aware food suggestions powered by Gemini AI' },
        ].map(f => (
          <div key={f.title} className="card" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
            <span style={{ fontSize: '1.6rem', flexShrink: 0 }}>{f.icon}</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: '4px' }}>{f.title}</div>
              <div style={{ fontSize: '0.82rem', color: '#6B7280', lineHeight: 1.5 }}>{f.desc}</div>
            </div>
          </div>
        ))}

        {/* Nutrients covered */}
        <p className="section-label">Nutrients screened</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '28px' }}>
          {['🩸 Iron','💉 Vitamin B12','👁️ Vitamin A','🦴 Calcium','⚡ Zinc','🍃 Folate'].map(n => (
            <span key={n} style={{
              background: '#F0FDF4', color: '#15803D',
              border: '1px solid #BBF7D0',
              padding: '6px 12px', borderRadius: '20px',
              fontSize: '0.8rem', fontWeight: 600,
            }}>{n}</span>
          ))}
        </div>

        <button className="btn-primary" onClick={() => go('profile')}>
          Get Started →
        </button>

        <p style={{ textAlign: 'center', fontSize: '0.72rem', color: '#9CA3AF', marginTop: '16px', lineHeight: 1.6 }}>
          ⚕️ For screening purposes only. Not a medical diagnosis.<br />
          Data: IFCT 2017 · NNMB TR-26 · NFHS-5 · ICMR-NIN 2020
        </p>
      </div>
    </div>
  );
}
