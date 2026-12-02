# Intercambio de Navidad

Web app para sortear el intercambio de Navidad entre 3 y 30 personas. No tiene backend ni cuentas: el sorteo corre en el navegador de quien organiza y cada persona recibe un enlace privado con su propio resultado.

## Cómo funciona

1. El organizador crea el evento (nombre, presupuesto y fecha opcionales) y captura los nombres.
2. Opcional: agrega exclusiones, por ejemplo parejas que no se tocan.
3. Al sortear, la app arma un círculo aleatorio (cada persona le regala a la siguiente) con un generador criptográfico. Nadie se saca a sí mismo y no hay pares recíprocos.
4. Los pares se convierten en un enlace por persona y se descartan. El resultado viaja en la parte del enlace después del `#`, que el navegador no envía a ningún servidor.
5. Cada persona abre su enlace, toca para revelar y ve a quién le regala.

### Privacidad

- No se guarda nada en servidores.
- Los enlaces generados se guardan en el `localStorage` del navegador del organizador para poder recuperarlos. Contienen el resultado codificado (no cifrado), así que un organizador técnico podría decodificarlos. Está pensado para grupos de confianza.
- Si alguien se baja, "Volver a sortear" genera enlaces nuevos; los viejos siguen mostrando el resultado anterior, así que hay que avisar al grupo.
- Si alguien se une después, "Agregar sin volver a sortear" lo mete en el círculo entre dos personas: solo cambian dos enlaces (el suyo y el de quien ahora le regala) y el resto queda igual. El enlace viejo de esa persona sigue mostrando el resultado anterior, así que hay que reenviarle el nuevo. Además, quien organiza se entera de que esa persona le regala a la nueva.

## Desarrollo

```bash
npm install
npm run dev     # servidor local
npm test        # pruebas del sorteo y de los enlaces
npm run build   # genera dist/
```

## Despliegue en GitHub Pages

1. En el repositorio: Settings → Pages → Source: **GitHub Actions**.
2. Cada push a `main` corre las pruebas, construye y publica en `https://<usuario>.github.io/intercambio-navidad/`.

Si cambias el nombre del repositorio, actualiza `base` en `vite.config.js`.
