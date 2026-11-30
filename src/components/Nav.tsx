import { NavLink, useLocation } from 'react-router-dom';
import { IChart, ICalendar, IPlate, IPlus, ISliders } from './icons';

export function Nav() {
  const { pathname, search } = useLocation();
  // Keep the currently viewed day when jumping to "add".
  const day = pathname.startsWith('/dia/') ? pathname.slice(5) : new URLSearchParams(search).get('d');
  const addTo = day ? `/anadir?d=${day}` : '/anadir';
  const todayActive = pathname === '/' || pathname.startsWith('/dia/');

  return (
    <nav className="nav" aria-label="Principal">
      <div className="nav-inner">
        <NavLink to="/" className={() => (todayActive ? 'active' : '')}>
          <IPlate />
          Diario
        </NavLink>
        <NavLink to="/calendario">
          <ICalendar />
          Calendario
        </NavLink>
        <NavLink to={addTo} className="add" aria-label="Apuntar comida">
          <IPlus />
          Apuntar
        </NavLink>
        <NavLink to="/datos">
          <IChart />
          Datos
        </NavLink>
        <NavLink to="/ajustes">
          <ISliders />
          Ajustes
        </NavLink>
      </div>
    </nav>
  );
}
