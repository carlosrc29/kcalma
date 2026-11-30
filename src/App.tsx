import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { Nav } from './components/Nav';
import { Toaster } from './components/Toast';
import { DayScreen } from './screens/DayScreen';
import { AddScreen } from './screens/AddScreen';
import { PhotoScreen, TextScreen } from './screens/AiScreens';
import { BarcodeScreen } from './screens/BarcodeScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { CalendarScreen } from './screens/CalendarScreen';
import { StatsScreen } from './screens/StatsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

const SECTIONS: [string, string][] = [
  ['/calendario', 'Calendario'],
  ['/datos', 'Estadísticas'],
  ['/ajustes', 'Ajustes'],
  ['/anadir', 'Apuntar'],
  ['/revisar', 'Revisar'],
  ['/entrada', 'Editar'],
];

export function App() {
  const { pathname } = useLocation();
  const section = SECTIONS.find(([p]) => pathname.startsWith(p))?.[1] ?? 'Diario';

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <div className="app">
        <header className="masthead">
          <Link to="/" className="brand" aria-label="Kcalma, ir a hoy">
            Kcalma<b>.</b>
          </Link>
          <span className="kicker">{section}</span>
        </header>
        <main key={pathname} className="fade-in">
          <Routes>
            <Route path="/" element={<DayScreen />} />
            <Route path="/dia/:date" element={<DayScreen />} />
            <Route path="/anadir" element={<AddScreen />} />
            <Route path="/anadir/foto" element={<PhotoScreen />} />
            <Route path="/anadir/texto" element={<TextScreen />} />
            <Route path="/anadir/codigo" element={<BarcodeScreen />} />
            <Route path="/revisar" element={<ReviewScreen />} />
            <Route path="/entrada/:id" element={<ReviewScreen />} />
            <Route path="/calendario" element={<CalendarScreen />} />
            <Route path="/datos" element={<StatsScreen />} />
            <Route path="/ajustes" element={<SettingsScreen />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      <Nav />
      <Toaster />
    </>
  );
}
