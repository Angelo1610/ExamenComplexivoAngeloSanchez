import React, { useState, useEffect } from 'react';
import { getUsuarios, getRoles, crearUsuarioStaff, cambiarEstadoUsuario, asignarRol, quitarRol } from '../../api/usuarios';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';
import { ProgressSpinner } from 'primereact/progressspinner';
import { Message } from 'primereact/message';

export default function GestionUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [roleModalUsuario, setRoleModalUsuario] = useState(null);

  const cargar = () => Promise.all([getUsuarios(), getRoles()]).then(([u, r]) => { setUsuarios(u); setRoles(r); });

  useEffect(() => {
    cargar()
      .catch((err) => setError(err.message || 'No se pudo cargar la información'))
      .finally(() => setLoading(false));
  }, []);

  const toggleEstado = async (usuario) => {
    try {
      await cambiarEstadoUsuario(usuario.id, usuario.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO');
      await cargar();
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el estado del usuario');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateError('');
    const formData = new FormData(e.target);
    const rolId = formData.get('rolId');
    const payload = {
      primerNombre: formData.get('primerNombre'),
      segundoNombre: formData.get('segundoNombre'),
      apellido: formData.get('apellido'),
      dni: formData.get('dni'),
      correoElectronico: formData.get('correoElectronico'),
      telefono: formData.get('telefono'),
      direccion: formData.get('direccion'),
      nacionalidad: formData.get('nacionalidad'),
      rolIds: [rolId],
    };
    setCreating(true);
    try {
      await crearUsuarioStaff(payload);
      await cargar();
      setIsCreateOpen(false);
      e.target.reset();
    } catch (err) {
      setCreateError(err.message || 'No se pudo crear el usuario');
    } finally {
      setCreating(false);
    }
  };

  const removeRoleFromUser = async (usuario, rol) => {
    if (usuario.roles.length === 1) {
      alert('El usuario debe tener al menos un rol.');
      return;
    }
    try {
      await quitarRol(usuario.id, rol.id);
      await cargar();
      setRoleModalUsuario((prev) => prev && ({ ...prev, roles: prev.roles.filter((r) => r !== rol.nombre) }));
    } catch (err) {
      setError(err.message || 'No se pudo remover el rol');
    }
  };

  const addRoleToUser = async (usuario, rol) => {
    if (usuario.roles.includes(rol.nombre)) return;
    try {
      await asignarRol(usuario.id, rol.id);
      await cargar();
      setRoleModalUsuario((prev) => prev && ({ ...prev, roles: [...prev.roles, rol.nombre] }));
    } catch (err) {
      setError(err.message || 'No se pudo asignar el rol');
    }
  };

  const usuarioTemplate = (row) => (
    <div className="flex align-items-center gap-4 py-2">
      <div className="w-3rem h-3rem border-circle flex align-items-center justify-content-center font-bold text-xl shadow-2 bg-primary text-primary-reverse">
        {row.nombre.charAt(0).toUpperCase()}
      </div>
      <div className="flex flex-column">
        <span className="font-bold text-color text-lg">{row.nombre}</span>
        <span className="text-sm text-color-secondary mt-1">{row.username}</span>
      </div>
    </div>
  );

  const rolesTemplate = (row) => (
    <div className="flex gap-2">
      {row.roles.map((r) => (
        <span key={r} className={`px-3 py-1 border-round-3xl text-xs font-bold flex align-items-center gap-2 shadow-1 ${r === 'admin' ? 'bg-primary text-primary-reverse' : 'surface-100 text-color-secondary border-1 surface-border'}`}>
          <i className={r === 'admin' ? 'pi pi-shield' : 'pi pi-user'} style={{ fontSize: '12px' }}></i>
          <span className="uppercase tracking-widest">{r === 'admin' ? 'Admin' : 'Cliente'}</span>
        </span>
      ))}
    </div>
  );

  const estadoTemplate = (row) => (
    <Button
      label={row.estado || 'ACTIVO'}
      className={`p-button-sm p-button-rounded font-bold tracking-widest text-xs px-3 shadow-1 ${row.estado === 'INACTIVO' ? 'bg-gray-200 text-gray-600 border-none' : 'bg-green-100 text-green-700 border-none'}`}
      onClick={() => toggleEstado(row)}
    />
  );

  const accionesTemplate = (row) => (
    <div className="flex justify-content-end pr-4">
      <Button icon="pi pi-shield" label="Roles" className="p-button-text p-button-sm" onClick={() => setRoleModalUsuario(row)} />
    </div>
  );

  if (loading) {
    return <div className="flex justify-content-center p-8"><ProgressSpinner style={{ width: '3rem', height: '3rem' }} /></div>;
  }

  return (
    <div className="flex flex-column gap-5">
      <div className="flex flex-column md:flex-row justify-content-between align-items-start md:align-items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-color m-0">Gestión de Usuarios</h1>
          <p className="text-color-secondary mt-1">Administra los accesos y roles del sistema.</p>
        </div>
        <Button label="Nuevo Usuario" icon="pi pi-plus" className="p-button-primary" onClick={() => { setCreateError(''); setIsCreateOpen(true); }} />
      </div>

      {error && <Message severity="error" text={error} />}

      <div className="solid-bg-white border-round-3xl shadow-4 overflow-hidden border-1 border-200">
        <DataTable value={usuarios} paginator rows={10} className="p-datatable-lg border-none" rowHover>
          <Column field="nombre" header="Usuario" body={usuarioTemplate} sortable style={{ minWidth: '300px' }} className="pl-4"></Column>
          <Column field="roles" header="Roles Asignados" body={rolesTemplate} style={{ minWidth: '200px' }}></Column>
          <Column field="estado" header="Estado de Cuenta" body={estadoTemplate} sortable style={{ minWidth: '150px' }}></Column>
          <Column body={accionesTemplate} align="right" className="pr-4"></Column>
        </DataTable>
      </div>

      <Dialog header="Registrar Usuario de Staff" visible={isCreateOpen} onHide={() => setIsCreateOpen(false)} style={{ width: '450px' }}>
        <form onSubmit={handleCreate} className="flex flex-column gap-4 pt-3">
          {createError && <Message severity="error" text={createError} />}
          <div className="grid formgrid">
            <div className="field col-4">
              <label htmlFor="primerNombre">Primer Nombre</label>
              <InputText id="primerNombre" name="primerNombre" required className="w-full" placeholder="Ana" />
            </div>
            <div className="field col-4">
              <label htmlFor="segundoNombre">Segundo Nombre</label>
              <InputText id="segundoNombre" name="segundoNombre" className="w-full" placeholder="María" />
            </div>
            <div className="field col-4">
              <label htmlFor="apellido">Apellido</label>
              <InputText id="apellido" name="apellido" required className="w-full" placeholder="Pérez" />
            </div>
          </div>
          <div className="flex flex-column gap-2">
            <label htmlFor="correoElectronico">Correo Electrónico</label>
            <IconField iconPosition="left" className="w-full">
              <InputIcon className="pi pi-envelope" />
              <InputText id="correoElectronico" name="correoElectronico" type="email" required className="w-full" placeholder="ana@ejemplo.com" />
            </IconField>
          </div>
          <div className="grid formgrid">
            <div className="field col-6">
              <label htmlFor="dni">Cédula</label>
              <InputText id="dni" name="dni" required className="w-full" placeholder="1000000000" />
            </div>
            <div className="field col-6">
              <label htmlFor="telefono">Celular</label>
              <InputText id="telefono" name="telefono" required className="w-full" placeholder="0991234567" />
            </div>
          </div>
          <div className="grid formgrid">
            <div className="field col-6">
              <label htmlFor="direccion">Dirección</label>
              <InputText id="direccion" name="direccion" required className="w-full" placeholder="Av. Siempre Viva 123" />
            </div>
            <div className="field col-6">
              <label htmlFor="nacionalidad">Nacionalidad</label>
              <InputText id="nacionalidad" name="nacionalidad" required defaultValue="Ecuatoriana" className="w-full" />
            </div>
          </div>
          <Message severity="info" text="El usuario y la contraseña de primer acceso se generan automáticamente y se envían al correo indicado." className="w-full" />
          <div className="flex flex-column gap-2">
            <label htmlFor="rolId">Rol Inicial</label>
            <Dropdown id="rolId" name="rolId" options={roles.map((r) => ({ label: r.nombre === 'admin' ? 'Administrador' : 'Cliente', value: r.id }))} className="w-full" />
          </div>
          <div className="flex gap-2 mt-2">
            <Button label="Cancelar" type="button" className="p-button-text flex-1" onClick={() => setIsCreateOpen(false)} disabled={creating} />
            <Button label={creating ? 'Creando...' : 'Crear Usuario'} type="submit" className="p-button-primary flex-1" disabled={creating} />
          </div>
        </form>
      </Dialog>

      <Dialog header={`Gestionar Roles - ${roleModalUsuario?.nombre}`} visible={!!roleModalUsuario} onHide={() => setRoleModalUsuario(null)} style={{ width: '400px' }}>
        {roleModalUsuario && (
          <div className="flex flex-column gap-4 pt-3">
            <div>
              <h4 className="text-sm text-color-secondary uppercase mb-3">Roles Actuales</h4>
              <div className="flex flex-column gap-2">
                {roleModalUsuario.roles.map((rNombre) => {
                  const rol = roles.find((r) => r.nombre === rNombre);
                  return (
                    <div key={rNombre} className="flex justify-content-between align-items-center surface-ground p-3 border-round-lg border-1 surface-border">
                      <span className="font-bold text-color capitalize">{rNombre === 'admin' ? 'Administrador' : 'Cliente'}</span>
                      {rol && <Button icon="pi pi-times" className="p-button-rounded p-button-text p-button-danger p-button-sm" onClick={() => removeRoleFromUser(roleModalUsuario, rol)} tooltip="Remover Rol" />}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-top-1 surface-border">
              <h4 className="text-sm text-color-secondary uppercase mb-3">Añadir Rol</h4>
              <div className="flex flex-column gap-2">
                {roles.filter((r) => !roleModalUsuario.roles.includes(r.nombre)).map((r) => (
                  <Button key={r.id} label={r.nombre === 'admin' ? 'Administrador' : 'Cliente'} icon="pi pi-plus" className="p-button-outlined p-button-primary w-full justify-content-start" onClick={() => addRoleToUser(roleModalUsuario, r)} />
                ))}
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
