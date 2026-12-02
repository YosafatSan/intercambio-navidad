import { PALETTE } from './theme.js';

// Guirnalda de papel picado: bandera con borde de picos y recortes (fill-rule evenodd).
const FLAG =
  'M3 4H57V56L51 64L44 56L37 64L30 56L23 64L16 56L9 64L3 56Z' + // contorno
  'M30 14L39 26L30 38L21 26Z' + // rombo central
  'M9 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0Z' + // círculos laterales
  'M45 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0Z' +
  'M27 46a3 3 0 1 0 6 0a3 3 0 1 0-6 0Z';

export default function Banner() {
  return (
    <div className="banner" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <svg key={i} viewBox="0 0 60 68" preserveAspectRatio="xMidYMin meet">
          <path d={FLAG} fill={PALETTE[i % PALETTE.length]} fillRule="evenodd" />
        </svg>
      ))}
    </div>
  );
}
