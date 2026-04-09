import React, { useState } from 'react';
import Landing from './pages/Landing';
import Profile from './pages/Profile';
import FoodSelect from './pages/FoodSelect';
import Results from './pages/Results';
import History from './pages/History';
import './App.css';

export default function App() {
  const [page, setPage] = useState('landing');
  const [user, setUser] = useState(null);
  const [results, setResults] = useState(null);
  const go = (p) => setPage(p);
  return (
    <div className="app">
      {page === 'landing'  && <Landing  go={go} />}
      {page === 'profile'  && <Profile  go={go} setUser={setUser} />}
      {page === 'food'     && <FoodSelect go={go} user={user} setResults={setResults} />}
      {page === 'results'  && <Results  go={go} user={user} results={results} />}
      {page === 'history'  && <History  go={go} user={user} />}
    </div>
  );
}
