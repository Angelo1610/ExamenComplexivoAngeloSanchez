import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getReserva } from '../../api/reservas';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { Toast } from 'primereact/toast';
import { ProgressSpinner } from 'primereact/progressspinner';

export default function VerBoletos() {
  const { reservaId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [reserva, setReserva] = useState(null);
  const [boletos, setBoletos] = useState([]);
  const [selectedBoleto, setSelectedBoleto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const toast = useRef(null);

  useEffect(() => {
    getReserva(reservaId)
      .then((r) => {
        setReserva(r);
        // El backend guarda cada boleto ligado a un detalleReservaId (asiento/sección/precio
        // viven en Reserva.detalles, no duplicados en Boleto) — se unen aquí para la vista.
        const detallesPorId = new Map((r.detalles ?? []).map((d) => [d.id, d]));
        setBoletos((r.boletos ?? []).map((b) => ({ ...b, detalle: detallesPorId.get(b.detalleReservaId) })));
        if (state?.success) {
          toast.current?.show({ severity: 'success', summary: '¡Reserva Confirmada!', detail: 'Tus boletos electrónicos están listos.', life: 5000 });
        }
      })
      .catch((err) => setError(err.message || 'No se pudieron cargar los boletos'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservaId]);

  if (loading) {
    return <div className="flex justify-content-center py-8"><ProgressSpinner style={{ width: '3rem', height: '3rem' }} /></div>;
  }

  if (error || !reserva) return <div className="p-5 text-center text-red-500">{error || 'Reserva no encontrada'}</div>;

  return (
    <div className="max-w-5xl mx-auto flex flex-column gap-5 py-4">
      <Toast ref={toast} position="top-right" />

      <div className="flex flex-column md:flex-row justify-content-between align-items-start md:align-items-center gap-4 py-4 border-bottom-1 surface-border">
        <div>
          <h1 className="text-3xl font-bold text-color m-0">Boletos Electrónicos</h1>
          <p className="text-color-secondary mt-2 m-0">
            Reserva <span className="font-mono font-bold">{reserva.codigoReserva}</span> · {reserva.peliculaNombre} · {reserva.salaNombre}
          </p>
        </div>
        <Button label="Ir a Mis Reservas" icon="pi pi-book" className="p-button-outlined" onClick={() => navigate('/mis-reservas')} />
      </div>

      {boletos.length === 0 ? (
        <div className="text-center py-6 text-color-secondary">
          <p>Esta reserva todavía no tiene boletos generados (confírmala primero).</p>
        </div>
      ) : (
        <div className="flex flex-column gap-4 pb-6">
          <AnimatePresence>
            {boletos.map((boleto, index) => (
              <motion.div
                key={boleto.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                onClick={() => setSelectedBoleto(boleto)}
              >
                <div className="flex flex-column md:flex-row solid-bg-white border-round-3xl shadow-3 overflow-hidden border-1 border-200 cursor-pointer hover:shadow-6 transition-all">
                  <div className="w-1rem" style={{ backgroundColor: 'var(--cn-gold)' }}></div>

                  <div className="flex-1 p-4 md:p-5 flex flex-column justify-content-between">
                    <div className="flex justify-content-between align-items-start mb-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-primary mb-2 block">Boleto Activo</span>
                        <h3 className="text-xl font-bold text-color m-0">{reserva.peliculaNombre}</h3>
                      </div>
                      <div className="surface-100 text-color-secondary font-mono text-xs px-2 py-1 border-round-lg border-1 surface-border">
                        {boleto.codigoBoleto}
                      </div>
                    </div>

                    <div className="flex flex-column md:flex-row align-items-start md:align-items-center gap-4 text-sm text-color-secondary mb-4">
                      <div className="flex align-items-center gap-2"><i className="pi pi-calendar text-primary"></i>{reserva.funcionFecha} · {reserva.funcionHoraInicio?.slice(0, 5)}</div>
                      <div className="flex align-items-center gap-2"><i className="pi pi-building text-primary"></i>{reserva.salaNombre}</div>
                    </div>

                    <div className="flex gap-5 mt-auto">
                      <div className="flex flex-column">
                        <span className="text-xs text-color-secondary uppercase tracking-wide">Sección</span>
                        <span className="font-bold text-xl text-color">{boleto.detalle?.seccionNombre}</span>
                      </div>
                      <div className="flex flex-column border-left-1 border-300 pl-5">
                        <span className="text-xs text-color-secondary uppercase tracking-wide">Asiento</span>
                        <span className="font-bold text-xl text-color">{boleto.detalle?.filaLetra}-{boleto.detalle?.numeroAsiento}</span>
                      </div>
                    </div>
                  </div>

                  <div className="w-full md:w-16rem surface-50 p-4 md:p-5 flex flex-row md:flex-column align-items-center justify-content-center gap-4 border-top-1 md:border-top-none border-dashed border-300">
                    <div className="bg-white p-2 border-round-2xl shadow-2 hidden md:block">
                      <img src={boleto.qrDataUri} alt="Código QR" className="w-7rem h-7rem object-cover" />
                    </div>
                    <div className="flex-1 flex flex-column align-items-center w-full">
                      <span className="font-bold text-2xl text-color mb-2 hidden md:block">${Number(boleto.detalle?.precioUnitario ?? 0).toFixed(2)}</span>
                      <Button icon="pi pi-eye" label="Ver QR" className="p-button-outlined p-button-secondary p-button-sm w-full border-round-xl" onClick={(e) => { e.stopPropagation(); setSelectedBoleto(boleto); }} />
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Dialog
        visible={!!selectedBoleto}
        onHide={() => setSelectedBoleto(null)}
        showHeader={false}
        contentClassName="p-0"
        className="border-round-3xl overflow-hidden shadow-6 m-0"
        style={{ width: 'auto' }}
      >
        {selectedBoleto && (
          <div className="solid-bg-white p-5 flex flex-column align-items-center justify-content-center relative" style={{ minWidth: '320px' }}>
            <Button icon="pi pi-times" className="p-button-rounded p-button-text p-button-secondary absolute z-5" style={{ top: '0.5rem', right: '0.5rem' }} onClick={() => setSelectedBoleto(null)} />
            <h3 className="text-color font-bold m-0 mb-4 uppercase tracking-widest text-xs">Escanea tu Acceso</h3>
            <div className="w-18rem h-18rem border-round-xl overflow-hidden p-2 border-2 surface-border bg-white shadow-1">
              <img src={selectedBoleto.qrDataUri} alt="Código QR" className="w-full h-full object-contain" />
            </div>
            <span className="font-mono text-xs text-color-secondary mt-4 font-bold surface-100 px-3 py-2 border-round-lg border-1 surface-border">
              BOLETO: {selectedBoleto.codigoBoleto}
            </span>
          </div>
        )}
      </Dialog>
    </div>
  );
}
