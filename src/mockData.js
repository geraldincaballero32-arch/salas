// ---------------------------------------------------------------------
// Datos de prueba en memoria para AppMock.
// Reemplazan temporalmente las listas de SharePoint (HorariosPermitidos,
// FechasBloqueadas, Reservas) hasta conectar Microsoft Graph real.
// ---------------------------------------------------------------------

const horarios = [
  { diaSemana: 'Lunes', horaInicio: '08:00', horaFin: '20:00', soloExtreme: false },
  { diaSemana: 'Martes', horaInicio: '08:00', horaFin: '20:00', soloExtreme: false },
  { diaSemana: 'Miércoles', horaInicio: '08:00', horaFin: '20:00', soloExtreme: false },
  { diaSemana: 'Jueves', horaInicio: '08:00', horaFin: '20:00', soloExtreme: false },
  { diaSemana: 'Viernes', horaInicio: '08:00', horaFin: '20:00', soloExtreme: false },
  { diaSemana: 'Sábado', horaInicio: '09:00', horaFin: '15:00', soloExtreme: false },
  { diaSemana: 'Sábado', horaInicio: '15:00', horaFin: '19:00', soloExtreme: true },
];

function ymdTodayPlus(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

const fechasBloqueadas = [
  { motivo: 'Mantenimiento general', fecha: ymdTodayPlus(7) },
];

let reservas = [
  { sala: 'Sala Híbrida 1', fecha: ymdTodayPlus(2), horaInicio: '10:00', horaFin: '11:00' },
];

export function mockHorariosPermitidos() {
  return horarios;
}

export function mockFechasBloqueadas() {
  return fechasBloqueadas;
}

export function mockReservasAceptadas() {
  return reservas;
}

export function mockCrearReserva(record) {
  if (record.estado === 'Aceptado') {
    reservas = [
      ...reservas,
      { sala: record.sala, fecha: record.fecha, horaInicio: record.horaInicio, horaFin: record.horaFin },
    ];
  }
  return Promise.resolve();
}
