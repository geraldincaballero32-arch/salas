// ---------------------------------------------------------------------
// Utilidades de fecha/hora y reglas de negocio
// ---------------------------------------------------------------------

export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export const SALAS = [
  'Sala Híbrida 1', 'Sala Híbrida 2', 'Patio delantero', 'Cafetería', 'Cocina',
  'Parrillero', 'Sector Fogata', 'Hall de Producción', 'Hall del 2do piso', 'Jardín',
];

export const TIPOS_CELULA = ['Damas', 'Varones', 'Evolution', 'Extreme'];

// minutos por opción de duración
export const DURACIONES = {
  '1 Hora': 60,
  '1 Hora y 30 minutos': 90,
  '2 Horas': 120,
};

const pad = (n) => String(n).padStart(2, '0');

export function ymd(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function offsetDate(n) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
}

export function timeToMin(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function minToTime(m) {
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

export function dayName(fechaStr) {
  if (!fechaStr) return '';
  const [y, mo, d] = fechaStr.split('-').map(Number);
  return DIAS[new Date(y, mo - 1, d).getDay()];
}

export function prettyDate(fechaStr) {
  if (!fechaStr) return '';
  const [y, mo, d] = fechaStr.split('-').map(Number);
  const dt = new Date(y, mo - 1, d);
  return `${DIAS[dt.getDay()]} ${pad(d)}/${pad(mo)}/${y}`;
}

// Bloques permitidos para un día dado, a partir de la lista HorariosPermitidos.
export function bloquesDelDia(horarios, fechaStr) {
  const dia = dayName(fechaStr);
  return horarios.filter((h) => h.diaSemana === dia);
}

// Opciones de hora de inicio (cada 30 min) según el día seleccionado.
export function opcionesHoraInicio(horarios, fechaStr) {
  if (!fechaStr) return [];
  const bloques = bloquesDelDia(horarios, fechaStr);
  const set = new Set();
  bloques.forEach((b) => {
    for (let m = timeToMin(b.horaInicio); m <= timeToMin(b.horaFin) - 30; m += 30) {
      set.add(m);
    }
  });
  return Array.from(set).sort((a, b) => a - b).map(minToTime);
}

// Texto informativo de horarios del día.
export function infoHorarios(horarios, fechaStr, aplicaExtreme = true) {
  if (!fechaStr) return '';
  const dia = dayName(fechaStr);
  const bloques = bloquesDelDia(horarios, fechaStr);
  if (bloques.length === 0) return `${dia}: sin horarios disponibles.`;
  const rangos = bloques
    .map((b) => `${b.horaInicio}–${b.horaFin}${b.soloExtreme ? ' (solo Extreme)' : ''}`)
    .join(' · ');
  let txt = `${dia}: ${rangos}.`;
  const hayExtreme = aplicaExtreme && bloques.some((b) => b.soloExtreme);
  if (hayExtreme) txt += ' Los bloques marcados son exclusivos del grupo Extreme.';
  return txt;
}

// ---------------------------------------------------------------------
// VALIDACIÓN: las 6 reglas de negocio.
// Devuelve { status: 'Aceptado' | 'Rechazado', motivo, horaFin }
// ---------------------------------------------------------------------
export function validarReserva(form, data, maxDias = 14, aplicaExtreme = true) {
  const { horarios, fechasBloqueadas, reservasAceptadas } = data;
  const startMin = timeToMin(form.horaInicio);
  const endMin = startMin + DURACIONES[form.duracion];
  const horaFin = minToTime(endMin); // Regla 6: HoraFin = HoraInicio + Duración

  // Regla 1: rango de fecha (hoy .. +maxDias)
  const [y, mo, d] = form.fecha.split('-').map(Number);
  const fd = new Date(y, mo - 1, d);
  if (fd < offsetDate(0) || fd > offsetDate(maxDias)) {
    return { status: 'Rechazado', motivo: `La fecha debe estar dentro de las próximas ${maxDias} días.`, horaFin };
  }

  // Regla 5: fecha bloqueada
  if (fechasBloqueadas.some((b) => b.fecha === form.fecha)) {
    return { status: 'Rechazado', motivo: 'Fecha bloqueada por la organización', horaFin };
  }

  // Regla 2: dentro de un bloque permitido del día
  const bloques = bloquesDelDia(horarios, form.fecha);
  const cabe = bloques.some((b) => startMin >= timeToMin(b.horaInicio) && endMin <= timeToMin(b.horaFin));
  if (!cabe) {
    return { status: 'Rechazado', motivo: 'Horario fuera de atención', horaFin };
  }

  // Regla 3: bloques SoloExtreme (sábado 15:00–19:00) solo para Extreme
  if (aplicaExtreme) {
    const chocaExtreme = bloques.some(
      (b) => b.soloExtreme && startMin < timeToMin(b.horaFin) && endMin > timeToMin(b.horaInicio)
    );
    if (chocaExtreme && form.tipoCelula !== 'Extreme') {
      return { status: 'Rechazado', motivo: 'Ese horario de sábado es exclusivo para el grupo Extreme', horaFin };
    }
  }

  // Regla 4: choque de horario en misma sala + misma fecha (reservas Aceptadas)
  const choque = reservasAceptadas.some(
    (r) =>
      r.sala === form.sala &&
      r.fecha === form.fecha &&
      timeToMin(r.horaInicio) < endMin &&
      timeToMin(r.horaFin) > startMin
  );
  if (choque) {
    return { status: 'Rechazado', motivo: 'La sala ya está reservada en ese horario', horaFin };
  }

  // Pasa todo
  return { status: 'Aceptado', motivo: '', horaFin };
}
