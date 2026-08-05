import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getPelicula, getFunciones } from '../../api/peliculas';
import { Button } from 'primereact/button';
import { Calendar } from 'primereact/calendar';
import { ProgressSpinner } from 'primereact/progressspinner';
import { Message } from 'primereact/message';

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function PeliculaDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [pelicula, setPelicula] = useState(null);
  const [funciones, setFunciones] = useState([]);
  const [filterDate, setFilterDate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getPelicula(id), getFunciones({ peliculaId: id })])
      .then(([p, f]) => {
        setPelicula(p);
        setFunciones(f);
      })
      .catch((err) => setError(err.message || 'No se pudo cargar la película'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-content-center p-8">
        <ProgressSpinner style={{ width: '3rem', height: '3rem' }} />
      </div>
    );
  }

  if (error || !pelicula) return <div className="p-5 text-center text-red-500">{error || 'Película no encontrada'}</div>;

  const funcionesFiltradas = filterDate
    ? funciones.filter((f) => f.fecha === toIsoDate(filterDate))
    : funciones;

  const funcionesPorFecha = funcionesFiltradas.reduce((acc, f) => {
    (acc[f.fecha] ??= []).push(f);
    return acc;
  }, {});

  const reservable = pelicula.estado === 'CARTELERA';
  const MENSAJE_NO_RESERVABLE = pelicula.estado === 'PROXIMAMENTE'
    ? 'Esta película es "Próximamente": todavía no está en cartelera, así que no se puede reservar boletos hasta su estreno.'
    : 'Esta película ya no está en cartelera, así que no se pueden reservar boletos para sus funciones.';

  return (
    <div className="flex flex-column gap-4">
      <Button label="Volver al catálogo" icon="pi pi-arrow-left" className="p-button-text p-button-plain w-12rem" onClick={() => navigate('/')} />

      <div className="solid-bg-white border-round-3xl p-4 md:p-6 shadow-4 border-1 border-200 flex flex-column md:flex-row gap-5">
        <div className="flex align-items-center justify-content-center border-round-2xl flex-shrink-0" style={{ width: '100%', maxWidth: '220px', aspectRatio: '2/3', backgroundColor: 'var(--cn-ink)' }}>
          {pelicula.posterUrl ? (
            <img src={pelicula.posterUrl} alt={pelicula.nombre} className="w-full h-full object-cover border-round-2xl" />
          ) : (
            <i className="pi pi-video" style={{ fontSize: '3.5rem', color: 'var(--cn-gold)' }}></i>
          )}
        </div>

        <div className="flex-1 flex flex-column gap-3">
          <div className="flex align-items-center gap-2">
            <span className="px-2 py-1 text-xs font-bold border-round bg-primary-reverse text-primary border-1 border-primary">{pelicula.clasificacion}</span>
            <span className="text-sm text-color-secondary flex align-items-center gap-1"><i className="pi pi-clock"></i>{pelicula.duracionMinutos} min</span>
          </div>
          <h1 className="text-3xl font-bold text-color m-0">{pelicula.nombre}</h1>
          <p className="text-color-secondary m-0">{pelicula.descripcion}</p>
        </div>
      </div>

      <div className="solid-bg-white border-round-3xl p-4 md:p-6 shadow-2 border-1 border-200">
        <div className="flex flex-column md:flex-row justify-content-between align-items-start md:align-items-center gap-3 mb-4">
          <h2 className="text-xl font-bold text-color m-0">Funciones disponibles</h2>
          <Calendar value={filterDate} onChange={(e) => setFilterDate(e.value)} placeholder="Filtrar por fecha" showButtonBar />
        </div>

        {!reservable && <Message severity="info" text={MENSAJE_NO_RESERVABLE} className="w-full mb-4" />}

        {Object.keys(funcionesPorFecha).length === 0 ? (
          <p className="text-color-secondary">No hay funciones programadas para esta selección.</p>
        ) : (
          <div className="flex flex-column gap-4">
            {Object.entries(funcionesPorFecha).sort(([a], [b]) => a.localeCompare(b)).map(([fecha, lista]) => (
              <div key={fecha}>
                <h3 className="text-sm font-bold text-color-secondary uppercase mb-2">
                  {new Date(`${fecha}T00:00:00`).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })}
                </h3>
                <div className="flex flex-wrap gap-3">
                  {lista.sort((a, b) => a.horaInicio.localeCompare(b.horaInicio)).map((f) => (
                    <div key={f.id} className="p-3 border-round-xl border-1 border-200 surface-50 flex flex-column gap-2" style={{ minWidth: '160px' }}>
                      <span className="font-bold text-color">{f.horaInicio?.slice(0, 5)} - {f.horaFin?.slice(0, 5)}</span>
                      <span className="text-xs text-color-secondary flex align-items-center gap-1"><i className="pi pi-building"></i>{f.sala?.nombre}</span>
                      <Button
                        label={reservable ? 'Elegir asientos' : 'No disponible'}
                        icon={reservable ? 'pi pi-arrow-right' : 'pi pi-lock'}
                        iconPos="right"
                        disabled={!reservable}
                        className="p-button-sm p-button-rounded"
                        onClick={() => navigate(`/funcion/${f.id}/asientos`)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
