import React, { useState, useEffect } from 'react';
import { getSalas, getSecciones, getFilas, getAsientos } from '../../api/peliculas';
import { Dropdown } from 'primereact/dropdown';
import { ProgressSpinner } from 'primereact/progressspinner';
import { Message } from 'primereact/message';

const COLOR_POR_TIPO = { VIP: '#a855f7', DBOX: '#f97316', GENERAL: '#14b8a6' };
const ESTADO_COLOR = { DISPONIBLE: 'bg-green-100 text-green-700', RESERVADO: 'bg-yellow-100 text-yellow-700', OCUPADO: 'bg-gray-300 text-gray-700' };

export default function ConsultaSalas() {
  const [salas, setSalas] = useState([]);
  const [salaId, setSalaId] = useState(null);
  const [secciones, setSecciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingDetalle, setLoadingDetalle] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getSalas()
      .then((data) => { setSalas(data); setSalaId(data[0]?.id ?? null); })
      .catch((err) => setError(err.message || 'No se pudieron cargar las salas'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!salaId) return;
    setLoadingDetalle(true);
    getSecciones(salaId)
      .then(async (secs) => {
        const conFilas = await Promise.all(secs.map(async (s) => {
          const filas = await getFilas(s.id);
          const filasConAsientos = await Promise.all(filas.map(async (f) => ({ ...f, asientos: await getAsientos(f.id) })));
          return { ...s, filas: filasConAsientos };
        }));
        setSecciones(conFilas);
      })
      .catch((err) => setError(err.message || 'No se pudo cargar el detalle de la sala'))
      .finally(() => setLoadingDetalle(false));
  }, [salaId]);

  if (loading) {
    return <div className="flex justify-content-center p-8"><ProgressSpinner style={{ width: '3rem', height: '3rem' }} /></div>;
  }

  return (
    <div className="flex flex-column gap-5">
      <div>
        <h1 className="text-3xl font-bold text-color m-0">Salas, Secciones y Asientos</h1>
        <p className="text-color-secondary mt-1">Consulta la estructura física de cada sala del cine.</p>
      </div>

      {error && <Message severity="error" text={error} />}

      <div className="solid-bg-white p-4 border-round-3xl shadow-2 border-1 border-200 flex align-items-center gap-3">
        <label className="font-medium text-color-secondary">Sala</label>
        <Dropdown value={salaId} options={salas.map((s) => ({ label: s.nombre, value: s.id }))} onChange={(e) => setSalaId(e.value)} style={{ minWidth: '14rem' }} />
      </div>

      {loadingDetalle ? (
        <div className="flex justify-content-center p-6"><ProgressSpinner style={{ width: '2.5rem', height: '2.5rem' }} /></div>
      ) : (
        <div className="flex flex-column gap-4">
          {secciones.map((s) => {
            const todosAsientos = s.filas.flatMap((f) => f.asientos);
            const conteo = { DISPONIBLE: 0, RESERVADO: 0, OCUPADO: 0 };
            todosAsientos.forEach((a) => { conteo[a.estado] = (conteo[a.estado] ?? 0) + 1; });
            return (
              <div key={s.id} className="solid-bg-white border-round-3xl shadow-2 border-1 border-200 p-4">
                <div className="flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                  <div className="flex align-items-center gap-3">
                    <div className="w-1rem h-1rem border-circle" style={{ backgroundColor: COLOR_POR_TIPO[s.tipo] }}></div>
                    <h3 className="text-lg font-bold text-color m-0">{s.nombre}</h3>
                    <span className="px-2 py-1 text-xs font-bold border-round bg-primary-reverse text-primary border-1 border-primary">${Number(s.precio).toFixed(2)}</span>
                  </div>
                  <div className="flex gap-2 text-xs font-bold">
                    <span className={`px-2 py-1 border-round ${ESTADO_COLOR.DISPONIBLE}`}>{conteo.DISPONIBLE} disponibles</span>
                    <span className={`px-2 py-1 border-round ${ESTADO_COLOR.RESERVADO}`}>{conteo.RESERVADO} reservados</span>
                    <span className={`px-2 py-1 border-round ${ESTADO_COLOR.OCUPADO}`}>{conteo.OCUPADO} ocupados</span>
                  </div>
                </div>
                <div className="flex flex-column gap-2">
                  {s.filas.sort((a, b) => a.letra.localeCompare(b.letra)).map((f) => (
                    <div key={f.id} className="flex align-items-center gap-2">
                      <span className="w-2rem text-center text-sm font-bold text-color-secondary">{f.letra}</span>
                      <div className="flex gap-1 flex-wrap">
                        {f.asientos.sort((a, b) => a.numero - b.numero).map((a) => (
                          <span key={a.id} className={`w-2rem h-2rem flex align-items-center justify-content-center border-round text-xs font-bold ${ESTADO_COLOR[a.estado]}`}>
                            {a.numero}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
