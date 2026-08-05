import React, { createContext, useContext, useState, useRef, useEffect } from 'react';

const ReservaContext = createContext(null);

export const useReserva = () => useContext(ReservaContext);

const DURACION_RESERVA_SEGUNDOS = 300; // 5 minutos, según el examen

export function ReservaProvider({ children }) {
  const [selectedFuncion, setSelectedFuncion] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);

  const [showLimitModal, setShowLimitModal] = useState(false);
  const [showTimeoutModal, setShowTimeoutModal] = useState(false);

  const [timerSeconds, setTimerSeconds] = useState(DURACION_RESERVA_SEGUNDOS);
  const [timerActive, setTimerActive] = useState(false);
  const timerRef = useRef(null);

  const [lastPurchase, setLastPurchase] = useState(null);

  // seat: { id (asientoId), fila, numero, seccionId, seccionNombre, seccionTipo, precio }
  // Máximo 6 boletos por reserva (regla de negocio del examen).
  const toggleSeat = (seat) => {
    setSelectedSeats(prev => {
      if (prev.some(s => s.id === seat.id)) return prev.filter(s => s.id !== seat.id);
      if (prev.length >= 6) {
        setShowLimitModal(true);
        return prev;
      }
      const next = [...prev, seat];
      if (next.length === 1) startTimer();
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedSeats([]);
    setSelectedFuncion(null);
    stopTimer();
    setTimerSeconds(DURACION_RESERVA_SEGUNDOS);
  };

  const setFuncionAndResetSeats = (funcion) => {
    setSelectedFuncion(funcion);
    setSelectedSeats([]);
    stopTimer();
    setTimerSeconds(DURACION_RESERVA_SEGUNDOS);
  };

  const startTimer = (seconds = DURACION_RESERVA_SEGUNDOS) => {
    setTimerSeconds(seconds);
    if (timerRef.current) clearInterval(timerRef.current);
    setTimerActive(true);
    timerRef.current = setInterval(() => {
      setTimerSeconds(s => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          setTimerActive(false);
          setSelectedSeats([]);
          setSelectedFuncion(null);
          setShowTimeoutModal(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setTimerActive(false);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const confirmPurchase = (purchaseData) => {
    setLastPurchase(purchaseData);
    stopTimer();
    setTimerSeconds(DURACION_RESERVA_SEGUNDOS);
    setSelectedSeats([]);
    setSelectedFuncion(null);
    setShowTimeoutModal(false);
    setShowLimitModal(false);
  };

  return (
    <ReservaContext.Provider value={{
      selectedFuncion,
      setSelectedFuncion,
      setFuncionAndResetSeats,
      selectedSeats,
      setSelectedSeats,
      toggleSeat,
      clearSelection,
      showLimitModal,
      setShowLimitModal,
      showTimeoutModal,
      setShowTimeoutModal,
      timerSeconds,
      timerActive,
      startTimer,
      stopTimer,
      confirmPurchase,
      lastPurchase,
    }}>
      {children}
    </ReservaContext.Provider>
  );
}

export default ReservaContext;
