import { useState, useMemo } from 'react';
import {
  SALAS, TIPOS_CELULA, DURACIONES,
  ymd, offsetDate, opcionesHoraInicio, infoHorarios, timeToMin, minToTime,
} from '../validation';

const EMPTY = {
  nombre: '', tipoCelula: '', sala: '', fecha: '',
  horaInicio: '', duracion: '', celular: '', correo: '',
};

export default function ReservationForm({ data, maxDias, aplicaExtreme, submitting, onSubmit }) {
  const [form, setForm] = useState(EMPTY);
  const [fieldError, setFieldError] = useState('');

  const minDate = ymd(offsetDate(0));
  const maxDate = ymd(offsetDate(maxDias));
  const noDate = !form.fecha;

  const startOptions = useMemo(
    () => opcionesHoraInicio(data.horarios, form.fecha),
    [data.horarios, form.fecha]
  );
  const scheduleInfo = useMemo(
    () => infoHorarios(data.horarios, form.fecha, aplicaExtreme),
    [data.horarios, form.fecha, aplicaExtreme]
  );

  const horaFinPreview =
    form.horaInicio && form.duracion
      ? minToTime(timeToMin(form.horaInicio) + DURACIONES[form.duracion])
      : '';

  const setField = (k, v) => {
    setForm((f) => {
      const next = { ...f, [k]: v };
      if (k === 'fecha') next.horaInicio = ''; // recargar dropdown dinámico
      return next;
    });
    setFieldError('');
  };

  const handleSubmit = () => {
    const f = form;
    if (!f.nombre || !f.tipoCelula || !f.sala || !f.fecha || !f.horaInicio || !f.duracion || !f.celular || !f.correo) {
      setFieldError('Por favor completá todos los campos obligatorios.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.correo)) {
      setFieldError('Ingresá un correo electrónico válido.');
      return;
    }
    onSubmit(f, () => setForm(EMPTY)); // App limpia el form si todo sale bien
  };

  return (
    <div className="form-wrapper">
      <div className="form-topbar" />
      <div className="form-card">
        <h2 className="form-title">Solicitud de reserva</h2>
        <p className="form-desc">
          Completá los datos. La sala se confirma al instante si el horario está disponible.
        </p>
        <div className="divider" />

        {/* Nombre */}
        <Field label="Nombre del solicitante">
          <input
            type="text" className="input" value={form.nombre}
            onChange={(e) => setField('nombre', e.target.value)}
            placeholder="Nombre y apellido"
          />
        </Field>

        {/* Tipo de célula */}
        <Field label="Tipo de célula">
          <Select value={form.tipoCelula} onChange={(v) => setField('tipoCelula', v)} placeholder="Seleccioná una opción">
            {TIPOS_CELULA.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
        </Field>

        {/* Sala */}
        <Field label="Sala">
          <Select value={form.sala} onChange={(v) => setField('sala', v)} placeholder="Seleccioná una sala">
            {SALAS.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </Field>

        {/* Fecha */}
        <Field label="Fecha de reserva">
          <input
            type="date" className="input" value={form.fecha} min={minDate} max={maxDate}
            onChange={(e) => setField('fecha', e.target.value)}
          />
          <p className="field-hint">Podés reservar hasta {maxDias} días desde hoy.</p>
        </Field>

        {/* Info horarios del día */}
        {form.fecha && (
          <div className="info-box">
            <span className="info-icon">🕒</span>
            <div className="info-text">{scheduleInfo}</div>
          </div>
        )}

        {/* Hora de inicio (dinámico) */}
        <Field label="Hora de inicio">
          <Select
            value={form.horaInicio} onChange={(v) => setField('horaInicio', v)}
            disabled={noDate}
            placeholder={noDate ? 'Primero elegí una fecha' : 'Seleccioná una hora'}
          >
            {startOptions.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
        </Field>

        {/* Duración */}
        <Field label="Duración">
          <div className="dur-group">
            {Object.keys(DURACIONES).map((label) => (
              <button
                key={label} type="button"
                className={`dur-btn${form.duracion === label ? ' dur-btn--active' : ''}`}
                onClick={() => setField('duracion', label)}
              >
                {label}
              </button>
            ))}
          </div>
        </Field>

        {/* HoraFin preview */}
        {horaFinPreview && (
          <div className="fin-box">
            Tu reserva terminaría a las <strong>{horaFinPreview}</strong>.
          </div>
        )}

        {/* Celular */}
        <Field label="Celular">
          <input
            type="tel" className="input" value={form.celular}
            onChange={(e) => setField('celular', e.target.value)}
            placeholder="Ej. 70012345"
          />
        </Field>

        {/* Correo */}
        <Field label="Correo electrónico" noMargin>
          <input
            type="email" className="input" value={form.correo}
            onChange={(e) => setField('correo', e.target.value)}
            placeholder="nombre@familiaaln.org"
          />
        </Field>

        {fieldError && <div className="field-error">⚠️ {fieldError}</div>}

        <button className="btn-primary btn-submit" onClick={handleSubmit} disabled={submitting}>
          {submitting && <span className="spinner" />}
          <span>{submitting ? 'Verificando disponibilidad…' : 'Enviar solicitud'}</span>
        </button>
      </div>
      <p className="form-footer">
        Familia Alcanzando las Naciones · Sistema de Reservas de Salas
      </p>
    </div>
  );
}

function Field({ label, children, noMargin }) {
  return (
    <div className="field" style={noMargin ? { marginBottom: 6 } : undefined}>
      <label className="field-label">{label} <span className="req">*</span></label>
      {children}
    </div>
  );
}

function Select({ value, onChange, placeholder, disabled, children }) {
  return (
    <div className="select-wrap">
      <select
        className="input select" value={value} disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        style={disabled ? { background: '#f1f3f4' } : undefined}
      >
        <option value="">{placeholder}</option>
        {children}
      </select>
      <span className="select-arrow">▼</span>
    </div>
  );
}
