import React, { useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Avatar } from 'primereact/avatar';
import { Menu } from 'primereact/menu';

export default function Navbar() {
  const { user, currentRole, logout, selectRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const menuLeft = useRef(null);

  const getMenuItems = () => {
    if (currentRole === 'cliente') {
      return [
        { label: 'Cartelera', icon: 'pi pi-video', path: '/' },
        { label: 'Mis Reservas', icon: 'pi pi-book', path: '/mis-reservas' },
      ];
    }
    if (currentRole === 'admin') {
      return [
        { label: 'Películas', icon: 'pi pi-video', path: '/admin/peliculas' },
        { label: 'Salas', icon: 'pi pi-building', path: '/admin/salas' },
        { label: 'Reservas', icon: 'pi pi-ticket', path: '/admin/reservas' },
        { label: 'Usuarios', icon: 'pi pi-users', path: '/admin/usuarios' },
        { label: 'Reportes', icon: 'pi pi-chart-bar', path: '/admin/reportes' },
      ];
    }
    return [];
  };

  function getUserMenuModel() {
    return [
      { label: 'Editar Perfil', icon: 'pi pi-user-edit', command: () => navigate('/perfil') },
      { separator: true },
      { label: 'Cerrar Sesión', icon: 'pi pi-power-off', className: 'text-red-400', command: () => logout() },
    ];
  }

  const navItems = getMenuItems();

  return (
    <div
      className="sticky top-0 z-5 flex align-items-center justify-content-between gap-3 px-4 md:px-5"
      style={{ height: '68px', backgroundColor: 'var(--cn-ink)', borderBottom: '1px solid var(--cn-ink-border)' }}
    >
      {/* Marca */}
      <Link to="/" className="flex align-items-center gap-2 flex-shrink-0" style={{ textDecoration: 'none' }}>
        <img src="/logo-icon.png" alt="MiCine" style={{ height: '2.3rem', width: 'auto' }} />
        <span className="text-xl font-bold" style={{ color: '#f5f7f5', letterSpacing: '-0.02em' }}>
          Mi<span style={{ color: 'var(--cn-gold)' }}>Cine</span>
        </span>
      </Link>

      {/* Navegación central */}
      {navItems.length > 0 && (
        <div className="hidden md:flex align-items-center gap-1 flex-1 justify-content-center">
          {navItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Button
                key={item.path}
                label={item.label}
                icon={item.icon}
                text
                onClick={() => navigate(item.path)}
                className="p-button-sm"
                style={{
                  color: active ? 'var(--cn-gold)' : 'rgba(255,255,255,0.75)',
                  backgroundColor: active ? 'rgba(232,184,75,0.12)' : 'transparent',
                }}
              />
            );
          })}
        </div>
      )}

      {/* Acciones */}
      <div className="flex align-items-center gap-3 flex-shrink-0">
        {user?.roles?.length > 1 && (
          <div className="hidden lg:flex align-items-center gap-1 border-right-1 pr-3 mr-1" style={{ borderColor: 'var(--cn-ink-border)' }}>
            {user.roles.map((r) => (
              <Button
                key={r}
                label={r === 'admin' ? 'Admin' : 'Cliente'}
                icon={r === 'admin' ? 'pi pi-server' : 'pi pi-shopping-bag'}
                text
                className="p-button-sm"
                onClick={() => {
                  selectRole(r);
                  navigate(r === 'admin' ? '/admin' : '/');
                }}
                style={{
                  color: currentRole === r ? 'var(--cn-gold)' : 'rgba(255,255,255,0.6)',
                  backgroundColor: currentRole === r ? 'rgba(232,184,75,0.12)' : 'transparent',
                }}
              />
            ))}
          </div>
        )}

        {!user ? (
          <Button
            label="Ingresar"
            icon="pi pi-user"
            onClick={() => navigate('/login')}
            className="p-button-sm"
            style={{ backgroundColor: 'var(--cn-gold)', border: 'none', color: 'var(--cn-ink)', fontWeight: 700 }}
          />
        ) : (
          <>
            <div
              className="flex align-items-center gap-2 cursor-pointer p-2 border-round transition-colors transition-duration-150"
              onClick={(e) => menuLeft.current.toggle(e)}
              style={{ backgroundColor: 'transparent' }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <Avatar icon="pi pi-user" shape="circle" style={{ backgroundColor: 'var(--cn-gold)', color: 'var(--cn-ink)' }} />
              <div className="hidden md:flex flex-column align-items-start">
                <span className="text-sm font-bold" style={{ color: '#f5f7f5' }}>{user?.nombre}</span>
                <span className="text-xs capitalize" style={{ color: 'rgba(255,255,255,0.55)' }}>{currentRole || 'usuario'}</span>
              </div>
            </div>
            <Menu model={getUserMenuModel()} popup ref={menuLeft} id="popup_menu_left" />
          </>
        )}
      </div>
    </div>
  );
}
