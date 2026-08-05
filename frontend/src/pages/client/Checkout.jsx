import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useReserva } from '../../context/ReservaContext';
import { crearReserva, confirmarReserva } from '../../api/reservas';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';

const COLOR_POR_TIPO = { VIP: '#a855f7', DBOX: '#f97316', GENERAL: '#14b8a6' };

export default function Checkout() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { selectedFuncion, selectedSeats, confirmPurchase, timerSeconds } = useReserva();

  if (!selectedFuncion || !selectedSeats || selectedSeats.length === 0) {
    return (
      <div className="text-center py-8 text-color-secondary">
        <p>No hay una selección de asientos activa.</p>
        <Button label="Volver al catálogo" link onClick={() => navigate('/')} />
      </div>
    );
  }

  const total = selectedSeats.reduce((acc, s) => acc + s.precio, 0);
  const mm = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const ss = String(timerSeconds % 60).padStart(2, '0');

  const handleConfirm = async () => {
    setError('');
    setLoading(true);
    try {
      const reserva = await crearReserva({ funcionId: selectedFuncion.id, asientoIds: selectedSeats.map((s) => s.id) });
      await confirmarReserva(reserva.id);
      confirmPurchase({ reservaId: reserva.id });
      navigate(`/boletos/${reserva.id}`, { state: { success: true } });
    } catch (err) {
      setError(err.message || 'No se pudo completar la reserva. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-column gap-5 py-5">
      <div className="text-center mb-2">
        <h1 className="text-4xl font-bold text-color m-0">Confirma tu Reserva</h1>
        <p className="text-color-secondary mt-2">Tienes {mm}:{ss} minutos para completar la reserva antes de que se liberen los asientos.</p>
      </div>

      <div className="solid-bg-white border-round-3xl shadow-4 overflow-hidden flex flex-column relative border-1 border-200">
        <div className="p-4 flex align-items-center gap-3 border-bottom-1 surface-border" style={{ backgroundColor: 'var(--cn-ink)', borderBottomStyle: 'dashed' }}>
          <i className="pi pi-video text-2xl" style={{ color: 'var(--cn-gold)' }}></i>
          <div className="flex flex-column">
            <span className="font-bold text-lg" style={{ color: '#f5f7f5' }}>{selectedFuncion.pelicula?.nombre}</span>
            <span className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.65)' }}>{selectedFuncion.fecha} · {selectedFuncion.horaInicio?.slice(0, 5)}</span>
          </div>
        </div>

        <div className="p-4 flex flex-column bg-white">
          <span className="text-color-secondary font-bold text-xs uppercase tracking-wide mb-3">Tus Asientos ({selectedSeats.length} / 6)</span>
          <div className="flex flex-column gap-2 overflow-y-auto custom-scrollbar max-h-15rem pr-2">
            {selectedSeats.map((seat) => (
              <div key={seat.id} className="flex justify-content-between align-items-center p-2 border-round-lg surface-50 border-1 border-300">
                <div className="flex align-items-center gap-3">
                  <div className="w-1rem h-2rem border-round-sm shadow-1" style={{ backgroundColor: COLOR_POR_TIPO[seat.seccionTipo] }}></div>
                  <div className="flex flex-column gap-1">
                    <span className="text-xs font-bold text-color uppercase">{seat.seccionNombre}</span>
                    <span className="text-xs text-color-secondary">Fila {seat.fila} • Asiento {seat.numero}</span>
                  </div>
                </div>
                <span className="font-bold text-color">${seat.precio.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 surface-50 border-top-1 surface-border" style={{ borderTopStyle: 'dashed' }}>
          {error && <Message severity="error" text={error} className="w-full mb-3" />}
          <div className="flex justify-content-between align-items-center pt-1 mb-4">
            <span className="text-color-secondary font-bold uppercase text-xs tracking-wide">Total a pagar en taquilla</span>
            <span className="text-4xl font-bold text-primary">${total.toFixed(2)}</span>
          </div>

          <div className="flex align-items-center gap-3 text-sm text-color-secondary bg-green-50 p-3 border-round-xl border-1 border-green-200 mb-4">
            <i className="pi pi-info-circle text-green-500 text-xl"></i>
            <span>El pago no forma parte de este sistema; se realiza en taquilla al retirar tu boleto. Aquí solo confirmas tu reserva.</span>
          </div>

          <Button
            label={loading ? 'Confirmando...' : 'Confirmar Reserva'}
            icon={loading ? 'pi pi-spin pi-spinner' : 'pi pi-check-circle'}
            onClick={handleConfirm}
            disabled={loading}
            className="w-full p-button-lg p-button-primary shadow-3 border-round-xl"
          />
        </div>
      </div>
    </div>
  );
}
