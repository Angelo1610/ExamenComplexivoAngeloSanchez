import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPeliculas, getFunciones } from '../../api/peliculas';
import { InputText } from 'primereact/inputtext';
import { Calendar } from 'primereact/calendar';
import { Button } from 'primereact/button';
import { DataView } from 'primereact/dataview';
import { IconField } from 'primereact/iconfield';
import { InputIcon } from 'primereact/inputicon';
import { ProgressSpinner } from 'primereact/progressspinner';

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function CatalogoPeliculas() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState(null);
  const [peliculas, setPeliculas] = useState([]);
  const [peliculaIdsConFuncion, setPeliculaIdsConFuncion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const gridRef = useRef(null);

  useEffect(() => {
    getPeliculas()
      .then(setPeliculas)
      .catch((err) => setError(err.message || 'No se pudieron cargar las películas'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!filterDate) {
      setPeliculaIdsConFuncion(null);
      return;
    }
    getFunciones({ fecha: toIsoDate(filterDate) })
      .then((funciones) => setPeliculaIdsConFuncion(new Set(funciones.map((f) => f.pelicula?.id))))
      .catch(() => setPeliculaIdsConFuncion(new Set()));
  }, [filterDate]);

  const filteredPeliculas = peliculas.filter((p) => {
    if (searchTerm && !p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) && !p.clasificacion.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    if (peliculaIdsConFuncion && !peliculaIdsConFuncion.has(p.id)) {
      return false;
    }
    return true;
  });

  const gridItem = (pelicula) => (
    <div className="col-12 md:col-6 lg:col-4" key={pelicula.id}>
      <div
        className="h-full flex flex-column surface-card border-round-2xl overflow-hidden shadow-2 hover:shadow-6 transition-all transition-duration-200 cursor-pointer border-1 border-100"
        onClick={() => navigate(`/pelicula/${pelicula.id}`)}
      >
        <div className="relative w-full flex align-items-center justify-content-center" style={{ aspectRatio: '4 / 3', backgroundColor: 'var(--cn-ink)' }}>
          {pelicula.posterUrl ? (
            <img src={pelicula.posterUrl} alt={pelicula.nombre} className="w-full h-full object-cover" />
          ) : (
            <i className="pi pi-video" style={{ fontSize: '3rem', color: 'var(--cn-gold)' }}></i>
          )}
          <span
            className="absolute top-0 right-0 m-2 px-2 py-1 border-round-lg text-xs font-bold shadow-1"
            style={{ backgroundColor: 'var(--cn-gold)', color: 'var(--cn-ink)' }}
          >
            {pelicula.estado === 'CARTELERA' ? 'En cartelera' : pelicula.estado === 'PROXIMAMENTE' ? 'Próximamente' : 'Finalizada'}
          </span>
        </div>

        <div className="flex flex-column gap-3 p-3 flex-1">
          <h3
            className="text-lg font-bold text-color m-0"
            style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '2.8rem' }}
          >
            {pelicula.nombre}
          </h3>

          <div className="flex align-items-center justify-content-between">
            <span className="text-sm text-color-secondary flex align-items-center gap-2">
              <i className="pi pi-clock text-primary"></i>
              {pelicula.duracionMinutos} min
            </span>
            <span className="px-2 py-1 text-xs font-bold border-round bg-primary-reverse text-primary border-1 border-primary">
              {pelicula.clasificacion}
            </span>
          </div>

          <p className="text-sm text-color-secondary m-0" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {pelicula.descripcion}
          </p>

          <Button
            label="Ver funciones"
            icon="pi pi-arrow-right"
            iconPos="right"
            className="p-button-sm p-button-rounded mt-auto"
            onClick={(e) => { e.stopPropagation(); navigate(`/pelicula/${pelicula.id}`); }}
          />
        </div>
      </div>
    </div>
  );

  const listTemplate = (items) => {
    if (!items || items.length === 0) {
      return (
        <div className="col-12 p-5 text-center">
          <i className="pi pi-search text-6xl text-color-secondary mb-3"></i>
          <h3 className="text-xl font-bold text-color mb-2">Sin resultados</h3>
          <p className="text-color-secondary">No se encontraron películas que coincidan con tus filtros.</p>
          <Button label="Limpiar filtros" className="p-button-text p-button-primary mt-3" onClick={() => { setSearchTerm(''); setFilterDate(null); }} />
        </div>
      );
    }
    return <div className="grid">{items.map((item) => gridItem(item))}</div>;
  };

  return (
    <div className="flex flex-column gap-5">
      <div className="relative animated-lines-bg border-round-3xl overflow-hidden flex align-items-center justify-content-center text-center px-4" style={{ minHeight: '300px' }}>
        <div className="relative z-1 py-5">
          <span
            className="inline-block px-3 py-1 border-round-lg text-xs font-bold mb-3"
            style={{ backgroundColor: 'rgba(232,184,75,0.14)', color: 'var(--cn-gold)', letterSpacing: '0.05em' }}
          >
            CARTELERA
          </span>
          <h1 className="text-5xl font-bold m-0 mb-3" style={{ color: '#f5f7f5' }}>Vive la magia del cine</h1>
          <p className="text-lg m-0 mb-4" style={{ color: 'rgba(255,255,255,0.65)' }}>
            Encuentra tu próxima función favorita y reserva tu butaca.
          </p>
          <Button
            label="Ver Películas"
            icon="pi pi-arrow-down"
            iconPos="right"
            className="p-button-rounded shadow-2"
            onClick={() => gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          />
        </div>
      </div>

      <div className="solid-bg-white p-3 border-round-3xl shadow-2 border-1 border-200">
        <div className="flex flex-column lg:flex-row gap-3 align-items-end">
          <div className="flex flex-column gap-2 flex-1 w-full">
            <label className="text-xs font-medium text-color-secondary">Búsqueda</label>
            <IconField iconPosition="left" className="w-full">
              <InputIcon className="pi pi-search" />
              <InputText value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Título o clasificación..." className="w-full" />
            </IconField>
          </div>

          <div className="flex flex-column gap-2 w-full lg:w-15rem">
            <label className="text-xs font-medium text-color-secondary">Fecha de función</label>
            <IconField iconPosition="left" className="w-full">
              <InputIcon className="pi pi-calendar z-2" />
              <Calendar value={filterDate} onChange={(e) => setFilterDate(e.value)} placeholder="Cualquier fecha" className="w-full" inputClassName="pl-5 w-full" showIcon={false} />
            </IconField>
          </div>

          <Button
            icon="pi pi-times"
            className="p-button-outlined p-button-secondary flex-shrink-0"
            onClick={() => { setSearchTerm(''); setFilterDate(null); }}
          />
        </div>
      </div>

      <div ref={gridRef}>
        <div className="flex justify-content-between align-items-center mb-3">
          <span className="text-color-secondary font-medium">Mostrando {filteredPeliculas.length} películas</span>
        </div>

        {loading ? (
          <div className="flex justify-content-center p-6">
            <ProgressSpinner style={{ width: '3rem', height: '3rem' }} />
          </div>
        ) : error ? (
          <div className="p-5 text-center text-red-500">{error}</div>
        ) : (
          <DataView value={filteredPeliculas} listTemplate={listTemplate} paginator rows={6} />
        )}
      </div>
    </div>
  );
}
