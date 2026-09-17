import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Icon } from "../components/ui";
export function AppLayout({ navigation = true }: { navigation?: boolean }) {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="app-shell">
      <div className="topbar">
        <Link className="brand" to="/">
          <span className="brand-symbol">
            <i />
            <i />
          </span>
          Fric<span>.</span>
        </Link>
        <Link to="/settings" className="icon-button" aria-label="Configurações">
          <Icon name="settings" />
        </Link>
      </div>
      <main id="main">
        <Outlet />
      </main>
      {navigation && (
        <nav className="bottom-nav" aria-label="Navegação principal">
          {[
            ["/", "home", "Início"],
            ["/goals", "goal", "Metas"],
            ["/history", "history", "Histórico"],
            ["/profile", "user", "Perfil"],
          ].map(([path, icon, label]) => (
            <NavLink
              key={path}
              to={path}
              end
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              <Icon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
