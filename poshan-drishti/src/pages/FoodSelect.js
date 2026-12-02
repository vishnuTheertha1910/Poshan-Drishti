import React, { useState } from 'react';

const API = 'http://localhost:8000';

const FOOD_GROUPS = [
  { icon: '🌾', name: 'Cereals', foods: [
    { key: 'rice_cooked', label: 'Rice' }, { key: 'wheat_roti', label: 'Wheat Roti' },
    { key: 'bajra_roti', label: 'Bajra Roti' }, { key: 'jowar_roti', label: 'Jowar Roti' },
    { key: 'poha', label: 'Poha' }, { key: 'idli', label: 'Idli' },
  ]},
  { icon: '🫘', name: 'Pulses', foods: [
    { key: 'toor_dal', label: 'Toor Dal' }, { key: 'moong_dal', label: 'Moong Dal' },
    { key: 'chana_dal', label: 'Chana Dal' }, { key: 'rajma', label: 'Rajma' },
    { key: 'black_chana', label: 'Black Chana' },
  ]},
  { icon: '🥬', name: 'Green Vegetables', foods: [
    { key: 'spinach', label: 'Spinach (Palak)' }, { key: 'methi_leaves', label: 'Methi Leaves' },
    { key: 'drumstick_leaves', label: 'Drumstick Leaves' },
  ]},
  { icon: '🥕', name: 'Other Vegetables', foods: [
    { key: 'carrot', label: 'Carrot' }, { key: 'tomato', label: 'Tomato' },
    { key: 'potato', label: 'Potato' }, { key: 'onion', label: 'Onion' },
    { key: 'bitter_gourd', label: 'Bitter Gourd' },
  ]},
  { icon: '🍌', name: 'Fruits', foods: [
    { key: 'banana', label: 'Banana' }, { key: 'guava', label: 'Guava' },
    { key: 'papaya', label: 'Papaya' }, { key: 'orange', label: 'Orange' },
    { key: 'mango', label: 'Mango' }, { key: 'amla', label: 'Amla' },
  ]},
  { icon: '🥛', name: 'Dairy', foods: [
    { key: 'milk_cow', label: 'Cow Milk' }, { key: 'curd', label: 'Curd (Dahi)' },
    { key: 'paneer', label: 'Paneer' }, { key: 'buttermilk', label: 'Buttermilk' },
  ]},
  { icon: '🥚', name: 'Eggs', foods: [
    { key: 'egg_whole', label: 'Egg (Whole)' },
  ]},
  { icon: '🍗', name: 'Meat & Fish', foods: [
    { key: 'chicken', label: 'Chicken' }, { key: 'fish_rohu', label: 'Fish (Rohu)' },
    { key: 'mutton', label: 'Mutton' },
  ]},
  { icon: '🥜', name: 'Nuts & Seeds', foods: [
    { key: 'groundnuts', label: 'Groundnuts' }, { key: 'sesame_seeds', label: 'Sesame (Til)' },
    { key: 'almonds', label: 'Almonds' }, { key: 'walnuts', label: 'Walnuts' },
  ]},
  { icon: '⭐', name: 'Fortified Foods', foods: [
    { key: 'fortified_milk', label: 'Fortified Milk' }, { key: 'fortified_rice', label: 'Fortified Rice' },
  ]},
];

const FREQS = ['Daily', '4-5x week', '2-3x week', 'Once a week', 'Rarely'];
const PORTIONS = ['Small', 'Medium', 'Large'];

