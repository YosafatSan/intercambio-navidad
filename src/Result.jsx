import { useState } from 'react';

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-MX', { dateStyle: 'long' });
}

export default function Result({ data }) {
  const [shown, setShown] = useState(false);
  const home = `${window.location.origin}${window.location.pathname}`;

  if (!data) {
    return (
      <main className="page">
        <section className="card">
          <h2>Enlace no válido</h2>
          <p>Este enlace está incompleto o dañado. Pide a quien organiza que te lo mande otra vez.</p>
          <a className="btn" href={home}>
            Crear mi propio sorteo
          </a>
        </section>
      </main>
    );
  }

  const date = formatDate(data.d);

  return (
    <main className="page">
      <header>
        <h1>🎁 {data.e || 'Intercambio de Navidad'}</h1>
      </header>
      <section className="card center">
        <p>Hola, <strong>{data.n}</strong></p>
        {!shown ? (
          <>
            <p className="hint">Asegúrate de que nadie vea tu pantalla.</p>
            <button className="primary big" onClick={() => setShown(true)}>
              Toca para ver tu resultado
            </button>
          </>
        ) : (
          <>
            <p>Te toca regalarle a</p>
            <p className="reveal">{data.r}</p>
            {data.b && <p>Presupuesto: <strong>{data.b}</strong></p>}
            {date && <p>Fecha: <strong>{date}</strong></p>}
            <button onClick={() => setShown(false)}>Ocultar</button>
          </>
        )}
      </section>
      <p className="foot">
        <a href={home}>Crear mi propio sorteo</a>
      </p>
    </main>
  );
}
