import React, { useState, useEffect } from 'react';
import { getReporteConsolidado } from '../../api/reservas';
import { getPeliculas } from '../../api/peliculas';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { ProgressSpinner } from 'primereact/progressspinner';
import { Message } from 'primereact/message';

function toIsoDate(date) {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, '0'), d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function primerDiaMes() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export default function Reportes() {
  const [rango, setRango] = useState([primerDiaMes(), new Date()]);
  const [peliculaId, setPeliculaId] = useState(null);
  const [peliculas, setPeliculas] = useState([]);
  const [reporte, setReporte] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { getPeliculas().then(setPeliculas).catch(() => {}); }, []);

  const cargar = () => {
    setLoading(true);
    setError('');
    getReporteConsolidado({
      fechaInicio: rango?.[0] ? toIsoDate(rango[0]) : undefined,
      fechaFin: rango?.[1] ? toIsoDate(rango[1]) : undefined,
      peliculaId: peliculaId ?? undefined,
    })
      .then(setReporte)
      .catch((err) => setError(err.message || 'No se pudo generar el reporte'))
      .finally(() => setLoading(false));
  };

  useEffect(cargar, []);

  const totalReservas = reporte?.resumen?.totalReservas ?? 0;
  const porEstado = reporte?.resumen?.porEstado ?? {};
  const ingresosTotales = reporte?.resumen?.ingresosTotales ?? '0.00';
  const porPelicula = reporte?.porPelicula ?? [];
  const porSeccion = reporte?.porSeccion ?? [];
  const ocupacionPorFuncion = reporte?.ocupacionPorFuncion ?? [];
  const ocupacionPromedio = ocupacionPorFuncion.length
    ? (ocupacionPorFuncion.reduce((acc, f) => acc + f.porcentajeOcupacion, 0) / ocupacionPorFuncion.length).toFixed(0)
    : null;

  return (
    <div className="flex flex-column gap-5">
      <div>
        <h1 className="text-3xl font-bold text-color m-0">Reporte Consolidado</h1>
        <p className="text-color-secondary mt-1">Cantidad de reservas, disponibilidad y ocupación por película, función y sección.</p>
      </div>

      <div className="solid-bg-white p-4 border-round-3xl shadow-2 border-1 border-200 flex flex-wrap gap-3 align-items-end">
        <div className="flex flex-column gap-1">
          <label className="text-xs text-color-secondary">Rango de fechas</label>
          <Calendar value={rango} onChange={(e) => setRango(e.value)} selectionMode="range" readOnlyInput showButtonBar />
        </div>
        <div className="flex flex-column gap-1">
          <label className="text-xs text-color-secondary">Película</label>
          <Dropdown value={peliculaId} options={peliculas.map((p) => ({ label: p.nombre, value: p.id }))} onChange={(e) => setPeliculaId(e.value)} placeholder="Todas" showClear style={{ minWidth: '12rem' }} />
        </div>
        <Button label="Aplicar Filtros" icon="pi pi-filter" onClick={cargar} />
      </div>

      {error && <Message severity="error" text={error} />}

      {loading ? (
        <div className="flex justify-content-center p-6"><ProgressSpinner style={{ width: '3rem', height: '3rem' }} /></div>
      ) : (
        <>
          <div className="grid">
            <div className="col-12 md:col-4">
              <div className="solid-bg-white border-round-2xl shadow-2 border-1 border-200 p-4 flex align-items-center gap-3">
                <div className="w-3rem h-3rem border-round-xl flex align-items-center justify-content-center" style={{ backgroundColor: 'rgba(232,184,75,0.14)' }}>
                  <i className="pi pi-ticket text-2xl" style={{ color: 'var(--cn-gold-dark)' }}></i>
                </div>
                <div>
                  <span className="block text-xs text-color-secondary uppercase">Total Reservas</span>
                  <span className="text-2xl font-bold text-color">{totalReservas}</span>
                </div>
              </div>
            </div>
            <div className="col-12 md:col-4">
              <div className="solid-bg-white border-round-2xl shadow-2 border-1 border-200 p-4 flex align-items-center gap-3">
                <div className="w-3rem h-3rem border-round-xl flex align-items-center justify-content-center bg-green-100">
                  <i className="pi pi-check-circle text-2xl text-green-600"></i>
                </div>
                <div>
                  <span className="block text-xs text-color-secondary uppercase">Ingresos (confirmadas)</span>
                  <span className="text-2xl font-bold text-color">${ingresosTotales}</span>
                </div>
              </div>
            </div>
            <div className="col-12 md:col-4">
              <div className="solid-bg-white border-round-2xl shadow-2 border-1 border-200 p-4 flex align-items-center gap-3">
                <div className="w-3rem h-3rem border-round-xl flex align-items-center justify-content-center bg-blue-100">
                  <i className="pi pi-chart-pie text-2xl text-blue-600"></i>
                </div>
                <div>
                  <span className="block text-xs text-color-secondary uppercase">Ocupación Promedio</span>
                  <span className="text-2xl font-bold text-color">{ocupacionPromedio !== null ? `${ocupacionPromedio}%` : '—'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="solid-bg-white border-round-3xl shadow-2 border-1 border-200 p-4">
            <h3 className="text-lg font-bold text-color mt-0 mb-3">Estado de las reservas</h3>
            <div className="flex flex-wrap gap-3">
              {Object.entries(porEstado).map(([estado, cantidad]) => (
                <span key={estado} className="px-3 py-2 border-round-xl surface-50 border-1 border-200 text-sm font-bold text-color">{estado}: {cantidad}</span>
              ))}
            </div>
          </div>

          <div className="solid-bg-white border-round-3xl shadow-2 border-1 border-200 overflow-hidden">
            <h3 className="text-lg font-bold text-color p-4 pb-0 m-0">Por Película</h3>
            <DataTable value={porPelicula} paginator rows={8} emptyMessage="Sin datos para el rango seleccionado.">
              <Column field="peliculaNombre" header="Película" />
              <Column field="cantidadReservas" header="Reservas" />
              <Column header="Ingresos" body={(row) => `$${Number(row.ingresos ?? 0).toFixed(2)}`} />
            </DataTable>
          </div>

          <div className="solid-bg-white border-round-3xl shadow-2 border-1 border-200 overflow-hidden">
            <h3 className="text-lg font-bold text-color p-4 pb-0 m-0">Por Sección</h3>
            <DataTable value={porSeccion} paginator rows={8} emptyMessage="Sin datos para el rango seleccionado.">
              <Column field="seccionNombre" header="Sección" />
              <Column field="seccionTipo" header="Tipo" />
              <Column field="boletosVendidos" header="Boletos Vendidos" />
              <Column header="Ingresos" body={(row) => `$${Number(row.ingresos ?? 0).toFixed(2)}`} />
            </DataTable>
          </div>

          <div className="solid-bg-white border-round-3xl shadow-2 border-1 border-200 overflow-hidden">
            <h3 className="text-lg font-bold text-color p-4 pb-0 m-0">Disponibilidad y Ocupación por Función</h3>
            <DataTable value={ocupacionPorFuncion} paginator rows={8} emptyMessage="Sin funciones para el rango seleccionado.">
              <Column field="peliculaNombre" header="Película" />
              <Column field="salaNombre" header="Sala" />
              <Column header="Función" body={(row) => `${row.fecha} ${row.horaInicio?.slice(0, 5)}`} />
              <Column header="Asientos" body={(row) => `${row.asientosVendidos} / ${row.asientosTotales}`} />
              <Column header="Ocupación" body={(row) => `${row.porcentajeOcupacion}%`} />
            </DataTable>
          </div>
        </>
      )}
    </div>
  );
}
