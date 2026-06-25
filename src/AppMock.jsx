import { useState, useEffect, useCallback } from 'react';
import {
  mockHorariosPermitidos, mockFechasBloqueadas, mockReservasAceptadas, mockCrearReserva,
} from './mockData';
import { validarReserva, prettyDate } from './validation';
import Header from './components/Header';
import ReservationForm from './components/ReservationForm';
import SuccessMessage from './components/SuccessMessage';
import ErrorMessage from './components/ErrorMessage';

// === Parámetros de negocio (iguales a App.jsx) ===
const MAX_DIAS = 14;
const APLICA_EXTREME = true;

const LOGO_URL = 'https://i.imgur.com/pFSdY5G.jpeg';
const MOCK_ACCOUNT = { username: 'demo@familiaaln.org' };

// Versión de prueba de la app: sin MSAL ni Microsoft Graph.
// El botón de "Iniciar sesión" solo simula el ingreso, y los datos
// (horarios, fechas bloqueadas, reservas) están hardcodeados en mockData.js.
export default function AppMock() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [data, setData] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const cargarDatos = useCallback(async () => {
    setLoadingData(true);
    setLoadError('');
    setData({
      horarios: mockHorariosPermitidos(),
      fechasBloqueadas: mockFechasBloqueadas(),
      reservasAceptadas: mockReservasAceptadas(),
    });
    setLoadingData(false);
  }, []);

  useEffect(() => {
    if (isAuthenticated && !data) cargarDatos();
  }, [isAuthenticated, data, cargarDatos]);

  const login = () => setIsAuthenticated(true);
  const logout = () => {
    setIsAuthenticated(false);
    setData(null);
    setResult(null);
  };

  const handleSubmit = async (form, clearForm) => {
    setSubmitting(true);
    try {
      const reservasAceptadas = mockReservasAceptadas();
      const dataForValidation = { ...data, reservasAceptadas };

      const v = validarReserva(form, dataForValidation, MAX_DIAS, APLICA_EXTREME);
      const record = {
        ...form,
        fechaLinda: prettyDate(form.fecha),
        horaFin: v.horaFin,
        estado: v.status,
        motivo: v.motivo,
      };

      mockCrearReserva(record);

      setResult(record);
      if (v.status === 'Aceptado') {
        clearForm();
        setData((d) => ({ ...d, reservasAceptadas: mockReservasAceptadas() }));
      }
    } catch (e) {
      setLoadError(e.message || 'Ocurrió un error al guardar la reserva.');
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => setResult(null);

  // ----- Pantalla de login -----
  if (!isAuthenticated) {
    return (
      <div className="page">
        <Header account={null} />
        <main className="main">
          <div className="login-card">
            <div className="logo-circle logo-circle--lg">
              <img src={LOGO_URL} alt="Logo" onError={(e) => { e.target.style.display = 'none'; }} />
            </div>
            <h1 className="login-title">Reservas de Salas</h1>
            <p className="login-desc">
              Modo de prueba: hacé clic para continuar (sin necesidad de cuenta real).
            </p>
            <button className="btn-primary" onClick={login}>
              Iniciar sesión con Microsoft
            </button>
            <p className="login-note">
              Acceso exclusivo para cuentas <strong>@familiaaln.org</strong>
            </p>
          </div>
        </main>
      </div>
    );
  }

  // ----- App autenticada (mock) -----
  return (
    <div className="page">
      <Header account={MOCK_ACCOUNT} onLogout={logout} />
      <main className="main">
        {loadError && (
          <div className="banner-error">
            <span>⚠️ {loadError}</span>
            <button className="btn-link" onClick={cargarDatos}>Reintentar</button>
          </div>
        )}

        {loadingData && !data && (
          <div className="loading-block">
            <span className="spinner spinner--dark" />
            <span>Cargando datos del sitio…</span>
          </div>
        )}

        {result && result.estado === 'Aceptado' && (
          <SuccessMessage record={result} onReset={reset} />
        )}
        {result && result.estado === 'Rechazado' && (
          <ErrorMessage record={result} onReset={reset} />
        )}

        {!result && data && (
          <ReservationForm
            data={data}
            maxDias={MAX_DIAS}
            aplicaExtreme={APLICA_EXTREME}
            submitting={submitting}
            onSubmit={handleSubmit}
          />
        )}
      </main>
    </div>
  );
}
