import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getReporteMisReservas, cancelarReserva } from '../../api/reservas';
import { Button } from 'primereact/button';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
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

export default function MisReservas() {
  const navigate = useNavigate();
  const [reservas, setReservas] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rango, setRango] = useState(null);
  const [estado, setEstado] = useState(null);

  const cargar = () => {
    setLoading(true);
    const filtros = { estado: estado ?? undefined };
    if (rango?.[0]) filtros.fechaInicio = toIsoDate(rango[0]);
    if (rango?.[1]) filtros.fechaFin = toIsoDate(rango[1]);
    getReporteMisReservas(filtros)
      .then((data) => { setReservas(data.reservas ?? []); setResumen(data.resumen ?? null); })
      .catch((err) => setError(err.message || 'No se pudieron cargar tus reservas'))
      .finally(() => setLoading(false));
  };

  useEffect(cargar, [rango, estado]);

  const handleCancelar = async (id) => {
    try {
      await cancelarReserva(id);
      cargar();
    } catch (err) {
      setError(err.message || 'No se pudo cancelar la reserva');
    }
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-column gap-5 py-4">
      <div className="flex flex-column md:flex-row justify-content-between align-items-start md:align-items-center gap-4 py-4 border-bottom-1 surface-border">
        <div>
          <h1 className="text-3xl font-bold text-color m-0">Mis Reservas</h1>
          <p className="text-color-secondary mt-2 m-0">Historial de tus reservas de boletos de cine.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Calendar value={rango} onChange={(e) => setRango(e.value)} selectionMode="range" placeholder="Rango de fechas" showButtonBar readOnlyInput />
          <Dropdown value={estado} options={Object.entries(ESTADO_LABEL).map(([value, label]) => ({ label, value }))} onChange={(e) => setEstado(e.value)} placeholder="Estado" showClear />
        </div>
      </div>

      {error && <Message severity="error" text={error} />}

      {resumen && !loading && (
        <div className="flex flex-wrap gap-3">
          <span className="px-3 py-2 border-round-xl solid-bg-white border-1 border-200 text-sm font-bold text-color">Total: {resumen.totalReservas}</span>
          {Object.entries(resumen.porEstado ?? {}).map(([e, c]) => (
            <span key={e} className={`px-3 py-2 border-round-xl text-sm font-bold ${ESTADO_COLOR[e] ?? ''}`}>{ESTADO_LABEL[e] ?? e}: {c}</span>
          ))}
          <span className="px-3 py-2 border-round-xl solid-bg-white border-1 border-200 text-sm font-bold text-color">Monto confirmado: ${resumen.montoTotalConfirmado}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-content-center py-8"><ProgressSpinner style={{ width: '3rem', height: '3rem' }} /></div>
      ) : reservas.length === 0 ? (
        <div className="text-center py-8 text-color-secondary">
          <p>No se encontraron reservas.</p>
          <Button label="Explorar Cartelera" link onClick={() => navigate('/')} />
        </div>
      ) : (
        <div className="flex flex-column gap-3 pb-6">
          {reservas.map((r) => (
            <div key={r.id} className="solid-bg-white border-round-2xl shadow-2 border-1 border-200 p-4 flex flex-column md:flex-row justify-content-between align-items-start md:align-items-center gap-3">
              <div className="flex flex-column gap-1">
                <div className="flex align-items-center gap-2">
                  <span className="font-bold text-lg text-color">{r.peliculaNombre}</span>
                  <span className={`px-2 py-1 border-round text-xs font-bold ${ESTADO_COLOR[r.estado]}`}>{ESTADO_LABEL[r.estado] ?? r.estado}</span>
                </div>
                <span className="text-sm text-color-secondary">{r.salaNombre} · {r.funcionFecha} {r.funcionHoraInicio?.slice(0, 5)} · {r.cantidadBoletos} boleto(s) · ${Number(r.montoTotal).toFixed(2)}</span>
                <span className="text-xs text-color-secondary font-mono">{r.codigoReserva}</span>
              </div>
              <div className="flex gap-2">
                {r.estado === 'CONFIRMADA' && (
                  <Button label="Ver Boletos" icon="pi pi-qrcode" className="p-button-sm" onClick={() => navigate(`/boletos/${r.id}`)} />
                )}
                {(r.estado === 'PENDIENTE' || r.estado === 'CONFIRMADA') && (
                  <Button label="Cancelar" icon="pi pi-times" className="p-button-sm p-button-outlined p-button-danger" onClick={() => handleCancelar(r.id)} />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
