import { useState, useEffect, useCallback } from 'react';
import { useMsal, useIsAuthenticated } from '@azure/msal-react';
import { loginRequest } from './authConfig';
import {
  getHorariosPermitidos, getFechasBloqueadas, getReservasAceptadas, crearReserva,
} from './graphService';
import { validarReserva, prettyDate } from './validation';
import Header from './components/Header';
import ReservationForm from './components/ReservationForm';
import SuccessMessage from './components/SuccessMessage';
import ErrorMessage from './components/ErrorMessage';

// === Parámetros de negocio ===
const MAX_DIAS = 14;        // máximo de días desde hoy
const APLICA_EXTREME = true; // regla sábado 15–19h exclusivo Extreme

const LOGO_URL = 'https://i.imgur.com/pFSdY5G.jpeg';

export default function App() {
  const { instance, accounts } = useMsal();
  const isAuthenticated = useIsAuthenticated();
  const account = accounts[0];

  const [data, setData] = useState(null);       // { horarios, fechasBloqueadas, reservasAceptadas }
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);   // record con estado

  const cargarDatos = useCallback(async () => {
    setLoadingData(true);
    setLoadError('');
    try {
      const [horarios, fechasBloqueadas, reservasAceptadas] = await Promise.all([
        getHorariosPermitidos(),
        getFechasBloqueadas(),
        getReservasAceptadas(),
      ]);
      setData({ horarios, fechasBloqueadas, reservasAceptadas });
    } catch (e) {
      setLoadError(e.message || 'No se pudieron cargar los datos de SharePoint.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && !data) cargarDatos();
  }, [isAuthenticated, data, cargarDatos]);

  const login = () => instance.loginRedirect(loginRequest);
  const logout = () => instance.logoutRedirect({ postLogoutRedirectUri: import.meta.env.VITE_REDIRECT_URI });

  const handleSubmit = async (form, clearForm) => {
    setSubmitting(true);
    try {
      // Releer reservas aceptadas para la verificación de choques más actualizada.
      const reservasAceptadas = await getReservasAceptadas();
      const dataForValidation = { ...data, reservasAceptadas };

      const v = validarReserva(form, dataForValidation, MAX_DIAS, APLICA_EXTREME);
      const record = {
        ...form,
        fechaLinda: prettyDate(form.fecha),
        horaFin: v.horaFin,
        estado: v.status,
        motivo: v.motivo,
      };

      // Escribir SIEMPRE en la lista Reservas con el estado calculado.
      await crearReserva(record);

      setResult(record);
      if (v.status === 'Aceptado') {
        clearForm();
        setData((d) => ({ ...d, reservasAceptadas })); // refrescar cache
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
              Iniciá sesión con tu cuenta institucional para reservar una sala.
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

  // ----- App autenticada -----
  return (
    <div className="page">
      <Header account={account} onLogout={logout} />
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
