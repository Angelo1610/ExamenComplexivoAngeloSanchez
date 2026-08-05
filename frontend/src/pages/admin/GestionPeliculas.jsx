import React, { useState, useEffect } from 'react';
import {
  getPeliculas, crearPelicula, actualizarPelicula, cambiarEstadoPelicula,
  getFunciones, crearFuncion, getSalas,
} from '../../api/peliculas';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputNumber } from 'primereact/inputnumber';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { ProgressSpinner } from 'primereact/progressspinner';
import { Message } from 'primereact/message';

const ESTADO_OPCIONES = [
  { label: 'En cartelera', value: 'CARTELERA' },
  { label: 'Próximamente', value: 'PROXIMAMENTE' },
  { label: 'Finalizada', value: 'FINALIZADA' },
];

function toIsoDate(date) {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, '0'), d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function toIsoTime(date) {
  const h = String(date.getHours()).padStart(2, '0'), m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}:00`;
}

export default function GestionPeliculas() {
  const [peliculas, setPeliculas] = useState([]);
  const [salas, setSalas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ nombre: '', descripcion: '', duracionMinutos: 90, clasificacion: 'PG', estado: 'CARTELERA', posterUrl: '' });
  const [formError, setFormError] = useState('');

  const [funcionesPelicula, setFuncionesPelicula] = useState(null);
  const [funciones, setFunciones] = useState([]);
  const [loadingFunciones, setLoadingFunciones] = useState(false);
  const [nuevaFuncion, setNuevaFuncion] = useState({ salaId: null, fecha: null, horaInicio: null, horaFin: null });
  const [funcionError, setFuncionError] = useState('');

  const loadData = () => {
    setLoading(true);
    Promise.all([getPeliculas(), getSalas()])
      .then(([p, s]) => { setPeliculas(p); setSalas(s); })
      .catch((err) => setError(err.message || 'No se pudo cargar la información'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setFormError('');
    setFormData({ nombre: '', descripcion: '', duracionMinutos: 90, clasificacion: 'PG', estado: 'CARTELERA', posterUrl: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingId(p.id);
    setFormError('');
    setFormData({ nombre: p.nombre, descripcion: p.descripcion, duracionMinutos: p.duracionMinutos, clasificacion: p.clasificacion, estado: p.estado, posterUrl: p.posterUrl ?? '' });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!formData.nombre || !formData.descripcion) {
      setFormError('Completa nombre y descripción.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...formData, posterUrl: formData.posterUrl?.trim() || undefined };
      if (editingId) {
        const updated = await actualizarPelicula(editingId, payload);
        setPeliculas(peliculas.map((p) => (p.id === editingId ? updated : p)));
      } else {
        const created = await crearPelicula(payload);
        setPeliculas([created, ...peliculas]);
      }
      setIsModalOpen(false);
    } catch (err) {
      setFormError(err.message || 'No se pudo guardar la película');
    } finally {
      setSaving(false);
    }
  };

  const toggleEstadoPelicula = async (p, nuevoEstado) => {
    try {
      const updated = await cambiarEstadoPelicula(p.id, nuevoEstado);
      setPeliculas(peliculas.map((x) => (x.id === p.id ? updated : x)));
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el estado');
    }
  };

  const openFunciones = async (p) => {
    setFuncionesPelicula(p);
    setFuncionError('');
    setNuevaFuncion({ salaId: salas[0]?.id ?? null, fecha: null, horaInicio: null, horaFin: null });
    setLoadingFunciones(true);
    try {
      const data = await getFunciones({ peliculaId: p.id });
      setFunciones(data);
    } catch (err) {
      setFuncionError(err.message || 'No se pudieron cargar las funciones');
    } finally {
      setLoadingFunciones(false);
    }
  };

  const handleCrearFuncion = async (e) => {
    e.preventDefault();
    setFuncionError('');
    if (!nuevaFuncion.salaId || !nuevaFuncion.fecha || !nuevaFuncion.horaInicio || !nuevaFuncion.horaFin) {
      setFuncionError('Completa sala, fecha y horas.');
      return;
    }
    try {
      const creada = await crearFuncion({
        peliculaId: funcionesPelicula.id,
        salaId: nuevaFuncion.salaId,
        fecha: toIsoDate(nuevaFuncion.fecha),
        horaInicio: toIsoTime(nuevaFuncion.horaInicio),
        horaFin: toIsoTime(nuevaFuncion.horaFin),
      });
      setFunciones([creada, ...funciones]);
      setNuevaFuncion({ salaId: nuevaFuncion.salaId, fecha: null, horaInicio: null, horaFin: null });
    } catch (err) {
      setFuncionError(err.message || 'No se pudo crear la función');
    }
  };

  const salaOptions = salas.map((s) => ({ label: s.nombre, value: s.id }));

  if (loading) {
    return <div className="flex justify-content-center p-8"><ProgressSpinner style={{ width: '3rem', height: '3rem' }} /></div>;
  }

  return (
    <div className="flex flex-column gap-5">
      <div className="flex flex-column md:flex-row justify-content-between align-items-start md:align-items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-color m-0">Películas y Funciones</h1>
          <p className="text-color-secondary mt-1">Administra la cartelera y programa funciones.</p>
        </div>
        <Button label="Nueva Película" icon="pi pi-plus" className="p-button-primary" onClick={openCreateModal} />
      </div>

      {error && <Message severity="error" text={error} />}

      <div className="flex flex-column gap-4">
        {peliculas.map((p) => (
          <div key={p.id} className="solid-bg-white border-round-3xl shadow-4 overflow-hidden border-1 border-200 flex flex-column md:flex-row hover:shadow-6 transition-all">
            <div className="w-full md:w-14rem h-10rem md:h-auto flex align-items-center justify-content-center flex-shrink-0 overflow-hidden" style={{ backgroundColor: 'var(--cn-ink)' }}>
              {p.posterUrl ? (
                <img src={p.posterUrl} alt={p.nombre} className="w-full h-full object-cover" />
              ) : (
                <i className="pi pi-video" style={{ fontSize: '2.5rem', color: 'var(--cn-gold)' }}></i>
              )}
            </div>
            <div className="flex-1 p-4 md:p-5 flex flex-column justify-content-between relative">
              <div className="absolute top-0 right-0 p-4 flex gap-2">
                <Button icon="pi pi-calendar-plus" className="p-button-rounded p-button-info p-button-text surface-100 hover:surface-200" onClick={() => openFunciones(p)} tooltip="Ver Funciones" />
                <Button icon="pi pi-pencil" className="p-button-rounded p-button-secondary p-button-text surface-100 hover:surface-200 text-color" onClick={() => openEditModal(p)} tooltip="Editar" />
              </div>
              <div className="mb-3 pr-8">
                <h3 className="font-bold text-2xl text-color m-0 mb-2">{p.nombre}</h3>
                <p className="text-color-secondary m-0" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.descripcion}</p>
              </div>
              <div className="flex flex-wrap align-items-center gap-3 mt-auto border-top-1 surface-border pt-3">
                <span className="px-2 py-1 text-xs font-bold border-round bg-primary-reverse text-primary border-1 border-primary">{p.clasificacion}</span>
                <span className="text-sm text-color-secondary flex align-items-center gap-1"><i className="pi pi-clock"></i>{p.duracionMinutos} min</span>
                <Dropdown value={p.estado} options={ESTADO_OPCIONES} onChange={(e) => toggleEstadoPelicula(p, e.value)} className="p-inputtext-sm ml-auto" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <Dialog header={editingId ? 'Editar Película' : 'Registrar Nueva Película'} visible={isModalOpen} onHide={() => setIsModalOpen(false)} style={{ width: '550px' }} breakpoints={{ '960px': '90vw' }}>
        <form onSubmit={handleSave} className="flex flex-column gap-4 pt-3">
          {formError && <Message severity="error" text={formError} />}
          <div className="flex flex-column gap-2">
            <label className="font-medium text-color-secondary">Nombre</label>
            <InputText value={formData.nombre} onChange={(e) => setFormData({ ...formData, nombre: e.target.value })} required />
          </div>
          <div className="flex flex-column gap-2">
            <label className="font-medium text-color-secondary">Descripción</label>
            <InputTextarea value={formData.descripcion} onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })} rows={3} required />
          </div>
          <div className="flex flex-column gap-2">
            <label className="font-medium text-color-secondary">URL de la portada (opcional)</label>
            <InputText value={formData.posterUrl} onChange={(e) => setFormData({ ...formData, posterUrl: e.target.value })} placeholder="https://..." />
            {formData.posterUrl && (
              <img
                src={formData.posterUrl}
                alt="Vista previa de la portada"
                className="w-full h-12rem object-cover border-round-xl border-1 surface-border"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                onLoad={(e) => { e.currentTarget.style.display = 'block'; }}
              />
            )}
          </div>
          <div className="grid">
            <div className="col-4 flex flex-column gap-2">
              <label className="font-medium text-color-secondary">Duración (min)</label>
              <InputNumber value={formData.duracionMinutos} onValueChange={(e) => setFormData({ ...formData, duracionMinutos: e.value })} min={1} />
            </div>
            <div className="col-4 flex flex-column gap-2">
              <label className="font-medium text-color-secondary">Clasificación</label>
              <InputText value={formData.clasificacion} onChange={(e) => setFormData({ ...formData, clasificacion: e.target.value })} placeholder="PG-13" required />
            </div>
            <div className="col-4 flex flex-column gap-2">
              <label className="font-medium text-color-secondary">Estado</label>
              <Dropdown value={formData.estado} options={ESTADO_OPCIONES} onChange={(e) => setFormData({ ...formData, estado: e.value })} />
            </div>
          </div>
          <div className="flex justify-content-end gap-2 mt-3">
            <Button type="button" label="Cancelar" className="p-button-text" onClick={() => setIsModalOpen(false)} disabled={saving} />
            <Button type="submit" label={saving ? 'Guardando...' : 'Guardar'} icon="pi pi-save" disabled={saving} />
          </div>
        </form>
      </Dialog>

      <Dialog header={`Funciones - ${funcionesPelicula?.nombre ?? ''}`} visible={!!funcionesPelicula} onHide={() => setFuncionesPelicula(null)} style={{ width: '700px' }} breakpoints={{ '960px': '90vw' }}>
        {funcionError && <Message severity="error" text={funcionError} className="w-full mb-3" />}

        <form onSubmit={handleCrearFuncion} className="flex flex-wrap gap-3 align-items-end mb-4 p-3 surface-50 border-round-xl">
          <div className="flex flex-column gap-1">
            <label className="text-xs text-color-secondary">Sala</label>
            <Dropdown value={nuevaFuncion.salaId} options={salaOptions} onChange={(e) => setNuevaFuncion({ ...nuevaFuncion, salaId: e.value })} className="p-inputtext-sm" style={{ minWidth: '10rem' }} />
          </div>
          <div className="flex flex-column gap-1">
            <label className="text-xs text-color-secondary">Fecha</label>
            <Calendar value={nuevaFuncion.fecha} onChange={(e) => setNuevaFuncion({ ...nuevaFuncion, fecha: e.value })} className="p-inputtext-sm" />
          </div>
          <div className="flex flex-column gap-1">
            <label className="text-xs text-color-secondary">Hora Inicio</label>
            <Calendar value={nuevaFuncion.horaInicio} onChange={(e) => setNuevaFuncion({ ...nuevaFuncion, horaInicio: e.value })} timeOnly hourFormat="24" className="p-inputtext-sm" />
          </div>
          <div className="flex flex-column gap-1">
            <label className="text-xs text-color-secondary">Hora Fin</label>
            <Calendar value={nuevaFuncion.horaFin} onChange={(e) => setNuevaFuncion({ ...nuevaFuncion, horaFin: e.value })} timeOnly hourFormat="24" className="p-inputtext-sm" />
          </div>
          <Button type="submit" label="Programar" icon="pi pi-plus" className="p-button-sm" />
        </form>

        {loadingFunciones ? (
          <div className="flex justify-content-center p-5"><ProgressSpinner style={{ width: '2rem', height: '2rem' }} /></div>
        ) : (
          <DataTable value={funciones} paginator rows={8} emptyMessage="Esta película todavía no tiene funciones programadas.">
            <Column field="fecha" header="Fecha" />
            <Column header="Horario" body={(f) => `${f.horaInicio?.slice(0, 5)} - ${f.horaFin?.slice(0, 5)}`} />
            <Column header="Sala" body={(f) => f.sala?.nombre} />
            <Column field="estado" header="Estado" />
          </DataTable>
        )}
      </Dialog>
    </div>
  );
}
