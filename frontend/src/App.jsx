import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { PrimeReactProvider } from 'primereact/api';

import { AuthProvider, useAuth } from './context/AuthContext';
import { ReservaProvider } from './context/ReservaContext';

import ClientLayout from './components/layout/ClientLayout';
import AdminLayout from './components/layout/AdminLayout';

import Login from './pages/Login';
import Registro from './pages/Registro';
import SeleccionRol from './pages/SeleccionRol';
import Perfil from './pages/Perfil';

import CatalogoPeliculas from './pages/client/CatalogoPeliculas';
import PeliculaDetalle from './pages/client/PeliculaDetalle';
import AsientosFuncion from './pages/client/AsientosFuncion';
import Checkout from './pages/client/Checkout';
import MisReservas from './pages/client/MisReservas';
import VerBoletos from './pages/client/VerBoletos';

import GestionUsuarios from './pages/admin/GestionUsuarios';
import GestionPeliculas from './pages/admin/GestionPeliculas';
import ConsultaSalas from './pages/admin/ConsultaSalas';
import GestionReservas from './pages/admin/GestionReservas';
import Reportes from './pages/admin/Reportes';

const ProtectedRoute = ({ children, allowedRole }) => {
  const { user, currentRole } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (!currentRole) return <Navigate to="/select-role" replace />;
  if (allowedRole && currentRole !== allowedRole) {
    return <Navigate to={currentRole === 'admin' ? '/admin' : '/'} replace />;
  }

  return children;
};

const RequireAuth = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const AppRoutes = () => {
  const { user, currentRole, restoring } = useAuth();

  if (restoring) {
    return (
      <div className="w-full min-h-screen flex align-items-center justify-content-center">
        <i className="pi pi-spin pi-spinner text-4xl text-primary"></i>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          !user
            ? <Login />
            : !currentRole
              ? <Navigate to="/select-role" replace />
              : <Navigate to={currentRole === 'admin' ? '/admin' : '/'} replace />
        }
      />
      <Route path="/registro" element={!user ? <Registro /> : <Navigate to="/" replace />} />
      <Route
        path="/select-role"
        element={
          user && !currentRole
            ? <SeleccionRol />
            : user && currentRole
              ? <Navigate to={currentRole === 'admin' ? '/admin' : '/'} replace />
              : <Navigate to="/login" replace />
        }
      />

      <Route path="/" element={<ClientLayout />}>
        <Route index element={<CatalogoPeliculas />} />
        <Route path="pelicula/:id" element={<PeliculaDetalle />} />
        <Route path="funcion/:id/asientos" element={<AsientosFuncion />} />
        <Route path="perfil" element={<RequireAuth><Perfil /></RequireAuth>} />
        <Route path="checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
        <Route path="mis-reservas" element={<RequireAuth><MisReservas /></RequireAuth>} />
        <Route path="boletos/:reservaId" element={<RequireAuth><VerBoletos /></RequireAuth>} />
      </Route>

      <Route path="/admin" element={<ProtectedRoute allowedRole="admin"><AdminLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="peliculas" replace />} />
        <Route path="usuarios" element={<GestionUsuarios />} />
        <Route path="peliculas" element={<GestionPeliculas />} />
        <Route path="salas" element={<ConsultaSalas />} />
        <Route path="reservas" element={<GestionReservas />} />
        <Route path="reportes" element={<Reportes />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <PrimeReactProvider>
      <AuthProvider>
        <ReservaProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </ReservaProvider>
      </AuthProvider>
    </PrimeReactProvider>
  );
}
