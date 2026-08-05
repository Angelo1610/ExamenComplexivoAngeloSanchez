import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { InputText } from 'primereact/inputtext';
import { Password } from 'primereact/password';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';

export default function Login() {
  // Precargado con el usuario demo "mixto" (roles admin + cliente a la vez)
  // para poder probar todas las funcionalidades del sistema sin tener que
  // escribir credenciales ni alternar de cuenta.
  const [username, setUsername] = useState('usuario.mixto');
  const [password, setPassword] = useState('Mixto123*');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await login(username, password);
    setLoading(false);
    if (!res.success) {
      setError(res.message);
    } else if (res.user.roles.length > 1) {
      navigate('/select-role');
    } else {
      navigate(res.user.roles[0] === 'admin' ? '/admin' : '/');
    }
  };

  const features = [
    { icon: 'pi pi-bolt', text: 'Reserva tus boletos en segundos' },
    { icon: 'pi pi-map', text: 'Elige tu asiento en el mapa de la sala' },
    { icon: 'pi pi-qrcode', text: 'Boleto electrónico con código QR' },
  ];

  return (
    <div className="w-full min-h-screen flex">
      <div className="hidden lg:flex lg:w-6 xl:w-5 animated-lines-bg flex-column justify-content-between p-6">
        <Link to="/" className="flex align-items-center gap-2" style={{ textDecoration: 'none' }}>
          <img src="/logo-icon.png" alt="MiCine" style={{ height: '2.75rem', width: 'auto' }} />
          <span className="text-2xl font-bold" style={{ color: '#f5f7f5' }}>
            Mi<span style={{ color: 'var(--cn-gold)' }}>Cine</span>
          </span>
        </Link>

        <div>
          <h2 className="text-5xl font-bold mb-3" style={{ color: '#f5f7f5', lineHeight: 1.1 }}>
            Tu butaca,<br />tu función.
          </h2>
          <p className="text-lg mb-6" style={{ color: 'rgba(255,255,255,0.65)', maxWidth: '26rem' }}>
            Reserva tus entradas para las funciones más esperadas sin filas ni complicaciones.
          </p>

          <div className="flex flex-column gap-3">
            {features.map((f) => (
              <div key={f.text} className="flex align-items-center gap-3">
                <div className="flex align-items-center justify-content-center border-round-lg flex-shrink-0" style={{ width: '2.5rem', height: '2.5rem', backgroundColor: 'rgba(232,184,75,0.14)' }}>
                  <i className={f.icon} style={{ color: 'var(--cn-gold)' }}></i>
                </div>
                <span style={{ color: 'rgba(255,255,255,0.85)' }}>{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>© {new Date().getFullYear()} MiCine</span>
      </div>

      <div className="flex-1 flex align-items-center justify-content-center p-4 surface-ground">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-26rem solid-bg-white p-5 md:p-6 shadow-8 border-round-3xl"
        >
          <div className="text-center mb-5">
            <div className="w-4rem h-4rem surface-ground border-round-2xl flex align-items-center justify-content-center mx-auto mb-4 border-1 surface-border shadow-2">
              <i className="pi pi-ticket text-primary text-4xl"></i>
            </div>
            <h1 className="text-3xl font-bold text-color mb-2">Bienvenido</h1>
            <p className="text-color-secondary">Ingresa a tu cuenta para continuar</p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-column gap-4">
            {error && <Message severity="error" text={error} />}

            <div className="flex flex-column gap-2">
              <label htmlFor="username" className="font-medium text-color-secondary">Usuario</label>
              <IconField iconPosition="left" className="w-full">
                <InputIcon className="pi pi-user" />
                <InputText id="username" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full" placeholder="Ej. maria.torres" />
              </IconField>
            </div>

            <div className="flex flex-column gap-2">
              <label htmlFor="password" className="font-medium text-color-secondary">Contraseña</label>
              <IconField iconPosition="left" className="w-full">
                <InputIcon className="pi pi-lock" />
                <Password
                  inputId="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  feedback={false}
                  toggleMask
                  className="w-full"
                  inputClassName="w-full pl-5"
                  style={{ width: '100%' }}
                  inputStyle={{ width: '100%' }}
                  placeholder="••••••••"
                />
              </IconField>
            </div>

            <Button label={loading ? 'Ingresando...' : 'Ingresar al Sistema'} type="submit" disabled={loading} className="w-full p-button-primary mt-2 shadow-2" />
          </form>

          <p className="mt-5 text-center text-color-secondary">
            ¿No tienes una cuenta?{' '}
            <Link to="/registro" className="text-primary cursor-pointer hover:underline font-medium">
              Regístrate aquí
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
