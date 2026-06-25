# Sistema de Reservas de Salas — Familia Alcanzando las Naciones

Aplicación web en **React + Vite** con autenticación **Microsoft Entra ID (Azure AD)** vía **MSAL**, que lee y escribe en listas de **SharePoint Online** mediante **Microsoft Graph API**.

---

## 1. Requisitos

- Node.js 18 o superior
- Una cuenta con permisos para registrar apps en Azure AD
- El sitio de SharePoint: `https://alnbolivia.sharepoint.com/sites/ReservasdeSalas`

## 2. Instalación

```bash
npm install
cp .env.example .env   # luego completá tus valores
npm run dev            # http://localhost:5173
```

Para producción:

```bash
npm run build          # genera la carpeta dist/
npm run preview        # previsualiza el build local
```

---

## 3. Configurar Azure AD (App Registration)

1. Portal de Azure → **Microsoft Entra ID** → **App registrations** → **New registration**.
2. Tipo de cuenta: **Single tenant** (solo tu organización).
3. **Redirect URI** → plataforma **Single-page application (SPA)**:
   - `http://localhost:5173` (desarrollo)
   - La URL de la página de SharePoint donde embebas la app (producción)
4. Copiá **Application (client) ID** y **Directory (tenant) ID** al archivo `.env`.
5. **API permissions** → **Microsoft Graph** → **Delegated**:
   - `User.Read`
   - `Sites.ReadWrite.All`
   
   Luego **Grant admin consent** (lo hace un administrador).

> Si tu organización no permite `Sites.ReadWrite.All` amplio, usá **Sites.Selected** y otorgá acceso solo a este sitio desde Graph; deberás ajustar el scope en `src/authConfig.js`.

---

## 4. Variables de entorno (`.env`)

| Variable | Descripción |
|---|---|
| `VITE_CLIENT_ID` | Application (client) ID de Azure AD |
| `VITE_TENANT_ID` | Directory (tenant) ID |
| `VITE_REDIRECT_URI` | URL de retorno tras el login |
| `VITE_SP_HOSTNAME` | `alnbolivia.sharepoint.com` |
| `VITE_SP_SITE_PATH` | `/sites/ReservasdeSalas` |
| `VITE_SP_SITE_ID` | (opcional) siteId de Graph ya resuelto |

---

## 5. Listas de SharePoint

Creá estas tres listas en el sitio. **Importante:** Graph usa los *nombres internos* de columna, que se fijan al crear la columna por primera vez (sin espacios). Si renombrás una columna después, el nombre interno NO cambia. Verificá los nombres internos en *Configuración de la lista → columna → final de la URL (`Field=...`)* y, si difieren, ajustá `src/graphService.js`.

### Lista: `Reservas`
| Columna (interno) | Tipo |
|---|---|
| `Title` | Texto (nombre del solicitante) |
| `TipoCelula` | Choice: Damas, Varones, Evolution, Extreme |
| `Sala` | Choice (las 10 salas) |
| `FechaReserva` | Fecha |
| `HoraInicio` | Texto |
| `Duracion` | Choice: 1 Hora, 1 Hora y 30 minutos, 2 Horas |
| `HoraFin` | Texto |
| `Celular` | Texto |
| `Correo` | Texto |
| `Estado` | Choice: Pendiente, Aceptado, Rechazado |
| `MotivoRechazo` | Texto |

### Lista: `HorariosPermitidos`
| Columna (interno) | Tipo |
|---|---|
| `DiaSemana` | Choice: Lunes … Domingo |
| `HoraInicio` | Texto (`HH:MM`) |
| `HoraFin` | Texto (`HH:MM`) |
| `SoloExtreme` | Sí/No (boolean) |

Ejemplo de filas (sábado con bloque exclusivo Extreme):

| DiaSemana | HoraInicio | HoraFin | SoloExtreme |
|---|---|---|---|
| Sábado | 08:00 | 15:00 | No |
| Sábado | 15:00 | 19:00 | **Sí** |
| Lunes | 08:00 | 22:00 | No |

### Lista: `FechasBloqueadas`
| Columna (interno) | Tipo |
|---|---|
| `Title` | Texto (motivo) |
| `Fecha` | Fecha |

---

## 6. Reglas de negocio (en `src/validation.js`)

Al enviar, en este orden:

1. **Rango de fecha** → máximo 14 días desde hoy (`MAX_DIAS` en `App.jsx`).
2. **Fecha bloqueada** → "Fecha bloqueada por la organización".
3. **Horario permitido** → debe caber dentro de un bloque de `HorariosPermitidos`, si no: "Horario fuera de atención".
4. **Restricción Extreme** → bloques `SoloExtreme` (sábado 15–19h) solo para grupo Extreme.
5. **Choque de horario** → no puede haber otra reserva *Aceptada* en la misma sala+fecha con traslape.
6. **HoraFin** se calcula automáticamente = HoraInicio + Duración.

Si pasa todo → `Estado = Aceptado`; si no → `Estado = Rechazado` con su motivo. En ambos casos se escribe la fila en `Reservas`.

---

## 7. Hospedar en SharePoint

El build (`dist/`) usa rutas **relativas** (`base: './'`), así que se puede alojar en cualquier carpeta:

1. `npm run build`.
2. Subí el contenido de `dist/` a una biblioteca de documentos (p. ej. **Site Assets**).
3. Embebé la app en una página de SharePoint con el web part **Insertar / Embed** apuntando al `index.html`, o serví la página directamente.
4. Agregá esa URL como **Redirect URI (SPA)** en Azure AD y en `VITE_REDIRECT_URI`.

> Para una integración 100% nativa (web part dentro de la página) la alternativa es migrar a **SPFx (SharePoint Framework)**; esta app SPA es más simple y suficiente para el caso de uso.

---

## 8. Estructura

```
src/
  main.jsx              # entrada + MsalProvider
  App.jsx               # auth, carga de datos, submit
  authConfig.js         # configuración MSAL + scopes
  graphService.js       # llamadas a Microsoft Graph / SharePoint
  validation.js         # utilidades de fecha y las 6 reglas
  styles.css            # estilos (tema rojo institucional)
  components/
    Header.jsx
    ReservationForm.jsx
    SuccessMessage.jsx
    ErrorMessage.jsx
```
# salas
