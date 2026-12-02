// Colores de papel de china. Cada persona conserva el suyo en toda la app.
export const PALETTE = ['#D92B63', '#FFC93C', '#19A583', '#FF7A3D', '#5B8CFF', '#B573F5'];

export const colorAt = (index) => PALETTE[((index % PALETTE.length) + PALETTE.length) % PALETTE.length];

export const initialOf = (name) => (name.trim()[0] || '?').toUpperCase();
