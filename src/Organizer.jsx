import { useEffect, useState } from 'react';
import { drawRing, isDuplicate, normalizeName } from './draw.js';
import { buildLink } from './link.js';

const KEY = 'intercambio-navidad:v1';
const MAX_NAMES = 30;

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export default function Organizer() {
  const saved = load();
  const [step, setStep] = useState(saved.links?.length ? 3 : 1);
  const [eventName, setEventName] = useState(saved.eventName || '');
  const [budget, setBudget] = useState(saved.budget || '');
  const [date, setDate] = useState(saved.date || '');
  const [names, setNames] = useState(saved.names || []);
  const [exclusions, setExclusions] = useState(saved.exclusions || []);
  const [links, setLinks] = useState(saved.links || []);
  const [draft, setDraft] = useState('');
  const [exA, setExA] = useState('');
  const [exB, setExB] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({ eventName, budget, date, names, exclusions, links }),
      );
    } catch {
      /* almacenamiento no disponible: no pasa nada */
    }
  }, [eventName, budget, date, names, exclusions, links]);

  const baseUrl = `${window.location.origin}${window.location.pathname}`;

  function addName(e) {
    e.preventDefault();
    const name = normalizeName(draft);
    if (!name) return setError('Escribe un nombre.');
    if (isDuplicate(names, name)) {
      return setError(`"${name}" ya está en la lista. Agrega una inicial o apellido.`);
    }
    if (names.length >= MAX_NAMES) return setError(`Máximo ${MAX_NAMES} personas.`);
    setNames([...names, name]);
    setDraft('');
    setError('');
  }

  function removeName(name) {
    setNames(names.filter((n) => n !== name));
    setExclusions(exclusions.filter(([a, b]) => a !== name && b !== name));
  }

  function addExclusion() {
    if (!exA || !exB || exA === exB) return setError('Elige dos personas distintas.');
    const exists = exclusions.some(
      ([a, b]) => (a === exA && b === exB) || (a === exB && b === exA),
    );
    if (!exists) setExclusions([...exclusions, [exA, exB]]);
    setExA('');
    setExB('');
    setError('');
  }

  function draw() {
    const pairs = drawRing(names, exclusions);
    if (!pairs) {
      setError(
        names.length < 3
          ? 'Se necesitan al menos 3 personas.'
          : 'Con estas exclusiones no hay sorteo posible. Quita alguna e intenta de nuevo.',
      );
      return;
    }
    // Los pares solo existen aquí: se convierten en enlaces y se descartan.
    setLinks(
      pairs.map((p) => ({
        name: p.giver,
        url: buildLink(baseUrl, {
          n: p.giver,
          r: p.receiver,
          e: eventName.trim(),
          b: budget.trim(),
          d: date,
        }),
      })),
    );
    setError('');
    setStep(3);
  }

  function redraw() {
    if (
      window.confirm(
        'Se generarán enlaces nuevos. Los anteriores seguirán mostrando el resultado viejo, así que avisa al grupo. ¿Continuar?',
      )
    ) {
      draw();
    }
  }

  function reset() {
    if (window.confirm('Se borrará todo, incluidos los enlaces guardados. ¿Empezar de nuevo?')) {
      setEventName('');
      setBudget('');
      setDate('');
      setNames([]);
      setExclusions([]);
      setLinks([]);
      setStep(1);
      setError('');
    }
  }

  async function copy(link) {
    if (await copyText(link.url)) {
      setCopied(link.name);
      setTimeout(() => setCopied(''), 1500);
    }
  }

  function whatsappUrl(link) {
    const title = eventName.trim() || 'el intercambio de Navidad';
    const text = `Hola ${link.name}, este es tu enlace privado de ${title}. Ábrelo solo tú: ${link.url}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  return (
    <main className="page">
      <header>
        <h1>🎁 Intercambio de Navidad</h1>
        <ol className="steps" aria-label="Pasos">
          {['Evento', 'Participantes', 'Enlaces'].map((label, i) => (
            <li key={label} className={step === i + 1 ? 'on' : step > i + 1 ? 'done' : ''}>
              {label}
            </li>
          ))}
        </ol>
      </header>

      {step === 1 && (
        <section className="card">
          <h2>Crea el evento</h2>
          <label>
            Nombre del evento
            <input
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              placeholder="Navidad familia 2026"
            />
          </label>
          <label>
            Presupuesto (opcional)
            <input
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="$300 MXN"
            />
          </label>
          <label>
            Fecha del intercambio (opcional)
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <button className="primary" onClick={() => setStep(2)}>
            Siguiente
          </button>
        </section>
      )}

      {step === 2 && (
        <section className="card">
          <h2>Participantes ({names.length})</h2>
          <form className="row" onSubmit={addName}>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Nombre"
              aria-label="Nombre del participante"
              autoFocus
            />
            <button className="primary" type="submit">
              Agregar
            </button>
          </form>
          {error && <p className="error" role="alert">{error}</p>}
          <ul className="list">
            {names.map((n) => (
              <li key={n}>
                <span>{n}</span>
                <button className="ghost" onClick={() => removeName(n)} aria-label={`Quitar a ${n}`}>
                  ✕
                </button>
              </li>
            ))}
          </ul>

          {names.length >= 2 && (
            <details>
              <summary>Exclusiones (opcional)</summary>
              <p className="hint">Dos personas que no pueden tocarse, por ejemplo una pareja.</p>
              <div className="row">
                <select value={exA} onChange={(e) => setExA(e.target.value)} aria-label="Persona A">
                  <option value="">Persona A</option>
                  {names.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <select value={exB} onChange={(e) => setExB(e.target.value)} aria-label="Persona B">
                  <option value="">Persona B</option>
                  {names.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <button onClick={addExclusion}>Agregar</button>
              </div>
              <ul className="list">
                {exclusions.map(([a, b]) => (
                  <li key={`${a}|${b}`}>
                    <span>
                      {a} ↔ {b}
                    </span>
                    <button
                      className="ghost"
                      onClick={() =>
                        setExclusions(exclusions.filter(([x, y]) => !(x === a && y === b)))
                      }
                      aria-label={`Quitar exclusión ${a} y ${b}`}
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <div className="row spread">
            <button onClick={() => setStep(1)}>Atrás</button>
            <button className="primary" onClick={draw} disabled={names.length < 3}>
              Sortear
            </button>
          </div>
          {names.length < 3 && <p className="hint">Agrega al menos 3 personas.</p>}
        </section>
      )}

      {step === 3 && (
        <section className="card">
          <h2>Enlaces privados</h2>
          <p className="hint">
            Manda a cada persona su enlace. Cada uno muestra solo su resultado; tú no ves los pares.
            Evita abrir los enlaces de otros.
          </p>
          <ul className="list">
            {links.map((l) => (
              <li key={l.name}>
                <span>{l.name}</span>
                <span className="actions">
                  <button onClick={() => copy(l)}>{copied === l.name ? '¡Copiado!' : 'Copiar'}</button>
                  <a className="btn wa" href={whatsappUrl(l)} target="_blank" rel="noreferrer">
                    WhatsApp
                  </a>
                </span>
              </li>
            ))}
          </ul>
          <div className="row spread">
            <button onClick={() => setStep(2)}>Editar lista</button>
            <button onClick={redraw}>Volver a sortear</button>
          </div>
          <button className="ghost danger" onClick={reset}>
            Empezar de nuevo
          </button>
        </section>
      )}
    </main>
  );
}
