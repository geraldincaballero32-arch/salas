import React from 'react';
import ReactDOM from 'react-dom/client';
import { MOCK_MODE } from './mockMode';
import AppMock from './AppMock.jsx';
import './styles.css';

function renderApp(children) {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>{children}</React.StrictMode>
  );
}

if (MOCK_MODE) {
  // Modo de prueba: no se toca MSAL ni Microsoft Graph.
  renderApp(<AppMock />);
} else {
  // Carga MSAL solo cuando se conecta con Microsoft de verdad.
  const { MsalProvider } = await import('@azure/msal-react');
  const { EventType } = await import('@azure/msal-browser');
  const { msalInstance } = await import('./authConfig');
  const { default: App } = await import('./App.jsx');

  const accounts = msalInstance.getAllAccounts();
  if (accounts.length > 0) {
    msalInstance.setActiveAccount(accounts[0]);
  }

  msalInstance.addEventCallback((event) => {
    if (event.eventType === EventType.LOGIN_SUCCESS && event.payload?.account) {
      msalInstance.setActiveAccount(event.payload.account);
    }
  });

  await msalInstance.initialize();
  renderApp(
    <MsalProvider instance={msalInstance}>
      <App />
    </MsalProvider>
  );
}
