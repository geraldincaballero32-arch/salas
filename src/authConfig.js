import { PublicClientApplication, LogLevel } from '@azure/msal-browser';

// ---------------------------------------------------------------------
// Configuración MSAL (Microsoft Authentication Library)
// Los valores se leen desde variables de entorno (.env).
// ---------------------------------------------------------------------
export const msalConfig = {
  auth: {
    clientId: import.meta.env.VITE_CLIENT_ID,
    authority: `https://login.microsoftonline.com/${import.meta.env.VITE_TENANT_ID}`,
    redirectUri: import.meta.env.VITE_REDIRECT_URI || window.location.origin,
    postLogoutRedirectUri: import.meta.env.VITE_REDIRECT_URI || window.location.origin,
  },
  cache: {
    cacheLocation: 'sessionStorage',
    storeAuthStateInCookie: false,
  },
  system: {
    loggerOptions: {
      loggerCallback: (level, message) => {
        if (level === LogLevel.Error) console.error(message);
      },
      logLevel: LogLevel.Warning,
    },
  },
};

// Permisos (scopes) de Microsoft Graph necesarios para leer/escribir
// en las listas de SharePoint del sitio.
export const loginRequest = {
  scopes: ['User.Read', 'Sites.ReadWrite.All'],
};

export const graphConfig = {
  graphBaseUrl: 'https://graph.microsoft.com/v1.0',
};

export const msalInstance = new PublicClientApplication(msalConfig);
