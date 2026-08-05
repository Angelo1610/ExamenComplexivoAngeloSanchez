import React, { useState, useEffect } from 'react';
import { getReservas, cancelarReserva } from '../../api/reservas';
import { getPeliculas, getFunciones } from '../../api/peliculas';
import { Dropdown } from 'primereact/dropdown';
import { Calendar } from 'primereact/calendar';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { ProgressSpinner } from 'primereact/progressspinner';
import { Message } from 'primereact/message';

const ESTADO_LABEL = { PENDIENTE: 'Pendiente', CONFIRMADA: 'Confirmada', CANCELADA: 'Cancelada', EXPIRADA: 'Expirada' };
const ESTADO_COLOR = {
  PENDIENTE: 'bg-yellow-100 text-yellow-700',
  CONFIRMADA: 'bg-green-100 text-green-700',
  CANCELADA: 'bg-gray-200 text-gray-600',
  EXPIRADA: 'bg-red-100 text-red-600',
};

function toIsoDate(date) {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, '0'), d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function GestionReservas() {
  const [peliculas, setPeliculas] = useState([]);
  const [funciones, setFunciones] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [peliculaId, setPeliculaId] = useState(null);
  const [funcionId, setFuncionId] = useState(null);
  const [estado, setEstado] = useState(null);
  const [rango, setRango] = useState(null);

  useEffect(() => {
    Promise.all([getPeliculas(), getFunciones()])
      .then(([p, f]) => { setPeliculas(p); setFunciones(f); })
      .catch(() => {});
  }, []);

  const cargar = () => {
    setLoading(true);
    setError('');
    const filtros = { estado: estado ?? undefined, funcionId: funcionId ?? undefined, peliculaId: peliculaId ?? undefined };
    if (rango?.[0]) filtros.fechaInicio = toIsoDate(rango[0]);
    if (rango?.[1]) filtros.fechaFin = toIsoDate(rango[1]);
    getReservas(filtros)
      .then(setReservas)
      .catch((err) => setError(err.message || 'No se pudieron cargar las reservas'))
      .finally(() => setLoading(false));
  };

  useEffect(cargar, []);

  const handleCancelar = async (id) => {
    try {
      await cancelarReserva(id);
      cargar();
    } catch (err) {
      setError(err.message || 'No se pudo cancelar la reserva');
    }
  };

  const funcionOptions = funciones
    .filter((f) => !peliculaId || f.pelicula?.id === peliculaId)
    .map((f) => ({ label: `${f.pelicula?.nombre} · ${f.fecha} ${f.horaInicio?.slice(0, 5)} · ${f.sala?.nombre}`, value: f.id }));

  if (loading && reservas.length === 0) {
    return <div className="flex justify-content-center p-8"><ProgressSpinner style={{ width: '3rem', height: '3rem' }} /></div>;
  }

  return (
    <div className="flex flex-column gap-5">
      <div>
        <h1 className="text-3xl font-bold text-color m-0">Reservas Realizadas</h1>
        <p className="text-color-secondary mt-1">Consulta todas las reservas por película y función, y cancela las que sigan activas.</p>
      </div>

      <div className="solid-bg-white p-4 border-round-3xl shadow-2 border-1 border-200 flex flex-wrap gap-3 align-items-end">
        <div className="flex flex-column gap-1">
          <label className="text-xs text-color-secondary">Película</label>
          <Dropdown
            value={peliculaId}
            options={peliculas.map((p) => ({ label: p.nombre, value: p.id }))}
            onChange={(e) => { setPeliculaId(e.value); setFuncionId(null); }}
            placeholder="Todas"
            showClear
            style={{ minWidth: '12rem' }}
          />
        </div>
        <div className="flex flex-column gap-1">
          <label className="text-xs text-color-secondary">Función</label>
          <Dropdown value={funcionId} options={funcionOptions} onChange={(e) => setFuncionId(e.value)} placeholder="Todas" showClear style={{ minWidth: '16rem' }} />
        </div>
        <div className="flex flex-column gap-1">
          <label className="text-xs text-color-secondary">Estado</label>
          <Dropdown value={estado} options={Object.entries(ESTADO_LABEL).map(([value, label]) => ({ label, value }))} onChange={(e) => setEstado(e.value)} placeholder="Todos" showClear style={{ minWidth: '10rem' }} />
        </div>
        <div className="flex flex-column gap-1">
          <label className="text-xs text-color-secondary">Rango de fechas</label>
          <Calendar value={rango} onChange={(e) => setRango(e.value)} selectionMode="range" readOnlyInput showButtonBar placeholder="Cualquier fecha" />
        </div>
        <Button label="Aplicar Filtros" icon="pi pi-filter" onClick={cargar} />
      </div>

      {error && <Message severity="error" text={error} />}

      <div className="solid-bg-white border-round-3xl shadow-4 overflow-hidden border-1 border-200">
        <DataTable value={reservas} paginator rows={10} loading={loading} className="p-datatable-lg border-none" emptyMessage="No se encontraron reservas para estos filtros.">
          <Column field="codigoReserva" header="Código" body={(r) => <span className="font-mono text-sm">{r.codigoReserva}</span>} />
          <Column header="Cliente" body={(r) => <span className="font-mono text-xs">{r.clienteId}</span>} />
          <Column header="Película / Función" body={(r) => (
            <div className="flex flex-column">
              <span className="font-medium text-color">{r.peliculaNombre}</span>
              <span className="text-xs text-color-secondary">{r.salaNombre} · {r.funcionFecha} {r.funcionHoraInicio?.slice(0, 5)}</span>
            </div>
          )} />
          <Column field="cantidadBoletos" header="Boletos" />
          <Column header="Monto" body={(r) => `$${Number(r.montoTotal).toFixed(2)}`} />
          <Column header="Estado" body={(r) => <span className={`px-2 py-1 border-round text-xs font-bold ${ESTADO_COLOR[r.estado]}`}>{ESTADO_LABEL[r.estado] ?? r.estado}</span>} />
          <Column header="Creada" body={(r) => new Date(r.fechaCreacion).toLocaleString('es-EC')} />
          <Column header="" body={(r) => (
            r.estado === 'PENDIENTE' || r.estado === 'CONFIRMADA'
              ? <Button label="Cancelar" icon="pi pi-times" className="p-button-sm p-button-outlined p-button-danger" onClick={() => handleCancelar(r.id)} />
              : null
          )} align="right" />
        </DataTable>
      </div>
    </div>
  );
}
