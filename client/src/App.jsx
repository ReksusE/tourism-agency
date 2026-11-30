import { useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import Toasts from './components/Toasts';
import ListPage from './components/ListPage';
import EntityForm from './components/EntityForm';
import DetailsPage from './components/DetailsPage';
import ReportsPage from './pages/ReportsPage';
import { entityConfigs } from './config/entities.jsx';

function NotFound() {
  return (
    <div className="card empty-state">
      <h2>Страница не найдена</h2>
      <Link className="btn" to="/countries">На главную</Link>
    </div>
  );
}

export default function App() {
  const [open, setOpen] = useState(false);
  const links = [...entityConfigs.map((c) => ({ to: c.basePath, label: c.title })), { to: '/reports', label: 'Отчёты' }];

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">✈️ Турагентство</Link>
        <button className="burger" aria-label="Меню" onClick={() => setOpen(!open)}>☰</button>
        <nav className={open ? 'open' : ''} onClick={() => setOpen(false)}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to}>{l.label}</NavLink>
          ))}
        </nav>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/countries" replace />} />
          {entityConfigs.map((c) => (
            <Route key={c.resource} path={c.basePath}>
              <Route index element={<ListPage config={c} />} />
              <Route path="new" element={<EntityForm config={c} />} />
              <Route path=":id" element={<DetailsPage config={c} />} />
              <Route path=":id/edit" element={<EntityForm config={c} />} />
            </Route>
          ))}
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Toasts />
    </div>
  );
}
