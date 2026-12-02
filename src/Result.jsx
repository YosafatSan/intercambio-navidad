import { useState } from 'react';
import Banner from './Banner.jsx';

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
      <>
        <Banner />
        <main className="page">
          <h1>Este enlace no funciona</h1>
          <section className="panel">
            <p>Está incompleto o dañado. Pide a quien organiza que te lo mande otra vez.</p>
            <a className="btn btn-primary" href={home}>
              Crear mi propio sorteo
            </a>
          </section>
        </main>
      </>
    );
  }

  const date = formatDate(data.d);

  return (
    <>
      <Banner />
      <main className="page">
        <h1>
          Hola, {data.n}
        </h1>
        <p className="lead">{data.e ? `Tu intercambio: ${data.e}.` : 'Ya hicieron el sorteo de tu intercambio.'}</p>

        {!shown ? (
          <section className="panel">
            <p>Asegúrate de que nadie vea tu pantalla antes de continuar.</p>
            <button className="btn btn-primary btn-big" onClick={() => setShown(true)}>
              Ver a quién le regalo
            </button>
          </section>
        ) : (
          <section className="reveal" aria-live="polite">
            <p className="reveal-lead">Te toca regalarle a</p>
            <p className="reveal-name">{data.r}</p>
            {(data.b || date) && (
              <dl className="facts">
                {data.b && (
                  <div>
                    <dt>Presupuesto</dt>
                    <dd>{data.b}</dd>
                  </div>
                )}
                {date && (
                  <div>
                    <dt>Fecha</dt>
                    <dd>{date}</dd>
                  </div>
                )}
              </dl>
            )}
            <button className="btn btn-light" onClick={() => setShown(false)}>
              Ocultar resultado
            </button>
          </section>
        )}

        <p className="foot">
          <a href={home}>Organizar mi propio intercambio</a>
        </p>
      </main>
    </>
  );
}
