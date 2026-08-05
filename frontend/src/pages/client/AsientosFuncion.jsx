import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getMapaAsientos } from '../../api/peliculas';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Message } from 'primereact/message';
import { ProgressSpinner } from 'primereact/progressspinner';
import SeatGrid from '../../components/client/SeatGrid';
import { useReserva } from '../../context/ReservaContext';

const COLOR_POR_TIPO = {
  VIP: 'var(--purple-500, #a855f7)',
  DBOX: 'var(--orange-500, #f97316)',
  GENERAL: 'var(--teal-500, #14b8a6)',
};

export default function AsientosFuncion() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [mapa, setMapa] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seccionActivaId, setSeccionActivaId] = useState(null);
  const [showSummaryDialog, setShowSummaryDialog] = useState(false);

  const {
    setFuncionAndResetSeats, selectedSeats, toggleSeat,
    showLimitModal, setShowLimitModal, showTimeoutModal, setShowTimeoutModal,
  } = useReserva();

  useEffect(() => {
    getMapaAsientos(id)
      .then((data) => {
        setMapa(data);
        setFuncionAndResetSeats(data.funcion);
        setSeccionActivaId(data.sala?.secciones?.[0]?.id ?? null);
      })
      .catch((err) => setError(err.message || 'No se pudo cargar la función'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (selectedSeats.length === 0) setShowSummaryDialog(false);
  }, [selectedSeats]);

  if (loading) {
    return (
      <div className="flex justify-content-center p-8">
        <ProgressSpinner style={{ width: '3rem', height: '3rem' }} />
      </div>
    );
  }

  if (error || !mapa) return <div className="p-5 text-center text-red-500">{error || 'Función no encontrada'}</div>;

  const { funcion, sala } = mapa;
  const secciones = sala.secciones ?? [];
  const seccionActiva = secciones.find((s) => s.id === seccionActivaId) ?? secciones[0];
  const colorActivo = COLOR_POR_TIPO[seccionActiva?.tipo] || 'var(--primary-color)';
  const reservable = funcion.pelicula?.estado === 'CARTELERA' && funcion.estado === 'PROGRAMADA';

  const handleToggleSeat = (seat) => {
    if (!reservable) return;
    toggleSeat({
      ...seat,
      seccionId: seccionActiva.id,
      seccionNombre: seccionActiva.nombre,
      seccionTipo: seccionActiva.tipo,
      precio: Number(seccionActiva.precio),
    });
  };

  const total = selectedSeats.reduce((acc, s) => acc + (s.precio ?? 0), 0);

  const handleProceed = () => {
    if (selectedSeats.length > 0) navigate('/checkout');
  };

  return (
    <div className="flex flex-column gap-4">
      <Button label="Volver al catálogo" icon="pi pi-arrow-left" className="p-button-text p-button-plain w-12rem" onClick={() => navigate('/')} />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="solid-bg-white border-round-3xl p-4 md:p-6 shadow-4 border-1 border-200"
      >
        <div className="flex flex-column md:flex-row justify-content-between align-items-start md:align-items-center gap-3 mb-4">
          <div>
            <h2 className="text-2xl font-bold text-color m-0">{funcion.pelicula?.nombre}</h2>
            <p className="text-color-secondary mt-1 mb-0">
              {sala.nombre} • {funcion.fecha} • {funcion.horaInicio?.slice(0, 5)}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {secciones.map((s) => (
              <Button
                key={s.id}
                label={`${s.nombre} · $${Number(s.precio).toFixed(2)}`}
                className={`p-button-sm ${seccionActiva?.id === s.id ? '' : 'p-button-outlined'}`}
                style={seccionActiva?.id === s.id ? { backgroundColor: COLOR_POR_TIPO[s.tipo], border: 'none' } : { borderColor: COLOR_POR_TIPO[s.tipo], color: COLOR_POR_TIPO[s.tipo] }}
                onClick={() => setSeccionActivaId(s.id)}
              />
            ))}
          </div>
        </div>

        {!reservable && (
          <Message
            severity="warn"
            className="w-full mb-4"
            text={
              funcion.pelicula?.estado === 'PROXIMAMENTE'
                ? 'Esta película es "Próximamente": todavía no está en cartelera, así que no se pueden reservar boletos para esta función hasta su estreno.'
                : 'Esta función ya no admite reservas (la película no está en cartelera o la función ya no está programada).'
            }
          />
        )}

        <AnimatePresence mode="wait">
          {seccionActiva && (
            <motion.div key={seccionActiva.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={!reservable ? { opacity: 0.5, pointerEvents: 'none' } : undefined}>
              <SeatGrid seccion={seccionActiva} selectedSeats={selectedSeats} onToggleSeat={handleToggleSeat} zoneColor={colorActivo} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {reservable && selectedSeats.length > 0 && (
          <motion.div initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }} className="fixed bottom-0 right-0 m-4 z-5 md:m-6">
            <Button
              label={`Resumen de Reserva (${selectedSeats.length})`}
              icon="pi pi-ticket"
              className="p-button-rounded p-button-primary p-button-lg shadow-6"
              onClick={() => setShowSummaryDialog(true)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <Dialog
        header="Resumen de Reserva"
        visible={showSummaryDialog}
        onHide={() => setShowSummaryDialog(false)}
        breakpoints={{ '960px': '75vw', '640px': '90vw' }}
        style={{ width: '450px' }}
        contentClassName="p-0"
        className="overflow-hidden border-round-2xl"
      >
        <div className="w-full flex flex-column relative min-h-full">
          <div className="p-3 bg-primary-reverse text-primary flex align-items-center gap-3 border-bottom-1 surface-border" style={{ borderBottomStyle: 'dashed' }}>
            <i className="pi pi-video text-2xl"></i>
            <div className="flex flex-column">
              <span className="font-bold text-sm">{funcion.pelicula?.nombre}</span>
              <span className="text-xs mt-1 text-color-secondary">{sala.nombre} • {funcion.fecha} {funcion.horaInicio?.slice(0, 5)}</span>
            </div>
          </div>

          <div className="flex-1 p-4 flex flex-column bg-white">
            <div className="flex justify-content-between align-items-center mb-4">
              <span className="text-color-secondary font-bold text-xs uppercase tracking-wide">Tus Asientos</span>
              <span className="px-2 py-1 text-xs border-round-xl font-bold bg-primary text-primary-reverse">{selectedSeats.length} / 6</span>
            </div>

            <div className="flex flex-column gap-2 overflow-y-auto custom-scrollbar pr-2 max-h-15rem">
              {selectedSeats.map((seat) => (
                <div key={seat.id} className="flex justify-content-between align-items-center p-2 border-round-lg surface-50 border-1 border-300">
                  <div className="flex align-items-center gap-3">
                    <div className="w-1rem h-2rem border-round-sm shadow-1" style={{ backgroundColor: COLOR_POR_TIPO[seat.seccionTipo] }}></div>
                    <div className="flex flex-column gap-1">
                      <span className="text-xs font-bold text-color uppercase">{seat.seccionNombre}</span>
                      <span className="text-xs text-color-secondary">Fila {seat.fila} • Asiento {seat.numero}</span>
                    </div>
                  </div>
                  <span className="font-bold text-color bg-white px-2 py-1 border-round border-1 border-200">${seat.precio.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 surface-50 border-top-1 surface-border mt-auto" style={{ borderTopStyle: 'dashed' }}>
            <div className="flex justify-content-between align-items-center mb-4">
              <span className="text-color-secondary font-bold uppercase text-xs tracking-wide">Total a pagar</span>
              <span className="text-3xl font-bold text-color">${total.toFixed(2)}</span>
            </div>
            <Button label="Continuar con la reserva" icon="pi pi-check-circle" onClick={handleProceed} className="w-full p-button-lg p-button-primary shadow-3 border-round-xl" />
          </div>
        </div>
      </Dialog>

      <Dialog header="Aviso de selección" visible={showLimitModal} onHide={() => setShowLimitModal(false)} breakpoints={{ '960px': '75vw', '640px': '90vw' }} style={{ width: '50vw' }}>
        <p className="m-0">Ya alcanzaste el límite permitido de 6 boletos por reserva. Para continuar, quita un asiento seleccionado y vuelve a intentarlo.</p>
      </Dialog>

      <Dialog header="Tiempo agotado" visible={showTimeoutModal} onHide={() => { setShowTimeoutModal(false); navigate('/'); }} breakpoints={{ '960px': '75vw', '640px': '90vw' }} style={{ width: '50vw' }}>
        <p className="m-0">La reserva se canceló automáticamente porque el tiempo para completarla se terminó. Serás redirigido al catálogo.</p>
      </Dialog>
    </div>
  );
}
