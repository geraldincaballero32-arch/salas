export default function SuccessMessage({ record, onReset }) {
  return (
    <div className="result-card">
      <div className="result-banner result-banner--ok">
        <div className="result-icon">✓</div>
        <div className="result-title">¡Reserva confirmada!</div>
      </div>
      <div className="result-body">
        <p className="result-message">
          Tu reserva fue aceptada y registrada en el sistema. Recibirás la confirmación en tu correo.
        </p>
        <div className="result-detail">
          <Row label="Solicitante" value={record.nombre} />
          <Row label="Célula" value={record.tipoCelula} />
          <Row label="Sala" value={record.sala} />
          <Row label="Fecha" value={record.fechaLinda} />
          <Row label="Horario" value={`${record.horaInicio} – ${record.horaFin}`} last />
        </div>
        <button className="btn-primary" onClick={onReset}>Hacer otra reserva</button>
      </div>
    </div>
  );
}

function Row({ label, value, last }) {
  return (
    <div className="detail-row" style={last ? { borderBottom: 'none' } : undefined}>
      <span className="detail-label">{label}</span>
      <strong className="detail-value">{value}</strong>
    </div>
  );
}
