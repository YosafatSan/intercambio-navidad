import { useEffect, useState } from 'react';
import Banner from './Banner.jsx';
import { drawRing, isDuplicate, normalizeName } from './draw.js';
import { addLateParticipant } from './late.js';
import { buildLink } from './link.js';
import { colorAt, initialOf } from './theme.js';
import { verifyLinks } from './verify.js';

const KEY = 'intercambio-navidad:v1';
const MAX_NAMES = 30;
const STEPS = ['Evento', 'Personas', 'Enlaces'];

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

function NameTag({ name, names }) {
  return (
    <span className="tag">
      <span className="dot" style={{ '--c': colorAt(names.indexOf(name)) }} />
      {name}
    </span>
  );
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
  const [exError, setExError] = useState('');
  const [copied, setCopied] = useState('');
  const [report, setReport] = useState(null);
  const [fresh, setFresh] = useState(saved.fresh || []); // enlaces nuevos o cambiados por una incorporación tardía
  const [lateName, setLateName] = useState('');
  const [lateAvoid, setLateAvoid] = useState('');
  const [lateError, setLateError] = useState('');
  const [lateNotice, setLateNotice] = useState(null);

  // Cualquier cambio deja obsoleta la última verificación.
  useEffect(() => {
    setReport(null);
  }, [names, exclusions, links]);

  useEffect(() => {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({ eventName, budget, date, names, exclusions, links, fresh }),
      );
    } catch {
      /* almacenamiento no disponible: no pasa nada */
    }
  }, [eventName, budget, date, names, exclusions, links, fresh]);

  const baseUrl = `${window.location.origin}${window.location.pathname}`;

  function addName(e) {
    e.preventDefault();
    const name = normalizeName(draft);
    if (!name) return setError('Escribe un nombre para agregarlo.');
    if (isDuplicate(names, name)) {
      return setError(`Ya hay un "${name}". Agrega una inicial o el apellido para distinguirlos.`);
    }
    if (names.length >= MAX_NAMES) return setError(`El máximo es ${MAX_NAMES} personas.`);
    setNames([...names, name]);
    setDraft('');
    setError('');
  }

  function removeName(name) {
    setNames(names.filter((n) => n !== name));
    setExclusions(exclusions.filter(([a, b]) => a !== name && b !== name));
    if (exA === name) setExA('');
    if (exB === name) setExB('');
  }

  function addExclusion() {
    if (!exA || !exB) return setExError('Elige a las dos personas.');
    const exists = exclusions.some(
      ([a, b]) => (a === exA && b === exB) || (a === exB && b === exA),
    );
    if (exists) return setExError(`${exA} y ${exB} ya están separados.`);
    setExclusions([...exclusions, [exA, exB]]);
    setExA('');
    setExB('');
    setExError('');
  }

  function draw() {
    const pairs = drawRing(names, exclusions);
    if (!pairs) {
      setError(
        names.length < 3
          ? 'Se necesitan al menos 3 personas.'
          : 'Con esas separaciones no se puede sortear. Quita alguna e inténtalo de nuevo.',
      );
      return;
    }
    // Los pares solo existen aquí: se convierten en enlaces y se descartan.
    // La lista sale en el orden en que se capturaron los nombres; el orden del
    // sorteo (cada quien regala al siguiente) revelaría los pares.
    const receiverOf = new Map(pairs.map((p) => [p.giver, p.receiver]));
    setLinks(
      names.map((name) => ({
        name,
        url: buildLink(baseUrl, {
          n: name,
          r: receiverOf.get(name),
          e: eventName.trim(),
          b: budget.trim(),
          d: date,
        }),
      })),
    );
    setError('');
    setFresh([]);
    setLateNotice(null);
    setStep(3);
  }

  // Suma a alguien al sorteo ya hecho: solo cambian dos enlaces (ver late.js).
  function addLate(e) {
    e.preventDefault();
    const name = normalizeName(lateName);
    if (!name) return setLateError('Escribe el nombre de la persona.');
    if (isDuplicate(names, name)) {
      return setLateError(`Ya hay un "${name}". Agrega una inicial o el apellido para distinguirlos.`);
    }
    if (names.length >= MAX_NAMES) return setLateError(`El máximo es ${MAX_NAMES} personas.`);
    const res = addLateParticipant({
      links,
      names,
      exclusions,
      newName: name,
      avoid: lateAvoid,
      baseUrl,
    });
    if (res.error) return setLateError(res.error);
    setNames(res.names);
    setExclusions(res.exclusions);
    setLinks(res.links);
    setFresh([...new Set([...fresh, res.notify, name])]);
    setLateNotice({ name, notify: res.notify });
    setLateName('');
    setLateAvoid('');
    setLateError('');
  }

  function redraw() {
    if (
      window.confirm(
        'Se crearán enlaces nuevos. Los anteriores seguirán mostrando el resultado viejo, así que avisa al grupo. ¿Sortear otra vez?',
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
      setFresh([]);
      setLateNotice(null);
      setStep(1);
      setError('');
      setExError('');
    }
  }

  async function copy(key, text) {
    if (await copyText(text)) {
      setCopied(key);
      setTimeout(() => setCopied(''), 1600);
    }
  }

  // El mensaje no incluye el resultado: quien organiza vería a quién le toca a cada persona
  // al revisar el borrador. El nombre solo se revela al abrir el enlace.
  function messageFor(link) {
    const title = eventName.trim() || 'el intercambio de Navidad';
    const when = date
      ? new Date(`${date}T00:00:00`).toLocaleDateString('es-MX', { dateStyle: 'long' })
      : '';
    const details = [budget.trim() && `Presupuesto: ${budget.trim()}`, when && `Fecha: ${when}`]
      .filter(Boolean)
      .join('\n');
    return [
      `🎁 ¡Hola ${link.name}! Ya se hizo el sorteo de ${title}.`,
      'Abre tu enlace para ver a quién le regalas:',
      link.url,
      details,
      'Es solo para ti, no lo compartas 🤫',
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  // Todos los mensajes en un solo texto, para guardarlos en un chat contigo.
  function allMessages() {
    return links.map((l) => `*${l.name}*\n${messageFor(l)}`).join('\n\n———\n\n');
  }

  function whatsappUrl(link) {
    return `https://wa.me/?text=${encodeURIComponent(messageFor(link))}`;
  }

  return (
    <>
      <Banner />
      <main className="page">
        <h1>Intercambio de Navidad</h1>
        <ol className="steps" aria-label="Progreso">
          {STEPS.map((label, i) => (
            <li
              key={label}
              className={step > i + 1 ? 'done' : step === i + 1 ? 'on' : ''}
              aria-current={step === i + 1 ? 'step' : undefined}
            >
              {label}
            </li>
          ))}
        </ol>

        {step === 1 && (
          <section className="panel">
            <h2>¿De qué es el intercambio?</h2>
            <label>
              Nombre
              <input
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="Navidad con la familia"
              />
            </label>
            <label>
              Presupuesto por regalo <span className="opt">(opcional)</span>
              <input
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="$300 MXN"
              />
            </label>
            <label>
              Día del intercambio <span className="opt">(opcional)</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <button className="btn btn-primary" onClick={() => setStep(2)}>
              Continuar
            </button>
          </section>
        )}

        {step === 2 && (
          <section className="panel">
            <h2>¿Quiénes participan?</h2>
            <form className="row" onSubmit={addName}>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Escribe un nombre"
                aria-label="Nombre de la persona"
                autoComplete="off"
              />
              <button className="btn btn-primary" type="submit">
                Agregar
              </button>
            </form>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}

            {names.length > 0 ? (
              <ul className="chips" aria-label="Participantes">
                {names.map((n, i) => (
                  <li className="chip" key={n}>
                    <span className="dot" style={{ '--c': colorAt(i) }} />
                    {n}
                    <button onClick={() => removeName(n)} aria-label={`Quitar a ${n}`}>
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Aún no hay nadie. Agrega al menos 3 personas.</p>
            )}

            <div className="sep">
              <h3>¿Alguien no puede regalarle a otra persona?</h3>
              {names.length < 2 ? (
                <p className="muted">
                  Cuando agregues a 2 personas podrás separarlas, por ejemplo a una pareja.
                </p>
              ) : (
                <>
                  <p className="muted">
                    Elige a dos personas que no deben tocarse. Aplica en los dos sentidos: ninguna
                    le regalará a la otra.
                  </p>
                  <div className="pair">
                    <select
                      value={exA}
                      onChange={(e) => {
                        setExA(e.target.value);
                        if (e.target.value === exB) setExB('');
                      }}
                      aria-label="Primera persona"
                    >
                      <option value="">Persona</option>
                      {names.map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                    <span className="and">y</span>
                    <select
                      value={exB}
                      onChange={(e) => setExB(e.target.value)}
                      aria-label="Segunda persona"
                    >
                      <option value="">Persona</option>
                      {names
                        .filter((n) => n !== exA)
                        .map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                    </select>
                  </div>
                  <button className="btn btn-quiet" onClick={addExclusion}>
                    Separar a estas dos personas
                  </button>
                  {exError && (
                    <p className="error" role="alert">
                      {exError}
                    </p>
                  )}
                  {exclusions.length > 0 && (
                    <ul className="rules" aria-label="Personas separadas">
                      {exclusions.map(([a, b]) => (
                        <li key={`${a}|${b}`}>
                          <span className="who">
                            <NameTag name={a} names={names} />
                            <span>y</span>
                            <NameTag name={b} names={names} />
                            <span>no se regalan entre sí</span>
                          </span>
                          <button
                            className="x"
                            onClick={() =>
                              setExclusions(exclusions.filter(([x, y]) => !(x === a && y === b)))
                            }
                            aria-label={`Quitar la separación de ${a} y ${b}`}
                          >
                            ✕
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>

            <div className="actions two">
              <button className="btn btn-quiet" onClick={() => setStep(1)}>
                Atrás
              </button>
              <button className="btn btn-primary" onClick={draw} disabled={names.length < 3}>
                Sortear
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="panel">
            <h2>Manda a cada quien su enlace</h2>
            <p className="muted">
              Cada enlace muestra solo el resultado de esa persona. Tú no ves los pares; evita
              abrir los enlaces de los demás.
            </p>
            <ul className="people">
              {links.map((l) => {
                const i = names.indexOf(l.name);
                return (
                  <li key={l.name}>
                    <span className="avatar" style={{ '--c': colorAt(i) }} aria-hidden="true">
                      {initialOf(l.name)}
                    </span>
                    <span className="pname">
                      {l.name}
                      {fresh.includes(l.name) && <span className="badge">Enlace nuevo: envíaselo</span>}
                    </span>
                    <span className="actions two">
                      <a className="btn btn-wa" href={whatsappUrl(l)} target="_blank" rel="noreferrer">
                        WhatsApp
                      </a>
                      <button
                        className="btn btn-quiet"
                        onClick={() => copy(`${l.name}:msg`, messageFor(l))}
                      >
                        {copied === `${l.name}:msg` ? '¡Mensaje copiado!' : 'Copiar mensaje'}
                      </button>
                      <button
                        className="btn btn-text wide"
                        onClick={() => copy(`${l.name}:url`, l.url)}
                      >
                        {copied === `${l.name}:url` ? '¡Enlace copiado!' : 'Copiar solo el enlace'}
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>

            <form className="late" onSubmit={addLate}>
              <h3>¿Se une alguien más?</h3>
              <p className="muted">
                Agrégalo sin volver a sortear. Solo cambia el enlace de otra persona, que tendrás que
                reenviarle.
              </p>
              <input
                value={lateName}
                onChange={(e) => setLateName(e.target.value)}
                placeholder="Nombre de la persona nueva"
                aria-label="Nombre de la persona nueva"
                autoComplete="off"
              />
              <label>
                No puede regalarle a o recibir de <span className="opt">(opcional)</span>
                <select value={lateAvoid} onChange={(e) => setLateAvoid(e.target.value)}>
                  <option value="">Nadie</option>
                  {names.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <button className="btn btn-quiet" type="submit">
                Agregar sin volver a sortear
              </button>
              {lateError && (
                <p className="error" role="alert">
                  {lateError}
                </p>
              )}
              {lateNotice && (
                <div className="notice" role="status">
                  <p>
                    <strong>{lateNotice.name}</strong> ya está en el sorteo. Reenvía el enlace nuevo
                    de <strong>{lateNotice.notify}</strong>: el anterior muestra un resultado viejo.
                  </p>
                  <p className="muted">
                    Ahora sabes que {lateNotice.notify} le regala a {lateNotice.name}. Si prefieres
                    no saberlo, usa "Volver a sortear".
                  </p>
                </div>
              )}
            </form>

            <div className="backup">
              <button
                className="btn btn-quiet"
                onClick={() => copy('all', allMessages())}
              >
                {copied === 'all' ? '¡Mensajes copiados!' : 'Copiar todos los mensajes'}
              </button>
              <p className="muted">
                Pégalos en un chat contigo para guardarlos. Si borras los datos del navegador, los
                enlaces se pierden. Guárdalos sin abrirlos.
              </p>
            </div>

            <div className="verify">
              <button
                className="btn btn-primary"
                onClick={() => setReport(verifyLinks(links, names, exclusions))}
              >
                Verificar sorteo
              </button>
              {report && (
                <div className={`report ${report.ok ? 'pass' : 'fail'}`} role="status">
                  <p className="report-title">
                    {report.ok ? 'Todo en orden' : 'Hay un problema con el sorteo'}
                  </p>
                  <ul>
                    {report.checks.map((c) => (
                      <li key={c.label} className={c.ok ? 'ok' : 'bad'}>
                        <span aria-hidden="true">{c.ok ? '✓' : '✕'}</span>
                        <span>
                          <span className="sr">{c.ok ? 'Correcto: ' : 'Error: '}</span>
                          {c.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {!report.ok && <p>Vuelve a sortear para corregirlo.</p>}
                </div>
              )}
            </div>
            <div className="actions two">
              <button className="btn btn-quiet" onClick={() => setStep(2)}>
                Editar personas
              </button>
              <button className="btn btn-quiet" onClick={redraw}>
                Volver a sortear
              </button>
            </div>
            <button className="btn btn-text" onClick={reset}>
              Empezar un intercambio nuevo
            </button>
          </section>
        )}
      </main>
    </>
  );
}
