import { useState } from 'react';

const LOGO_URL = 'https://i.imgur.com/pFSdY5G.jpeg';

export default function Header({ account, onLogout }) {
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="app-header">
      <div className="logo-circle">
        {logoError ? (
          <span className="logo-fallback">FAN</span>
        ) : (
          <img src={LOGO_URL} alt="Logo" onError={() => setLogoError(true)} />
        )}
      </div>
      <div className="header-titles">
        <div className="header-title">Sistema de Reservas de Salas</div>
        <div className="header-subtitle">Familia Alcanzando las Naciones</div>
      </div>
      {account && (
        <div className="header-user">
          <span className="user-email">{account.username}</span>
          <button className="btn-logout" onClick={onLogout}>Salir</button>
        </div>
      )}
    </header>
  );
}