export default function FoodSelect({ go, user, setResults }) {
  const [selected, setSelected] = useState({});
  const [expanded, setExpanded] = useState('Cereals');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  // Guard against missing user
  if (!user?.username) { go('landing'); return null; }

  const toggle = (key) => {
    setSelected(s => {
      const n = { ...s };
      if (n[key]) delete n[key];
      else n[key] = { food: key, frequency: 'Daily', portion: 'Medium' };
      return n;
    });
  };

  const update = (key, field, val) => {
    setSelected(s => ({ ...s, [key]: { ...s[key], [field]: val } }));
  };

  const count = Object.keys(selected).length;

  const submit = async () => {
    if (count === 0) { setError('Please select at least one food.'); return; }
    setLoading(true);
    setError('');
    try {
      const foodLog = Object.values(selected);

      // Step 1: run assessment
      const assessRes = await fetch(`${API}/assess`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
        body: JSON.stringify({ username: user.username, food_log: foodLog }),
      });
      if (!assessRes.ok) {
        const errData = await assessRes.json().catch(() => ({}));
        throw new Error(errData.detail || 'Assessment failed');
      }
      const data = await assessRes.json();

      // Step 2: fetch recommendation (non-blocking — failure is OK)
      try {
        const recRes = await fetch(`${API}/recommend`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
          body: JSON.stringify({ username: user.username, food_log: foodLog }),
        });
        if (recRes.ok) {
          const rec = await recRes.json();
          data.recommendation = rec.recommendation;
        }
      } catch (_) {
        data.recommendation = null;
      }

      setResults(data);
      go('results');
    } catch (e) {
      setError(e.message || 'Could not connect to server. Make sure the backend is running on port 8000.');
    }
    setLoading(false);
  };

  return (
    <div className="page">
      <div className="top-bar">
        <button className="back-btn" onClick={() => go('profile')}>←</button>
        <span className="page-title">This Week's Diet</span>
      </div>

      <div className="content" style={{ paddingBottom: '120px' }}>
        <p style={{ fontSize: '0.85rem', color: '#6B7280', marginBottom: '4px', lineHeight: 1.5 }}>
          Select foods you ate this week. Set how often and how much.
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '12px 0 16px' }}>
          <span style={{ background: '#DCFCE7', color: '#15803D', padding: '4px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700 }}>
            ✓ {count} food{count !== 1 ? 's' : ''} selected
          </span>
        </div>

        {FOOD_GROUPS.map(group => (
          <div key={group.name} style={{ marginBottom: '8px' }}>
            <button
              onClick={() => setExpanded(expanded === group.name ? null : group.name)}
              style={{
                width: '100%',
                background: expanded === group.name ? '#F0FDF4' : '#F9FAFB',
                border: `1.5px solid ${expanded === group.name ? '#BBF7D0' : '#E5E7EB'}`,
                borderRadius: expanded === group.name ? '12px 12px 0 0' : '12px',
                padding: '14px 16px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                cursor: 'pointer', font: 'inherit',
              }}
            >
              <span style={{ fontWeight: 600, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '1.3rem' }}>{group.icon}</span>
                {group.name}
                {group.foods.some(f => selected[f.key]) && (
                  <span style={{ background: '#16A34A', color: '#fff', borderRadius: '20px', padding: '2px 8px', fontSize: '0.7rem', fontWeight: 700 }}>
                    {group.foods.filter(f => selected[f.key]).length}
                  </span>
                )}
              </span>
              <span style={{ color: '#9CA3AF', fontSize: '0.9rem' }}>{expanded === group.name ? '▲' : '▼'}</span>
            </button>

            {expanded === group.name && (
              <div style={{ border: '1.5px solid #E5E7EB', borderTop: 'none', borderRadius: '0 0 12px 12px', overflow: 'hidden' }}>
                {group.foods.map((food, i) => (
                  <div key={food.key} style={{
                    padding: '14px 16px',
                    borderBottom: i < group.foods.length - 1 ? '1px solid #F3F4F6' : 'none',
                    background: selected[food.key] ? '#F0FDF4' : '#fff',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <div
                        onClick={() => toggle(food.key)}
                        style={{
                          width: '22px', height: '22px',
                          border: `2px solid ${selected[food.key] ? '#16A34A' : '#D1D5DB'}`,
                          borderRadius: '6px',
                          background: selected[food.key] ? '#16A34A' : '#fff',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          flexShrink: 0, cursor: 'pointer',
                          color: '#fff', fontSize: '0.75rem', fontWeight: 700,
                          marginRight: '10px',
                        }}
                      >{selected[food.key] ? '✓' : ''}</div>
                      <span
                        onClick={() => toggle(food.key)}
                        style={{ fontSize: '0.9rem', fontWeight: selected[food.key] ? 600 : 400, cursor: 'pointer', flex: 1 }}
                      >{food.label}</span>
                    </div>

                    {selected[food.key] && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '10px' }}>
                        <div>
                          <div style={{ fontSize: '0.7rem', color: '#9CA3AF', fontWeight: 600, marginBottom: '4px', textTransform: 'uppercase' }}>Frequency</div>
                          <select
                            value={selected[food.key].frequency}
                            onChange={e => update(food.key, 'frequency', e.target.value)}
                            style={{ width: '100%', padding: '8px 10px', border: '1.5px solid #E5E7EB', borderRadius: '8px', fontSize: '0.82rem', fontFamily: 'Inter, sans-serif', background: '#fff' }}
                          >
                            {FREQS.map(f => <option key={f}>{f}</option>)}
                          </select>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.7rem', color: '#9CA3AF', fontWeight: 600, marginBottom: '4px', textTransform: 'uppercase' }}>Portion</div>
                          <select
                            value={selected[food.key].portion}
                            onChange={e => update(food.key, 'portion', e.target.value)}
                            style={{ width: '100%', padding: '8px 10px', border: '1.5px solid #E5E7EB', borderRadius: '8px', fontSize: '0.82rem', fontFamily: 'Inter, sans-serif', background: '#fff' }}
                          >
                            {PORTIONS.map(p => <option key={p}>{p}</option>)}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {error && (
          <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '10px', padding: '12px', margin: '16px 0', fontSize: '0.85rem', color: '#DC2626' }}>
            ⚠️ {error}
          </div>
        )}
      </div>

      <div style={{
        position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: '480px',
        background: '#fff', borderTop: '1.5px solid #E5E7EB',
        padding: '16px 20px 28px',
      }}>
        <button className="btn-primary" onClick={submit} disabled={loading || count === 0}>
          {loading ? '⏳ Analysing your diet...' : `Analyse My Diet (${count} food${count !== 1 ? 's' : ''})`}
        </button>
      </div>
    </div>
  );
}
