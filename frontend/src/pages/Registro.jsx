import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';

export default function Registro() {
  const [primerNombre, setPrimerNombre] = useState('');
  const [segundoNombre, setSegundoNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [dni, setDni] = useState('');
  const [correoElectronico, setCorreoElectronico] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [nacionalidad, setNacionalidad] = useState('Ecuatoriana');

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const { registro } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!primerNombre || !apellido || !dni || !correoElectronico || !telefono || !direccion || !nacionalidad) {
      setError('Por favor completa todos los campos.');
      return;
    }
    setLoading(true);
    const res = await registro({ primerNombre, segundoNombre, apellido, dni, correoElectronico, telefono, direccion, nacionalidad });
    setLoading(false);
    if (!res.success) {
      setError(res.message);
      return;
    }
    setSuccessMsg('Tu cuenta fue creada. Revisa tu correo: te enviamos tu usuario y contraseña de primer acceso.');
  };

  return (
    <div className="w-full min-h-screen flex align-items-center justify-content-center p-4 surface-ground">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-30rem solid-bg-white p-5 md:p-6 shadow-8 border-round-3xl"
      >
        <div className="text-center mb-5">
          <div className="w-4rem h-4rem bg-primary border-round-2xl flex align-items-center justify-content-center mx-auto mb-4 shadow-3">
            <i className="pi pi-user text-primary-reverse text-4xl"></i>
          </div>
          <h1 className="text-3xl font-bold text-color mb-2">Crea una cuenta</h1>
          <p className="text-color-secondary">Únete para reservar tus boletos de cine</p>
        </div>

        {successMsg ? (
          <div className="flex flex-column gap-4">
            <Message severity="success" text={successMsg} />
            <Button label="Ir a Iniciar Sesión" icon="pi pi-arrow-right" iconPos="right" className="w-full" onClick={() => navigate('/login')} />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-column gap-3">
            {error && <Message severity="error" text={error} />}

            <div className="grid formgrid">
              <div className="field col-4">
                <label className="text-sm font-medium text-color-secondary">Primer Nombre</label>
                <InputText value={primerNombre} onChange={(e) => setPrimerNombre(e.target.value)} className="w-full p-inputtext-sm" placeholder="Juan" />
              </div>
              <div className="field col-4">
                <label className="text-sm font-medium text-color-secondary">Segundo Nombre</label>
                <InputText value={segundoNombre} onChange={(e) => setSegundoNombre(e.target.value)} className="w-full p-inputtext-sm" placeholder="Carlos" />
              </div>
              <div className="field col-4">
                <label className="text-sm font-medium text-color-secondary">Apellido</label>
                <InputText value={apellido} onChange={(e) => setApellido(e.target.value)} className="w-full p-inputtext-sm" placeholder="Pérez" />
              </div>
            </div>

            <div className="flex flex-column gap-2">
              <label className="text-sm font-medium text-color-secondary">Correo Electrónico</label>
              <IconField iconPosition="left" className="w-full">
                <InputIcon className="pi pi-envelope" />
                <InputText type="email" value={correoElectronico} onChange={(e) => setCorreoElectronico(e.target.value)} className="w-full p-inputtext-sm" placeholder="juan@ejemplo.com" />
              </IconField>
            </div>

            <div className="grid formgrid">
              <div className="field col-6">
                <label className="text-sm font-medium text-color-secondary">Cédula (DNI)</label>
                <InputText value={dni} onChange={(e) => setDni(e.target.value)} className="w-full p-inputtext-sm" placeholder="1000000000" />
              </div>
              <div className="field col-6">
                <label className="text-sm font-medium text-color-secondary">Teléfono</label>
                <InputText value={telefono} onChange={(e) => setTelefono(e.target.value)} className="w-full p-inputtext-sm" placeholder="0991234567" />
              </div>
            </div>

            <div className="grid formgrid">
              <div className="field col-6">
                <label className="text-sm font-medium text-color-secondary">Dirección</label>
                <InputText value={direccion} onChange={(e) => setDireccion(e.target.value)} className="w-full p-inputtext-sm" placeholder="Av. Siempre Viva 123" />
              </div>
              <div className="field col-6">
                <label className="text-sm font-medium text-color-secondary">Nacionalidad</label>
                <InputText value={nacionalidad} onChange={(e) => setNacionalidad(e.target.value)} className="w-full p-inputtext-sm" placeholder="Ecuatoriana" />
              </div>
            </div>

            <Message
              severity="info"
              text="Al registrarte te enviaremos tu usuario y contraseña de primer acceso a este correo."
              className="w-full"
            />

            <Button label={loading ? 'Registrando...' : 'Registrarse'} type="submit" disabled={loading} className="w-full mt-2 shadow-2" />
          </form>
        )}

        <p className="mt-4 text-center text-color-secondary">
          ¿Ya tienes una cuenta?{' '}
          <Link to="/login" className="text-primary cursor-pointer hover:underline font-medium">
            Inicia sesión
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
