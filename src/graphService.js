import { msalInstance, loginRequest, graphConfig } from './authConfig';

// ---------------------------------------------------------------------
// Servicio de Microsoft Graph para SharePoint Online
// ---------------------------------------------------------------------

// Obtiene un access token (silencioso, con fallback a popup).
async function getToken() {
  const account = msalInstance.getActiveAccount();
  if (!account) throw new Error('No hay una sesión activa.');
  try {
    const res = await msalInstance.acquireTokenSilent({ ...loginRequest, account });
    return res.accessToken;
  } catch (e) {
    const res = await msalInstance.acquireTokenPopup(loginRequest);
    return res.accessToken;
  }
}

async function graphFetch(path, options = {}) {
  const token = await getToken();
  const res = await fetch(`${graphConfig.graphBaseUrl}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Graph ${res.status}: ${body}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

// --- Resolución del sitio y de las listas ---

let _siteId = null;
export async function getSiteId() {
  if (_siteId) return _siteId;
  const envId = import.meta.env.VITE_SP_SITE_ID;
  if (envId) {
    _siteId = envId;
    return _siteId;
  }
  const hostname = import.meta.env.VITE_SP_HOSTNAME;
  const sitePath = import.meta.env.VITE_SP_SITE_PATH;
  const data = await graphFetch(`/sites/${hostname}:${sitePath}`);
  _siteId = data.id;
  return _siteId;
}

const _listCache = {};
async function getListId(listName) {
  if (_listCache[listName]) return _listCache[listName];
  const siteId = await getSiteId();
  // Busca la lista por su nombre para murar (displayName).
  const data = await graphFetch(
    `/sites/${siteId}/lists?$filter=displayName eq '${encodeURIComponent(listName)}'`
  );
  const list = data.value && data.value[0];
  if (!list) throw new Error(`No se encontró la lista "${listName}" en el sitio.`);
  _listCache[listName] = list.id;
  return list.id;
}

// Lee todos los items (campos) de una lista.
export async function getListItems(listName) {
  const siteId = await getSiteId();
  const listId = await getListId(listName);
  const items = [];
  let url = `/sites/${siteId}/lists/${listId}/items?expand=fields&$top=200`;
  // Paginación
  while (url) {
    const data = await graphFetch(url);
    items.push(...data.value.map((it) => it.fields));
    const next = data['@odata.nextLink'];
    url = next ? next.replace(graphConfig.graphBaseUrl, '') : null;
  }
  return items;
}

// Crea un item en una lista.
export async function createListItem(listName, fields) {
  const siteId = await getSiteId();
  const listId = await getListId(listName);
  return graphFetch(`/sites/${siteId}/lists/${listId}/items`, {
    method: 'POST',
    body: JSON.stringify({ fields }),
  });
}

// --- Funciones específicas del dominio ---

// Lista: HorariosPermitidos
export async function getHorariosPermitidos() {
  const rows = await getListItems('HorariosPermitidos');
  return rows.map((r) => ({
    diaSemana: r.DiaSemana,
    horaInicio: r.HoraInicio,
    horaFin: r.HoraFin,
    soloExtreme: r.SoloExtreme === true || r.SoloExtreme === 'true' || r.SoloExtreme === 1,
  }));
}

// Lista: FechasBloqueadas
export async function getFechasBloqueadas() {
  const rows = await getListItems('FechasBloqueadas');
  return rows.map((r) => ({
    motivo: r.Title,
    fecha: (r.Fecha || '').slice(0, 10), // YYYY-MM-DD
  }));
}

// Lista: Reservas (solo Aceptadas, para verificar choques)
export async function getReservasAceptadas() {
  const rows = await getListItems('Reservas');
  return rows
    .filter((r) => r.Estado === 'Aceptado')
    .map((r) => ({
      sala: r.Sala,
      fecha: (r.FechaReserva || '').slice(0, 10),
      horaInicio: r.HoraInicio,
      horaFin: r.HoraFin,
    }));
}

// Crea una reserva con el estado calculado.
export async function crearReserva(record) {
  const fields = {
    Title: record.nombre,
    TipoCelula: record.tipoCelula,
    Sala: record.sala,
    // Columna Date de SharePoint espera ISO 8601.
    FechaReserva: `${record.fecha}T00:00:00Z`,
    HoraInicio: record.horaInicio,
    Duracion: record.duracion,
    HoraFin: record.horaFin,
    Celular: record.celular,
    Correo: record.correo,
    Estado: record.estado,
    MotivoRechazo: record.motivo || '',
  };
  return createListItem('Reservas', fields);
}
