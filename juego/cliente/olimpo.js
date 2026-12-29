/* Tablero de Olimpo de los Dioses.

   Solo lee `publica` y `privada` y devuelve acciones: no calcula reglas ni
   guarda nada. De una sala se ve el nombre, lo que cuesta su llave de sala y si
   ya está abierta para todos; el tipo y lo que hay dentro no se anuncian nunca
   antes de entrar (R31).

   Lo que sí es tuyo se enseña entero: la bolsa (lo robable), el estante (lo
   seguro), las llaves que llevas y las pistas copiadas en el cuaderno (R83). */

import { avatarSVG, esc } from "../../app/ui.js";
import { generarMatriz } from "../olimpo/matriz.js";

/* R124: la recta final. Tiempo en minutos y segundos. */
function tiempoCron(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const min = Math.floor(total / 60);
  const seg = total % 60;
  return min ? `${min} min ${seg} s` : `${seg} s`;
}

/* El cronómetro de la cuenta atrás se actualiza solo mientras hay una en
   marcha; el repintado de la mesa cambia el resto. */
if (typeof setInterval === "function" && typeof document !== "undefined") {
  setInterval(() => {
    for (const el of document.querySelectorAll("[data-cronometro]")) {
      const desde = Number(el.dataset.cronometroDesde);
      if (!Number.isFinite(desde) || !desde) continue;
      el.textContent = tiempoCron(Date.now() - desde);
    }
  }, 500).unref?.();
}

/* --- Banco de pruebas de salas (solo cliente) --------------------------
   Permite ver y tocar cualquier tipo de sala sin depender del reparto
   aleatorio del día. No manda acciones al servidor ni toca la partida. */
let sandbox = null;
let pruebasAbierto = false;
/* Estado privado más reciente, para que los handlers cableados una sola vez
   (p. ej. el modal de la noche fijado en el body) lean datos actuales. */
let privadaViva = null;
/* La pestaña que has elegido a mano. Vive fuera del pintado porque la mesa se
   repinta entera con cada jugada de cualquiera: sin esto, el repintado decidía
   por ti la vista y te devolvía a la sala. */
let vistaElegida = null;
/* La hoja que tienes abierta (la bolsa, el ciclo…). Como la pestaña, vive
   fuera del pintado: la jugada de un bot no te la puede cerrar en las manos. */
let hojaElegida = null;
/* Cada sala del banco trae los cuerpos que se pueden mirar en ella y, en las
   que tienen dos modos, una lámina por cada uno: ataque y laberinto. */
const PRUEBAS_ESTANCIAS = [
  {
    sala: "sala-1",
    nombre: "La Estigia",
    tipos: [
      { tipo: "saqueo", etiqueta: "Búsqueda", img: "la-estigia" },
      { tipo: "balanza", etiqueta: "Balanza", img: "la-estigia" },
    ],
  },
  {
    sala: "sala-2",
    nombre: "El Eliseo",
    tipos: [{ tipo: "eco", etiqueta: "Eco", img: "eliseo-eco" }],
  },
  {
    sala: "sala-4",
    nombre: "El Averno",
    tipos: [{ tipo: "peso", etiqueta: "La Pesada de Zeus", img: "el-averno" }],
  },
  {
    sala: "sala-5",
    nombre: "El Érebo",
    tipos: [{ tipo: "peso", etiqueta: "La Pesada de Zeus", img: "el-erebo" }],
  },
  {
    sala: "sala-3",
    nombre: "El Tártaro",
    /* De momento el ala es solo de ataque: el laberinto queda aparcado (la
       tarjeta vuelve cuando la prueba esté montada de verdad). */
    tipos: [{ tipo: "pulso", etiqueta: "Ataque", img: "el-tartaro-ataque" }],
  },
  {
    sala: "sala-6",
    nombre: "El Laberinto",
    tipos: [
      { tipo: "saqueo", etiqueta: "Búsqueda", img: "el-laberinto" },
      { tipo: "balanza", etiqueta: "Balanza", img: "el-laberinto" },
    ],
  },
  {
    sala: "sala-7",
    nombre: "La Atlántida",
    tipos: [
      { tipo: "saqueo", etiqueta: "Búsqueda", img: "la-atlantida" },
      { tipo: "balanza", etiqueta: "Balanza", img: "la-atlantida" },
    ],
  },
  {
    sala: "sala-8",
    nombre: "El Flegetonte",
    tipos: [{ tipo: "eco", etiqueta: "Eco", img: "flegetonte-eco" }],
  },
  {
    sala: "sala-9",
    nombre: "El Lete",
    tipos: [{ tipo: "peso", etiqueta: "La Pesada de Zeus", img: "el-lete" }],
  },
  {
    sala: "sala-10",
    nombre: "El Parnaso",
    tipos: [
      { tipo: "saqueo", etiqueta: "Búsqueda", img: "el-parnaso" },
      { tipo: "balanza", etiqueta: "Balanza", img: "el-parnaso" },
    ],
  },
  {
    sala: "sala-12",
    nombre: "El Caos",
    tipos: [{ tipo: "peso", etiqueta: "La Pesada de Zeus", img: "el-caos" }],
  },
  {
    sala: "sala-11",
    nombre: "Delfos",
    /* Como El Tártaro: solo ataque por ahora. */
    tipos: [{ tipo: "pulso", etiqueta: "Ataque", img: "delfos-ataque" }],
  },
  {
    sala: "sala-dios-ayuda",
    nombre: "El Lete",
    tipos: [{ tipo: "dios-ayuda", etiqueta: "Ayuda del rezagado", img: "sala-dios-ayuda" }],
  },
  {
    sala: "sala-9",
    nombre: "El Lete",
    tipos: [{ tipo: "hilo", etiqueta: "Hilo de Ariadna", img: "el-lete" }],
  },
];
/* Franjas de muestra para el pulso del banco: las de verdad se sortean cada
   amanecer, pero aquí basta con tres paradas de anchura decreciente. */
const FRANJAS_PRUEBA = [
  { centro: 0.34, ancho: 0.14 },
  { centro: 0.62, ancho: 0.1 },
  { centro: 0.46, ancho: 0.07 },
];
/* Los diez discos de latón que traen las láminas de eco, medidos en % sobre
   los 887 px. Las dos láminas se pintaron con la misma planta, así que una sola
   lista sirve para las dos; si cambia el cuadro, solo cambia esta lista. */
const DISCOS_ECO = [
  { x: 14.2, y: 73.6 },
  { x: 18.6, y: 77.2 },
  { x: 24.3, y: 80.1 },
  { x: 33.0, y: 82.3 },
  { x: 42.0, y: 83.4 },
  { x: 57.0, y: 83.1 },
  { x: 67.0, y: 82.2 },
  { x: 74.6, y: 79.8 },
  { x: 81.2, y: 77.4 },
  { x: 86.6, y: 73.8 },
];
/* Las seis peanas que traen pintadas las láminas de peso: son los seis sitios
   donde caen las piezas, medidos sobre las cuatro láminas (12,8 / 28,2 / 43,6 /
   58,8 / 74,5 / 90,7 % del ancho). */
const PIEZAS_X = [12.8, 28.2, 43.6, 58.8, 74.5, 90.7];
/* Cuántos discos se encienden en el eco: el orden que hay que repetir. */
const ECOS = 5;
/* El peso justo: la cifra que pide cada sala y las piezas que hay en la bandeja.
   Cada pieza se coge una vez; hay que sumar exactamente la cifra, ni más ni menos.
   Cada ronda trae diez tiradas posibles y se saca una al empezar: la segunda
   nunca repite la bandeja de la primera. */
const PESO_PRUEBA = {
  "sala-4": {
    rondas: [
      {
        meta: 9,
        tiempo: 7000,
        tiradas: [
          [4, 4, 3, 3, 2, 1],
          [5, 4, 3, 3, 2, 2],
          [5, 4, 4, 3, 2, 1],
          [6, 4, 3, 3, 2, 1],
          [5, 5, 3, 2, 2, 1],
          [7, 4, 3, 2, 2, 1],
          [4, 4, 4, 3, 3, 2],
          [6, 5, 4, 2, 1, 1],
          [5, 3, 3, 2, 2, 1],
          [6, 6, 3, 2, 1, 1],
        ],
      },
      {
        meta: 13,
        tiempo: 5000,
        tiradas: [
          [5, 5, 4, 3, 3, 2],
          [6, 5, 4, 4, 3, 2],
          [7, 5, 4, 3, 3, 2],
          [6, 6, 5, 3, 2, 1],
          [7, 6, 4, 3, 2, 1],
          [8, 5, 4, 3, 2, 1],
          [6, 5, 5, 4, 3, 2],
          [7, 7, 4, 3, 2, 1],
          [8, 6, 4, 3, 2, 2],
          [9, 6, 4, 2, 2, 1],
        ],
      },
    ],
  },
  "sala-5": {
    rondas: [
      {
        meta: 11,
        tiempo: 7000,
        tiradas: [
          [5, 4, 3, 3, 2, 2],
          [6, 5, 4, 3, 2, 1],
          [7, 4, 3, 3, 2, 2],
          [6, 4, 4, 3, 2, 1],
          [5, 5, 4, 3, 2, 1],
          [8, 5, 3, 2, 2, 1],
          [7, 6, 3, 2, 2, 1],
          [6, 6, 4, 2, 1, 1],
          [5, 4, 4, 4, 2, 1],
          [7, 5, 4, 2, 1, 1],
        ],
      },
      {
        meta: 15,
        tiempo: 5000,
        tiradas: [
          [6, 5, 4, 4, 3, 2],
          [7, 6, 5, 3, 2, 1],
          [8, 6, 4, 3, 2, 1],
          [6, 6, 5, 4, 3, 1],
          [9, 5, 4, 3, 2, 1],
          [7, 7, 5, 4, 2, 1],
          [8, 7, 4, 3, 2, 1],
          [9, 6, 4, 3, 2, 1],
          [7, 6, 5, 4, 3, 2],
          [8, 6, 6, 3, 2, 1],
        ],
      },
    ],
  },
  "sala-9": {
    rondas: [
      {
        meta: 10,
        tiempo: 7000,
        tiradas: [
          [5, 4, 4, 3, 2, 1],
          [6, 4, 3, 3, 2, 1],
          [7, 4, 3, 2, 2, 1],
          [6, 5, 3, 2, 2, 1],
          [5, 5, 4, 2, 1, 1],
          [4, 4, 3, 3, 2, 1],
          [8, 4, 3, 2, 1, 1],
          [7, 5, 3, 2, 1, 1],
          [6, 4, 4, 3, 1, 1],
          [5, 5, 3, 2, 2, 1],
        ],
      },
      {
        meta: 14,
        tiempo: 5000,
        tiradas: [
          [6, 5, 4, 4, 3, 2],
          [7, 6, 5, 3, 2, 1],
          [8, 6, 4, 2, 2, 1],
          [7, 6, 4, 3, 2, 1],
          [9, 5, 4, 3, 2, 1],
          [8, 7, 4, 3, 2, 1],
          [6, 6, 5, 4, 2, 1],
          [7, 5, 5, 3, 2, 1],
          [9, 6, 4, 3, 2, 1],
          [8, 6, 5, 3, 2, 1],
        ],
      },
    ],
  },
};
/* Las dos rondas de una prueba, ya sacadas: una tirada al azar de cada ronda. */
const rondasPeso = (sala, r = Math.random) => {
  const peso = PESO_PRUEBA[sala] ?? PESO_PRUEBA["sala-4"];
  return peso.rondas.map(({ meta, tiempo, tiradas }) => ({
    meta,
    tiempo,
    piezas: [...tiradas[Math.floor(r() * tiradas.length)]],
  }));
};
/* El peso justo se juega contrarreloj: siete segundos en la primera ronda y
   cinco en la segunda, desde que aparecen las piezas hasta haber pesado. */
const TIEMPO_PESO = 7000;
const PRUEBAS_CONTENIDO = {
  "sala-1": { cofres: [1, 2], llaves: [1], dracmas: 3, claves: ["cristal"] },
  "sala-2": { cofres: [8], llaves: [1], dracmas: 5, claves: ["antorcha"] },
  "sala-4": { cofres: [10], llaves: [1], dracmas: 4, claves: ["manos"] },
  "sala-5": { cofres: [11], llaves: [2], dracmas: 2, claves: ["cristal"] },
  "sala-8": { cofres: [9], llaves: [2], dracmas: 3, claves: ["enmascarar"] },
  "sala-9": { cofres: [12], llaves: [3], dracmas: 6, claves: ["hilo"] },
  "sala-6": { cofres: [3], llaves: [2], dracmas: 5, claves: ["manos"] },
  "sala-7": { cofres: [1], llaves: [3], dracmas: 2, claves: ["enmascarar"] },
  "sala-10": { cofres: [2, 4], llaves: [1], dracmas: 4, claves: ["enmascarar"] },
  "sala-3": { cofres: [5, 6], llaves: [2], dracmas: 4, claves: ["manos"] },
  "sala-11": { cofres: [7], llaves: [3], dracmas: 6, claves: ["cristal"] },
};
const HUECOS_PRUEBA = [
  { cofres: [1], llaves: [], dracmas: 0, claves: [] },
  { cofres: [], llaves: [1], dracmas: 0, claves: [] },
  { cofres: [], llaves: [], dracmas: 3, claves: [] },
  { cofres: [], llaves: [], dracmas: 0, claves: ["cristal"] },
  { cofres: [2], llaves: [], dracmas: 1, claves: ["manos"] },
];

const CSS = `
.ol{display:flex;flex-direction:column;gap:16px;margin-top:20px;padding-bottom:calc(88px + env(safe-area-inset-bottom));color:#f2eadd;--oro:#e6c169;--laton:#c39a52;--oro-suave:rgba(230,193,105,.35);--traicion:#b64a2c;--panel-ol:rgba(24,21,18,.86)}
/* El adorno de la cabecera sale por debajo de la tira del turno. */
#ol-sep-header{position:fixed;left:0;right:0;top:calc(57px + env(safe-area-inset-top));height:12px;z-index:19;background:url("/app/juegos/olimpo/img/ui/sep.png") top center / 100% 28px no-repeat;transform:scaleY(-1);pointer-events:none}
/* La tira del turno: va pegada bajo la cabecera, veinte píxeles, y se rehace
   en cada jugada. Abajo lleva un hueco por jugador. */
#ol-tira{position:fixed;left:0;right:0;top:calc(37px + env(safe-area-inset-top));height:20px;z-index:20;display:flex;align-items:center;gap:8px;padding:0 12px;background:rgba(14,12,10,.95);border-bottom:1px solid rgba(230,193,105,.26);font:600 9px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:rgba(242,234,221,.55);pointer-events:none}
#ol-tira .ol-tira-txt{white-space:nowrap;color:rgba(242,234,221,.82)}
#ol-tira .ol-tira-esturno{flex:1;text-align:center;color:rgba(242,234,221,.9);letter-spacing:.12em;font-size:9px}
#ol-tira .ol-tira-slots{display:flex;flex:1;gap:3px;height:10px;min-width:24px;align-items:center}
/* Sin jugar: solo el borde, redondeado. Amarillo cuando ya ha gastado el día.
   Tu hueco va en blanco suave y del mismo tamaño; el de quien juega, en blanco
   fuerte y más ancho. Cuando te toca a ti, la franja entera se pone blanca. */
#ol-tira .ol-tira-slot{flex:1;min-width:0;height:7px;display:flex;align-items:center;justify-content:center;border-radius:4px;border:.5px solid rgba(230,193,105,.5);background:transparent;font:700 7px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#16120e;overflow:hidden}
#ol-tira .ol-tira-slot span{min-width:0;padding:0 4px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#ol-tira .ol-tira-slot.hecho{border-color:transparent;background:#b08a4a;box-shadow:0 0 4px rgba(176,138,74,.35)}
#ol-tira .ol-tira-slot.turno{flex:2.6;height:9px;border-color:#e6c169;border-radius:4px;background:#c9a25c;box-shadow:0 0 8px rgba(201,162,92,.35)}
/* Tu hueco, mientras esperas: blanco suave para saber dónde caes en el orden
   sin confundirlo con el que ya ha gastado el día. */
#ol-tira .ol-tira-slot.yo:not(.turno){border-color:#e6c169;background:rgba(255,255,255,.2);box-shadow:none}
#ol-tira .ol-tira-slot.yo.hecho{background:#cbb68c;border-color:transparent}
/* Cuando juegas tú no hay huecos: solo el aviso, en el centro. Los huecos son
   para mirar cómo va el día mientras esperas. */
#ol-tira.mi-turno{background:#0e0c0a;border-bottom-color:rgba(230,193,105,.26);justify-content:center;gap:6px;padding:0 12px}
#ol-tira.mi-turno .ol-tira-slot.turno.es-tu-turno{background:transparent;border:0;color:var(--oro);box-shadow:none}
#ol-tira.mi-turno .ol-tira-slot.turno.es-tu-turno span{color:#e6c169;font:600 11px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:normal;text-transform:uppercase}
#ol-tira.mi-turno .ol-tira-esturno{flex:0 1 auto;text-align:center}
/* Antes de empezar no hay turnos: la mesa elige insignia a la vez. */
#ol-tira.seleccion{justify-content:center}
#ol-tira.seleccion .ol-tira-esturno{color:#e6c169;font-weight:600;font-size:11px;letter-spacing:.1em}
#ol-tira.mi-turno .ol-tira-esturno{color:#e6c169;font-family:inherit;font-weight:600;font-size:11px;letter-spacing:.1em}
#ol-tira-aviso{position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top));transform:translateX(-50%);z-index:60;padding:7px 14px;border-radius:999px;border:1px solid rgba(230,193,105,.5);background:rgba(18,15,12,.96);color:#f6eeda;font:600 11px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;box-shadow:0 8px 24px rgba(0,0,0,.5);opacity:0;pointer-events:none;transition:opacity .25s,transform .25s}
#ol-tira-aviso.on{opacity:1;transform:translateX(-50%) translateY(2px)}
#recursos .barra-rec{color:var(--oro,#e6c169);gap:7px}
#recursos .barra-rec b{color:var(--oro,#e6c169);font:700 14px/1 ui-monospace,SFMono-Regular,Menlo,monospace}
.ol *{box-sizing:border-box}
.ol-cabeza{position:relative;border:1px solid var(--oro-suave);border-radius:14px;padding:14px 16px 15px;background:radial-gradient(120% 140% at 85% -20%,rgba(230,193,105,.28),transparent 60%),linear-gradient(180deg,#241f19,#16130f)}
.ol-ojo{margin:0;font:600 11px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:var(--oro);opacity:.85}
.ol-titulo{margin:6px 0 4px;font:700 21px/1.15 ui-serif,Georgia,serif;letter-spacing:.01em}
.ol-turno{margin:0;font-size:13px;color:rgba(242,234,221,.68)}
.ol-turno b{color:#fff}
.ol-bloque{display:flex;flex-direction:column;gap:9px}
.ol-h3{margin:0;font:600 11px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:rgba(242,234,221,.5)}
.ol-salas{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ol-sala{position:relative;display:flex;flex-direction:column;gap:6px;align-items:flex-start;padding:13px 13px 12px;border-radius:12px;border:1px solid var(--oro-suave);background:linear-gradient(165deg,rgba(230,193,105,.14),rgba(255,255,255,.02) 55%),var(--panel-ol);color:inherit;font:inherit;text-align:left;cursor:pointer;transition:transform .12s ease,border-color .12s ease}
.ol-sala:active{transform:scale(.985)}
.ol-sala:disabled{cursor:default;opacity:.42;border-color:rgba(242,234,221,.14)}
.ol-sala-nombre{font:700 15px/1.2 ui-serif,Georgia,serif}
.ol-sala-coste{font-size:12px;color:var(--oro);letter-spacing:.02em}
.ol-sala-botin{font-size:12px;color:rgba(242,234,221,.62)}
.ol-sala.mia{border-color:var(--oro);box-shadow:0 0 0 1px var(--oro-suave) inset}
.ol-ahorrar{align-self:flex-start;padding:9px 14px;border-radius:10px;border:1px solid rgba(242,234,221,.2);background:rgba(255,255,255,.04);color:rgba(242,234,221,.82);font:600 12.5px/1 ui-sans-serif,system-ui,sans-serif;cursor:pointer}
.ol-ahorrar:disabled{cursor:default;opacity:.4}
.ol-nota{margin:2px 0 0;font-size:11.5px;line-height:1.45;color:rgba(242,234,221,.42)}
.ol-gente{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.ol-fila{display:flex;align-items:center;gap:10px;padding:8px 11px;border-radius:11px;border:1px solid rgba(242,234,221,.09);background:var(--panel-ol)}
.ol-fila.tu{border-color:var(--oro-suave);background:linear-gradient(90deg,rgba(230,193,105,.12),var(--panel-ol) 70%)}
.ol-avatar{width:30px;height:30px;border-radius:50%;overflow:hidden;flex:0 0 auto;display:flex}
.ol-nombre{flex:1;min-width:0;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ol-nombre small{font-weight:400;color:rgba(242,234,221,.45);margin-left:5px}
.ol-dato{font:600 12.5px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:rgba(242,234,221,.75);white-space:nowrap}
.ol-dato.dracmas{display:inline-flex;align-items:center;gap:4px;color:var(--oro)}
.ol-bolsa{display:inline-flex;align-items:center;gap:5px}
.ol-moneda{display:block;border-radius:50%;flex:0 0 auto}
.ol-mapa{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:7px}
.ol-mapa-item{display:flex;flex-direction:column;gap:3px;padding:9px 11px;border-radius:10px;border:1px dashed rgba(242,234,221,.14);background:rgba(255,255,255,.02)}
.ol-mapa-item b{font:600 12.5px/1.25 ui-sans-serif,system-ui,sans-serif;color:rgba(242,234,221,.72)}
.ol-mapa-item small{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:rgba(242,234,221,.34)}
.ol-mapa-item.listo{border-style:solid;border-color:var(--oro-suave);background:linear-gradient(160deg,rgba(230,193,105,.16),rgba(255,255,255,.02))}
.ol-mapa-item.listo b{color:#fff}
.ol-mapa-item.listo small{color:var(--oro)}
.ol-quien{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.ol-chip{display:inline-flex;align-items:center;gap:5px;align-self:flex-start;padding:3px 8px;border-radius:999px;border:1px solid currentColor;font:600 10.5px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.04em;text-transform:none}
.ol-chip i{width:6px;height:6px;border-radius:50%;background:currentColor;flex:0 0 auto}
.ol-faroles{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ol-farol{display:flex;align-items:center;gap:9px;padding:11px 12px;border-radius:11px;border:1px solid var(--oro-suave);background:linear-gradient(160deg,rgba(230,193,105,.14),rgba(255,255,255,.02) 60%),var(--panel-ol);color:inherit;font:600 13px/1.2 ui-sans-serif,system-ui,sans-serif;text-align:left;cursor:pointer;transition:transform .12s ease,border-color .12s ease}
.ol-farol:active{transform:scale(.985)}
.ol-farol:disabled{cursor:default;opacity:.42;border-color:rgba(242,234,221,.14)}
.ol-farol-punto{width:9px;height:9px;border-radius:50%;flex:0 0 auto;background:currentColor;box-shadow:0 0 10px currentColor}
.ol-cambios{display:flex;flex-wrap:wrap;gap:6px}
.ol-cambio{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:999px;border:1px solid currentColor;background:rgba(255,255,255,.03);color:inherit;font:600 11px/1 ui-sans-serif,system-ui,sans-serif;cursor:pointer;transition:transform .12s ease}
.ol-cambio:active{transform:scale(.97)}
.ol-cambio:disabled{cursor:default;opacity:.4}
.ol-cambio i{width:6px;height:6px;border-radius:50%;background:currentColor;flex:0 0 auto}
.ol-pulso{display:flex;flex-direction:column;gap:10px;margin:0 0 40px;padding:14px 15px;border-radius:13px;border:1px solid var(--oro);background:linear-gradient(170deg,rgba(230,193,105,.2),rgba(20,17,14,.94) 65%)}
.ol-pulso b{font:700 16px/1.2 ui-serif,Georgia,serif}
.ol-escena-capa .ol-pulso{position:absolute;left:3.5%;right:3.5%;bottom:3.5%;margin:0;padding:8px 12px 10px;gap:20px;border:0;border-radius:12px;background:linear-gradient(180deg,rgba(12,10,8,.42),rgba(8,6,5,.78));box-shadow:0 10px 26px rgba(0,0,0,.4)}
.ol-escena-capa .ol-pulso .ol-barra{margin-top:4px}
.ol-pulso-pie{display:grid;grid-template-columns:auto auto auto;justify-content:center;align-items:center;column-gap:20px}
.ol-pulso-pie .ol-parar{align-self:center;justify-self:center;padding:13px 22px;font-size:15px}
.ol-pulso-pie .ol-nota{margin:0;font-size:clamp(9px,1.6vw,11px);white-space:nowrap}
.ol-pulso-aciertos{display:flex;gap:4px;justify-content:flex-end}
.ol-acierto{width:8px;height:8px;border-radius:50%;border:1px solid rgba(242,234,221,.28)}
.ol-acierto.on{background:var(--oro);border-color:var(--oro);box-shadow:0 0 7px rgba(230,193,105,.55)}
.ol-acierto.fallo{background:#cf4520;border-color:#cf4520;box-shadow:0 0 7px rgba(207,69,32,.45)}
/* El eco: los discos de latón de la lámina se encienden y hay que repetir el
   orden tocándolos. Los botones caen justo encima de cada disco, en % del
   ancho, y son algo más grandes que el disco para poder tocarlos con el pulgar. */
.ol-eco{position:absolute;inset:0;pointer-events:none}
.ol-eco-punto{position:absolute;width:8.5%;aspect-ratio:1/1;margin:0;padding:0;transform:translate(-50%,-50%);border-radius:50%;border:1px solid rgba(230,193,105,0);background:transparent;cursor:pointer;pointer-events:all;-webkit-tap-highlight-color:transparent;transition:background .18s ease,box-shadow .18s ease,border-color .18s ease}
.ol-eco-punto.on{background:radial-gradient(circle,rgba(255,241,196,.95),rgba(246,214,120,.6) 50%,rgba(230,193,105,0) 74%);border-color:rgba(246,214,120,.9);box-shadow:0 0 18px 5px rgba(246,214,120,.5)}
.ol-eco-punto.fallo{background:radial-gradient(circle,rgba(255,178,140,.95),rgba(207,69,32,.6) 50%,rgba(207,69,32,0) 74%);border-color:rgba(207,69,32,.9);box-shadow:0 0 18px 5px rgba(207,69,32,.45)}
.ol-eco-punto[disabled]{cursor:default}
/* La cuenta atrás de 3, 2, 1 en el centro de la lámina, antes del eco. */
.ol-eco-cuenta{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;font:700 clamp(64px,22vw,160px)/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.02em;color:#f2d878;text-shadow:0 0 24px rgba(246,214,120,.55),0 4px 18px rgba(0,0,0,.75);opacity:0;transition:opacity .18s ease}
.ol-eco-cuenta[hidden]{display:none}
.ol-eco-cuenta.on{opacity:1}
/* El botón de empezar, en el centro de la lámina: deja leer la «?» antes de que
   arranque la cuenta atrás. */
.ol-eco-empezar{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;padding:16px 32px;font-size:18px}
/* Un velo bajo el botón de empezar: atenúa el centro de la lámina para que el
   botón se lea y no compita con el dibujo. Se va solo cuando el botón se va. */
/* La regla que devuelve los toques a las capas hijas del cuadro pisa a esta,
   asi que el velo necesita el selector doble para seguir siendo transparente
   al dedo. */
.ol-escena-capa .ol-escena-velo{position:absolute;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity .35s ease;background:radial-gradient(60% 34% at 50% 50%,rgba(10,8,6,.62),rgba(10,8,6,.34) 58%,rgba(10,8,6,0) 80%)}
.ol-escena-capa:has(.ol-eco-empezar) .ol-escena-velo{opacity:1}
/* El peso justo: una bandeja de piezas y la cifra que pide la sala. */
.ol-peso{display:flex;flex-direction:column;gap:12px;padding:14px 15px;border-radius:13px;border:1px solid var(--oro);background:linear-gradient(170deg,rgba(230,193,105,.2),rgba(20,17,14,.94) 65%)}
.ol-peso b{font:700 16px/1.2 ui-serif,Georgia,serif}
/* El peso justo va sobre la lámina: las piezas caen en el cuadro y solo se
   encienden cuando termina la cuenta atrás. */
.ol-peso-capa{position:absolute;inset:0;pointer-events:none}
.ol-peso-bandeja .ol-peso-ficha{position:absolute;bottom:0;width:12.15%;margin-left:-6.075%;aspect-ratio:1/1;transform:scale(.92);opacity:0;pointer-events:none;transition:opacity .2s ease,transform .2s ease,box-shadow .12s ease,border-color .12s ease}
.ol-peso-capa.listo .ol-peso-ficha{opacity:1;pointer-events:all;transform:scale(1)}
/* La franja del peso es la misma del pulso: ronda a la izquierda, botón en el
   centro y la cifra a la derecha. */
/* La franja del peso se pega al botón como la del pulso: ronda y puntos a la
   misma distancia, 20 px, pero sin mover a Pesar del centro exacto. */
.ol-peso-pie{display:grid;width:100%;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);justify-content:normal;align-items:center;column-gap:20px;padding:0 10px}
.ol-peso-pie .ol-parar{justify-self:center}
.ol-peso-pie .ol-nota:first-child{justify-self:end}
.ol-peso-pie .ol-nota:last-child{justify-self:start}
/* El minutero cuelga debajo de la cifra, en su pastilla oscura para que los
   segundos se lean sobre el fuego. */
.ol-peso-reloj{position:absolute;left:50%;top:calc(100% + 4px);transform:translateX(-50%);margin:0;padding:2px 8px;border-radius:999px;border:1px solid rgba(230,193,105,.24);background:rgba(10,8,6,.7);white-space:nowrap;font:600 clamp(9px,1.8vw,12px)/1 ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums;color:rgba(242,234,221,.9)}
/* La cifra que pide la sala va encima de la vasija, fuera de la franja, y no se
   enseña hasta que arranca la ronda: antes sería una pista. */
.ol-peso-vasija{position:absolute;left:50%;top:36.9%;transform:translate(-50%,-50%);z-index:2;pointer-events:none;opacity:0;transition:opacity .25s ease}
.ol-peso-capa.listo .ol-peso-vasija{opacity:1}
.ol-peso-vasija b{font:700 clamp(30px,7.5vw,44px)/1 ui-serif,Georgia,serif;color:#f6dc8c;text-shadow:0 2px 10px rgba(0,0,0,.9),0 0 26px rgba(242,216,120,.45)}
/* Las seis piezas caen cada una sobre su peana: van colocadas por porcentaje,
   no en un grid, para que el centro coincida con el de la piedra pintada. */
.ol-peso-bandeja{position:absolute;left:0;right:0;bottom:24%;height:0;pointer-events:none;transform:translateX(-1.3%)}
.ol-peso-pie .ol-nota{white-space:nowrap;font-size:clamp(10px,1.8vw,12.5px)}
.ol-peso-ronda{margin:0;white-space:nowrap;color:rgba(242,234,221,.5)}
.ol-peso-cifra{font:700 26px/1 ui-serif,Georgia,serif;color:var(--oro)}
.ol-peso-fichas{display:grid;grid-template-columns:repeat(auto-fit,minmax(52px,1fr));gap:8px}
/* Las piezas son de latón, como las monedas del Olimpo: la elegida se marca con
   un aro blanco para no confundirse con las demás. */
.ol-peso-ficha{display:grid;place-items:center;aspect-ratio:1/1;padding:0;border-radius:50%;border:1px solid rgba(122,86,28,.9);background:radial-gradient(circle at 36% 30%,#fbe9ab,#d9b167 52%,#8a6a2c 88%);color:#2b1f0c;font:700 17px/1 ui-serif,Georgia,serif;text-shadow:0 1px 0 rgba(255,244,205,.55);box-shadow:0 3px 8px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,240,190,.35);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s ease,box-shadow .12s ease,border-color .12s ease}
.ol-peso-ficha.on{border-color:#fff6d6;box-shadow:0 0 0 2px rgba(255,246,214,.95),0 0 20px rgba(242,216,120,.8)}
.ol-peso-ficha:disabled{cursor:default;opacity:.5}
.ol-peso-cuenta{display:flex;justify-content:space-between;gap:10px;margin:0;font:600 13px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:rgba(242,234,221,.72)}
.ol-peso-cuenta b{font:700 15px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:#fff}
/* Tarjeta de Pruebas sin lámina: la marca de la sala en vez del cuadro. */
.ol-prueba-card-sin-img{display:grid;place-items:center;aspect-ratio:1/1;border-radius:8px;border:1px dashed rgba(230,193,105,.35);background:radial-gradient(120% 120% at 50% 0%,rgba(230,193,105,.16),rgba(0,0,0,.5) 70%);font:700 clamp(18px,5vw,26px)/1 ui-serif,Georgia,serif;color:rgba(242,234,221,.6)}
.ol-eco-pie{display:flex;align-items:center;justify-content:space-between;gap:12px}
.ol-balanza{display:flex;flex-direction:column;gap:10px;padding:14px 15px;border-radius:13px;border:1px solid var(--oro);background:linear-gradient(170deg,rgba(230,193,105,.2),rgba(20,17,14,.94) 65%)}
.ol-pagina-estancia{padding:0}
.ol-escena{position:relative;aspect-ratio:1/1;margin:0;border-radius:14px;overflow:hidden;border:1px solid var(--oro-suave);background:#000;box-shadow:0 18px 44px rgba(0,0,0,.5)}
.ol-escena-img{display:block;width:100%;height:100%;object-fit:cover;overflow:hidden}
/* Sala sin lámina pintada: el mismo cuadro, con el hueco de la imagen en negro y
   la marca de la sala, para que la estancia tenga siempre la misma estructura. */
.ol-escena-sin-img{display:grid;place-items:center;width:100%;height:100%;background:radial-gradient(120% 120% at 50% 0%,rgba(230,193,105,.16),rgba(8,7,6,.97) 68%),#0b0908}
.ol-escena-sin-img span{font:700 clamp(72px,26vw,190px)/1 ui-serif,Georgia,serif;color:rgba(230,193,105,.2);text-shadow:0 0 40px rgba(230,193,105,.12)}
.ol-escena-capa{position:absolute;inset:0;z-index:1;overflow:hidden;border-radius:inherit;pointer-events:none}.ol-escena-capa>*{pointer-events:all}
/* Ni el eco ni el peso tapan la lámina: solo se tocan sus piezas. */
.ol-escena-capa>.ol-eco,.ol-escena-capa>.ol-peso-capa{pointer-events:none}
.ol-botin{display:flex;flex-direction:column;align-items:center;gap:11px;padding:15px 14px;border-radius:13px;border:1px solid rgba(230,193,105,.34);background:linear-gradient(170deg,rgba(230,193,105,.13),rgba(20,17,14,.92) 70%)}
.ol-monton-bolsa{display:block;width:64px;height:auto;margin:0 auto 4px;mix-blend-mode:screen}
.ol-botin-titulo{margin:0;font:600 clamp(10px,2.1vw,15px)/1.3 -apple-system,system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#f2d878}
.ol-botin-piezas{display:flex;flex-wrap:wrap;gap:9px;justify-content:center;align-items:center}
.ol-botin-piezas .ol-escena-ficha,.ol-botin-piezas .ol-escena-circulo{height:46px;width:46px;aspect-ratio:1/1}
.ol-prueba{display:block;text-align:center;padding:14px 13px 14px;border-radius:13px;border:1px solid rgba(230,193,105,.34);background:linear-gradient(170deg,rgba(230,193,105,.13),rgba(20,17,14,.92) 70%)}
.ol-prueba b{display:block;font:600 clamp(11px,2.1vw,16px)/1.3 -apple-system,system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#f2d878}
.ol-prueba-flecha{display:block;width:70%;height:auto;margin:7px auto 8px;opacity:.7}
.ol-prueba-flecha-bot{margin:8px auto 0;transform:scaleY(-1)}
.ol-prueba p{margin:0 0 12px;font:400 13.5px/1.45 -apple-system,system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:rgba(242,234,221,.84)}
.ol-prueba-recompensas{margin:0;padding:0}
.ol-prueba-recompensas-titulo{margin:0 0 10px;font:500 clamp(10px,1.7vw,14px)/1.3 -apple-system,system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:rgba(242,234,221,.5)}
.ol-prueba-slots{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}.ol-prueba-slot{flex:0 0 calc(25% - 4.5px)}
.ol-pruebas-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ol-prueba-card{position:relative;display:flex;flex-direction:column;gap:4px;padding:8px;border-radius:12px;border:1px solid var(--oro-suave);background:var(--panel-ol);color:inherit;font:inherit;text-align:left;cursor:pointer;overflow:hidden}
.ol-prueba-card:active{transform:scale(.985)}
.ol-prueba-card-img{display:block;width:100%;height:auto;border-radius:8px}
.ol-prueba-card-nombre{font:700 13px/1.2 ui-serif,Georgia,serif}
.ol-prueba-card-tipo{font:600 10px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--oro)}
.ol-pruebas-volver{align-self:flex-start;margin:0 0 2px}
.ol-prueba-slot{aspect-ratio:1/1;border-radius:8px;overflow:hidden;background:#000;border:1px solid rgba(230,193,105,.4);display:grid;place-items:center}
.ol-prueba-slot .ol-escena-ficha{height:86%;width:86%}
.ol-prueba-slot .ol-escena-ficha,.ol-prueba-slot .ol-escena-circulo{border:0;background:none;border-radius:0}
.ol-prueba-slot .ol-escena-cuenta{position:relative;width:86%;height:86%;display:grid;place-items:center}
.ol-prueba-slot .ol-escena-cuenta .ol-escena-circulo{width:100%;height:100%;border:0;background:none;border-radius:0}
.ol-prueba-slot .ol-escena-cuenta b{position:absolute;top:5%;right:5%;width:17px;height:17px;border-radius:50%;background:rgba(0,0,0,.7);border:.5px solid rgba(230,193,105,.7);display:grid;place-items:center;font:700 10px/1 ui-monospace,SFMono-Regular,monospace;color:#e8e8e8}
.ol-prueba-info{position:absolute;z-index:3;top:3.5%;right:3.5%;width:7%;max-width:34px;min-width:24px;aspect-ratio:1/1;border-radius:50%;border:1px solid rgba(230,193,105,.4);background:rgba(0,0,0,.62);color:rgba(242,234,221,.6);font:600 clamp(10px,2vw,14px)/1 ui-monospace,SFMono-Regular,monospace;cursor:pointer;display:grid;place-items:center;pointer-events:all}
.ol-prueba-info:hover{color:#f2d878;border-color:rgba(230,193,105,.8)}
.ol-prueba-mini{position:fixed;inset:0;z-index:198;display:grid;place-items:center;padding:37px 16px 42px;background:rgba(0,0,0,.5);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}
.ol-prueba-mini[hidden]{display:none}
.ol-prueba-mini-caja{background:rgba(0,0,0,.78);border:1px solid rgba(230,193,105,.34);border-radius:14px;padding:16px;max-width:360px;width:100%;text-align:center}
.ol-prueba-mini-caja p{margin:0;font:400 13.5px/1.5 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.84)}
.ol-prueba-mini-cerrar{margin-top:14px}
.ol-prueba-pistas{margin:10px 0 0;padding:9px 0 0;border-top:1px solid rgba(230,193,105,.22);text-align:left}
.ol-prueba-pistas-tit{display:block;font:600 clamp(9px,1.9vw,13px)/1.2 -apple-system,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#f2d878;margin:0 0 7px}
.ol-prueba-pista{display:grid;grid-template-columns:18px 1fr;gap:0 8px;padding:7px 0;border-bottom:1px solid rgba(230,193,105,.1);font:400 12.5px/1.4 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.82)}
.ol-prueba-pista:last-child{border-bottom:0;padding-bottom:3px}
.ol-prueba-pista b{color:var(--oro);font:700 11px/1 ui-monospace,SFMono-Regular,monospace;align-self:start;padding-top:2px}
/* La recompensa: modal de apertura, con las bolsas encima y lo que había debajo. */
.ol-rec{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.62);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.ol-rec[hidden]{display:none}
.ol-rec-tarjeta{width:100%;max-width:400px;max-height:calc(100dvh - 32px);overflow:auto;padding:20px 12px 12px;border-radius:16px;border:1px solid rgba(242,234,221,.13);background:#070503;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.6)}
.ol-rec-titulo{margin:0 0 10px;font:600 clamp(11px,2.4vw,15px)/1.3 -apple-system,system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#f2d878}
.ol-rec-veredicto{margin:0 0 10px;padding:0 6px;font:400 12.5px/1.45 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.72)}
.ol-rec-flecha{display:block;width:100%;height:auto;margin:0 0 12px;opacity:.6}
.ol-rec-flecha-bot{margin:0 0 10px;transform:scaleY(-1)}
.ol-rec-slots{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin:0 0 12px}
/* La recompensa se anima una vez. Si la mesa repinta con el modal abierto, se
   ve directamente lo que había: sin fundido y sin bolsa encima. */
.ol-rec-slots.ya-vista .ol-rec-contenido{animation:none;opacity:1}
.ol-rec-slots.ya-vista .ol-rec-bolsa{display:none}
.ol-rec-slot{position:relative;width:84px;max-width:84px;flex:0 0 auto;aspect-ratio:1/1;border-radius:12px;overflow:hidden;background:#050403;border:1px solid rgba(230,193,105,.24);display:grid;place-items:center}
.ol-rec-contenido{position:relative;z-index:1;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px;padding:6px;opacity:1;}
.ol-rec-contenido .ol-escena-ficha{height:72px;width:72px;border:0;border-radius:0;background:none}
.ol-rec-contenido .ol-escena-circulo{height:34px}
/* Cajas y llaves: la pieza ocupa el cuadrado entero. */
.ol-rec-contenido.con-fichas{position:absolute;inset:0;padding:0;gap:0;align-items:center;justify-content:center}
.ol-rec-contenido.con-fichas .ol-escena-ficha{flex:1 1 0;height:100%;min-width:0;aspect-ratio:auto;display:grid;place-items:center;border:0;border-radius:0;background:none}
.ol-rec-contenido.con-fichas .ol-escena-ficha img{display:block;width:90%;height:90%;object-fit:contain;object-position:center}
/* Dracmas: el círculo un 30% más grande y la cuenta debajo. */
.ol-rec-contenido .ol-escena-cuenta{flex-direction:column;height:auto;gap:4px}
.ol-rec-contenido .ol-escena-circulo{width:44px;height:44px;flex:0 0 auto}
.ol-rec-vacia{font:600 9px/1 -apple-system,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:rgba(242,234,221,.4)}
.ol-rec-bolsa{display:none}
@keyframes olRecFundir{to{opacity:0;filter:blur(6px);transform:scale(1.06)}}
@keyframes olRecVer{to{opacity:1}}
.ol-escena-cuentas{position:absolute;top:6.6%;transform:translateY(-50%);height:9.4%;display:flex;align-items:center;gap:4.5px;pointer-events:none}
.ol-escena-cuentas.izquierda{left:2.6%}
.ol-escena-cuentas.derecha{right:2.6%}
.ol-escena-cuenta{display:flex;align-items:center;gap:6px;height:100%}
.ol-escena-circulo{position:relative;height:100%;aspect-ratio:1/1;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:rgba(0,0,0,.66);border:1px solid rgba(230,193,105,.34)}
.ol-escena-circulo img{width:88%;height:88%;object-fit:contain;mix-blend-mode:screen}
.ol-escena-ficha{height:100%;aspect-ratio:1/1;border-radius:18%;display:grid;place-items:center;overflow:hidden;background:#000;border:1px solid rgba(230,193,105,.34)}
.ol-escena-ficha img{width:88%;height:88%;object-fit:contain;mix-blend-mode:screen}
.ol-escena-ficha.llave-caja img{width:101.2%;height:101.2%;object-fit:contain;mix-blend-mode:screen}
.ol-escena-cuenta b{font:600 clamp(11px,2.3vw,17px)/1 -apple-system,system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#f2d878;letter-spacing:.04em}
.ol-escena-titulo{position:absolute;left:50%;top:4.26%;transform:translateX(-50%);display:inline-flex;align-items:center;height:auto;margin:0;padding:.6% 2.4%;border-radius:999px;background:rgba(0,0,0,.62);border:1px solid rgba(230,193,105,.32);font:600 clamp(13px,2.1vw,18px)/1.3 -apple-system,system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;letter-spacing:.09em;text-transform:uppercase;color:#f2d878;white-space:nowrap;pointer-events:none}
.ol-escena-prueba-tag{position:absolute;left:50%;top:11.7%;transform:translateX(-50%);display:inline-flex;align-items:center;height:4%;margin:0;padding:0 2%;border-radius:999px;background:rgba(0,0,0,.55);border:1px solid rgba(230,193,105,.22);font:500 clamp(10px,1.7vw,14px)/1.3 -apple-system,system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:rgba(242,234,221,.5);white-space:nowrap;pointer-events:none}
.ol-escena-hueco{position:absolute;top:calc(75.6% + 2px);transform:translateX(-50%);width:14%;height:13.6%;border:0;padding:0;background:#000;display:grid;place-items:center;cursor:pointer;border-radius:3px;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(230,193,105,.18);transition:box-shadow .15s,transform .15s}
.ol-escena-hueco img{width:80%;height:80%;object-fit:contain;mix-blend-mode:screen;pointer-events:none}
.ol-escena-hueco:hover{box-shadow:inset 0 0 0 1px rgba(230,193,105,.55),0 0 18px rgba(230,193,105,.25)}
.ol-escena-hueco.on{background:rgba(230,193,105,.24);box-shadow:inset 0 0 0 1px var(--oro),0 0 20px rgba(230,193,105,.4)}
.ol-escena-hueco.on img{filter:brightness(1.15)}
.ol-escena-mesa.on{border-color:var(--oro);box-shadow:0 0 20px rgba(230,193,105,.4)}
.ol-escena-mesa{position:absolute;top:40.6%;transform:translateX(-50%);aspect-ratio:1/1;border-radius:10px;border:1px solid rgba(230,193,105,.28);background:none;color:var(--oro);display:grid;place-items:center;overflow:visible;padding:0;cursor:pointer}
.ol-escena-mesa:hover{border-color:var(--oro)}
.ol-escena-mesa img{position:static;transform:none;width:95%;height:95%;object-fit:contain;mix-blend-mode:screen;pointer-events:none}
.ol-escena-mesa:hover{background:rgba(230,193,105,.24)}
.ol-monton-lista{list-style:none;margin:4px 0 0;padding:0;display:grid;gap:5px}
.ol-monton-lista b{color:var(--oro);margin-right:7px}
.ol-balanza b{font:700 16px/1.2 ui-serif,Georgia,serif}
.ol-montones{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ol-monton{display:flex;flex-direction:column;gap:7px;padding:11px;border-radius:11px;border:1px solid var(--oro-suave);background:rgba(255,255,255,.04);color:inherit;text-align:left;cursor:pointer;transition:transform .12s ease}
.ol-monton:active{transform:scale(.985)}
.ol-monton.on{border-color:var(--oro);box-shadow:0 0 0 1px var(--oro)}
.ol-monton-titulo{font:700 10.5px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--oro)}
.ol-monton-lista{display:flex;flex-wrap:wrap;gap:4px}
.ol-monton-pieza{display:inline-flex;align-items:center;gap:3px;padding:3px 5px;border-radius:5px;background:rgba(12,9,7,.7);border:1px solid rgba(195,154,82,.35);font:700 9.5px/1 ui-monospace,SFMono-Regular,monospace;color:#e6d8bd}
.ol-monton-cta{font:600 11px/1.1 ui-sans-serif,system-ui,sans-serif;color:rgba(242,234,221,.7)}
.ol-saqueo{display:flex;flex-direction:column;gap:10px;padding:0;margin:0 0 40px;background:none;border:0}
.ol-saqueo [data-saquear]{margin-top:6px}
.ol-saqueo b{font:700 16px/1.2 ui-serif,Georgia,serif}
.ol-huecos{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.ol-hueco{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:70px;padding:7px 3px;border-radius:10px;border:1px solid rgba(242,234,221,.14);background:rgba(255,255,255,.02);color:rgba(242,234,221,.78);cursor:pointer;transition:border-color .15s,background .15s,box-shadow .15s}
.ol-hueco-q{font:700 22px/1 ui-serif,Georgia,serif;color:rgba(230,193,105,.55)}
.ol-hueco-n{font:600 8px/1 ui-monospace,SFMono-Regular,monospace;letter-spacing:.08em;color:rgba(242,234,221,.32)}
.ol-hueco.on{border-color:var(--oro);background:rgba(230,193,105,.16);box-shadow:0 0 0 1px var(--oro)}
.ol-hueco.on .ol-hueco-q{color:var(--oro)}
.ol-hueco.on .ol-hueco-n{color:rgba(242,234,221,.6)}
.ol-hueco:disabled{cursor:default}
.ol-barra{position:relative;height:13px;border-radius:999px;border:.5px solid rgba(230,193,105,.75);background:#120f0c}
/* Sin transición: la franja está siempre donde cuenta el tiro, también en la
   primera parada y al cambiar de una a otra. */
.ol-franja{position:absolute;top:0;bottom:0;border-radius:999px;background:linear-gradient(180deg,rgba(246,214,120,.85),rgba(196,150,58,.7))}
/* La marca es la espada: se mueve de lado a lado y su punta marca la parada. */
.ol-marca{position:absolute;top:-3px;bottom:-3px;width:3px;margin-left:-1.5px}
.ol-marca img{position:absolute;bottom:3px;left:50%;transform:translateX(-50%);height:65px;width:auto;pointer-events:none;filter:drop-shadow(0 2px 5px rgba(0,0,0,.55))}
.ol-parar{align-self:flex-start;padding:12px 22px;border-radius:8px;border:0;background:#b28a4e url("/app/juegos/olimpo/img/ui/button.png") center / 100% 100% no-repeat;color:#000;font:700 14px/1 ui-sans-serif,system-ui,sans-serif;text-shadow:0 1px 0 rgba(255,243,208,.3);cursor:pointer}
.ol-parar-m{align-self:flex-start;padding:6px 10px;border-radius:8px;border:0;background:#b28a4e url("/app/juegos/olimpo/img/ui/m-button.png") center / 100% 100% no-repeat;color:#000;font:700 11px/1 ui-sans-serif,system-ui,sans-serif;text-shadow:0 1px 0 rgba(255,243,208,.3);cursor:pointer}
/* Botón a pantalla completa del juego: 50 px de alto, texto negro sobre la
   chapa. Es el patrón fijo para los botones anchos de la plataforma. */
.ol-llevar{align-self:stretch;display:flex;align-items:center;justify-content:center;width:100%;min-height:76px;margin-top:0;padding:0 18px;font:700 16px/1.2 ui-serif,Georgia,serif;letter-spacing:0;text-align:center;text-shadow:none}
/* R57–R61: salir del Olimpo, debajo del botón de realizar pruebas. */
.ol-salida{display:flex;flex-direction:column;align-items:center;gap:8px;margin-top:12px}
.ol-recta-caja{max-width:440px;width:100%;margin:auto;padding:18px;background:#14110d;border:1px solid rgba(230,193,105,.35);border-radius:14px;display:flex;flex-direction:column;gap:10px;text-align:center}
.ol-recta-modal{z-index:220;place-items:center;padding:12px;overflow:auto}
.ol-recta-cron{font:700 16px/1.2 ui-monospace,SFMono-Regular,monospace;color:var(--oro);text-align:center;margin:8px 0}
.ol-recta-lista{margin-top:16px}
.ol-recta-tabla td,.ol-recta-tabla th{font-size:11px}
.ol-recta-tabla tr.ganador{color:var(--oro);font-weight:700}
.ol-salida .ol-parar{align-self:stretch;width:100%;min-height:52px;font-size:15px}
.ol-salida .ol-nota{margin:0;text-align:center}
.ol-parar:disabled{opacity:.5;cursor:default}
.ol-cosa{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;border:1px solid rgba(242,234,221,.1);background:var(--panel-ol);font-size:12.5px}
.ol-cosa .punto{width:11px;height:11px;border-radius:3px;flex:0 0 auto}
.ol-cosa .nombre{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ol-cosa button{padding:5px 9px;border-radius:8px;border:1px solid var(--oro-suave);background:rgba(230,193,105,.16);color:var(--oro);font:600 11px/1 ui-sans-serif,system-ui,sans-serif;cursor:pointer}
.ol-cosa button:disabled{opacity:.4;cursor:default}
.ol-vacio{margin:0;font-size:12px;color:rgba(242,234,221,.38)}
.ol-pista{display:flex;gap:8px;padding:8px 10px;border-radius:10px;border-left:2px solid var(--oro-suave);background:rgba(255,255,255,.03);font-size:12.5px;line-height:1.45;color:rgba(242,234,221,.85)}
.ol-pista b{color:var(--oro);font-variant-numeric:tabular-nums;flex:0 0 auto}
.ol-dicho{padding:8px 10px;border-radius:10px;border:1px dashed var(--oro-suave);font-size:12.5px;line-height:1.45;font-style:italic;color:rgba(242,234,221,.8)}
.ol-tenue{color:rgba(242,234,221,.45);font-weight:400}
.ol-heroe{position:relative;margin:10px auto;width:100%;max-width:560px;aspect-ratio:1 / 1;border-radius:14px;overflow:hidden;border:1px solid var(--oro-suave);background:#0c0a08}
/* El linaje, a dos columnas: el retrato a la izquierda y lo que se elige a la
   derecha; debajo, el botón de llevar la insignia a todo el ancho. */
.ol-linaje-cols{display:grid;grid-template-columns:minmax(0,.82fr) minmax(0,1.18fr);gap:14px;align-items:start;margin-top:20px}
.ol-linaje-izq,.ol-linaje-der{display:flex;flex-direction:column;gap:8px;min-width:0}
.ol-linaje-izq .ol-heroe{margin:0;max-width:none}
.ol-dios{margin:0;font:700 18px/1.2 ui-serif,Georgia,serif}
.ol-linaje-der .ol-h3{margin:2px 0 0}
.ol-linaje-der .ol-h3.ol-nombre-titulo{margin-top:26px}
.ol-linaje-der .ol-apodo{align-items:stretch;margin:0;gap:5px}
.ol-linaje-der .ol-apodo-sel{min-width:0;width:100%;padding:8px 30px 8px 10px;background-position:right 10px center;font-size:12px}
.ol-linaje-der .ol-apodo .ol-nota{text-align:left;font-size:10px;line-height:1.35}
.ol-apodo-fijo{margin:0;font:700 18px/1.2 ui-serif,Georgia,serif;color:var(--oro)}
.ol-llevar-ancho{width:100%;margin-top:12px}
.ol-insignias-caja{margin-top:20px;padding:8px 10px 6px;border:.5px solid var(--oro-suave);border-radius:14px}
/* R117: el farsante marca a quién roba antes de elegir caseta. */
.ol-robar{margin:12px 0 12px;padding:8px 10px 10px;border:.5px solid rgba(196,85,63,.5);border-radius:12px}
.ol-robar h4{margin:0 0 8px;font:600 12px/1.2 ui-serif,Georgia,serif;color:#e08a76;text-align:center}
.ol-robar-fila{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
.ol-robar-btn{padding:5px 10px;border-radius:999px;border:1px solid rgba(242,234,221,.2);background:rgba(255,255,255,.03);color:inherit;font:600 11px/1 ui-sans-serif,system-ui,sans-serif;cursor:pointer}
.ol-robar-btn.on{border-color:#c4553f;background:rgba(196,85,63,.22);color:#f2eadd}
.ol-robar-btn:disabled{opacity:.35;cursor:default}
.ol-acciones-libres{margin:10px 0;padding:10px;border:1px solid rgba(230,193,105,.3);border-radius:10px;background:rgba(230,193,105,.05);display:flex;flex-direction:column;gap:10px}
.ol-acciones-libres .ol-acciones-titulo{margin:0;font:700 11px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#e6c169;text-align:center}
.ol-acciones-sub{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid rgba(242,234,221,.12);border-radius:8px;background:rgba(0,0,0,.18)}
.ol-acciones-sub h5{margin:0;font:600 10px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:rgba(242,234,221,.65);text-align:center}
.ol-acciones-botones{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ol-accion-objeto{display:flex;align-items:center;justify-content:flex-start;gap:6px;min-height:40px;padding:4px 8px;border-radius:9px;border:.5px solid rgba(230,193,105,.35);background:rgba(12,9,7,.5);color:rgba(242,234,221,.92);font:600 11px/1.15 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;cursor:pointer;text-align:left}
.ol-accion-objeto img{width:28px;height:28px;object-fit:contain;flex:0 0 auto}
.ol-accion-objeto:active{transform:translateY(1px)}
.ol-insignias-caja .ol-h3{margin:0 0 10px}
/* Ya has encendido el farol y la mesa espera: la lista de los que faltan, con
   la insignia de cada uno. El color de la insignia basta para distinguirla, así
   que ninguna se apaga. Quien no ha elegido deja el hueco vacío. */
.ol-espera{margin-top:20px;padding:12px 14px 10px;border:.5px solid rgba(242,234,221,.14);border-radius:14px;background:rgba(255,255,255,.02)}
/* Mientras la mesa espera, solo se ve la lista: el linaje y el selector se
   retiran hasta que empieza el día. */
.ol-vista.esperando .ol-bloque > :not(.ol-espera){display:none}
.ol-espera .ol-h3{margin:0 0 8px;color:rgba(242,234,221,.6)}
.ol-espera-lista{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.ol-espera-fila{display:flex;align-items:center;gap:10px;padding:5px 6px;border-radius:9px;color:rgba(242,234,221,.45);opacity:.9}
.ol-espera-fila.yo{opacity:1;color:rgba(242,234,221,.82)}
.ol-espera-chapa{width:24px;height:24px;flex:0 0 auto;border-radius:50%;overflow:hidden;background:#000;display:grid;place-items:center;border:.5px solid rgba(242,234,221,.16)}
.ol-espera-chapa img{display:block;width:100%;height:100%;object-fit:contain}
.ol-espera-fila.falta .ol-espera-chapa{border-style:dashed;background:none}
.ol-espera-nombre{flex:1;min-width:0;font:600 12.5px/1.2 ui-sans-serif,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ol-espera-marca{font:600 9px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:rgba(242,234,221,.3)}
.ol-espera-fila.falta .ol-espera-marca{color:rgba(230,193,105,.5)}
.ol-heroe img{display:block;width:100%;height:100%;aspect-ratio:1 / 1;object-fit:cover}
.ol-centrado{text-align:center}
.ol-linaje{margin:0;text-align:center;font:700 20px/1.2 ui-serif,Georgia,serif}
.ol-insignias{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:start;gap:12px;padding:10px 0 2px}
.ol-insignia-hueco{display:block}
.ol-insignia{display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer}
.ol-chapa{position:relative;display:grid;place-items:center;width:100%;aspect-ratio:1 / 1;border-radius:50%;background:#000;overflow:hidden;transform:scale(.94);transform-origin:bottom center;transition:transform .24s cubic-bezier(.22,.8,.3,1),box-shadow .24s ease}
.ol-insignia img{display:block;margin:auto;width:100%;height:100%;object-fit:contain;object-position:center}
/* El sello de traición: sobre la insignia ajena que has elegido, pequeño y
   centrado abajo, como una medalla que no es tuya. */
.ol-insignia .ol-traitor{position:absolute;left:50%;bottom:7%;width:29%;height:auto;margin:0;transform:translateX(-50%);object-fit:contain;border-radius:100%;box-shadow:0 0 0 .5px var(--traicion);pointer-events:none;filter:drop-shadow(0 2px 5px rgba(0,0,0,.85))}
.ol-insignia .ol-traitor[hidden]{display:none}
.ol-insignia .ol-nombre{max-width:100%;font:600 14px/1.1 ui-serif,Georgia,serif;color:rgba(242,234,221,.7);text-align:center;white-space:nowrap;overflow:visible}
.ol-insignia em{font:600 8px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--oro);font-style:normal}
.ol-insignia.on .ol-chapa{box-shadow:0 0 0 .5px var(--laton),0 0 18px rgba(195,154,82,.3)}
.ol-insignia.on.traidor .ol-chapa{box-shadow:0 0 0 1.5px var(--traicion),0 0 18px rgba(182,74,44,.4)}
.ol-laton{color:var(--laton);font-weight:700}
.ol-frase{margin:0;text-align:center;font-size:13px;line-height:1.45;color:var(--oro)}
.ol-llevas{margin:0;text-align:center;font:600 14px/1.35 ui-sans-serif,system-ui,sans-serif}
.ol-notas-5{display:flex;flex-direction:column;gap:5px}
.ol-notas-5 p{margin:0}
.ol-insignia:disabled{cursor:default;opacity:.2}
.ol-insignia.on:disabled{opacity:1}
/* La tuya se dibuja siempre con el tamaño de una elegida —mismo alto y misma
   base—, pero sin borde: el borde es solo de la que está seleccionada, dorado
   si es la tuya y rojo si es la de otro. Elegir otra no la hace crecer. */
.ol-insignia.propia .ol-chapa{transform:scale(1.12)}
.ol-estancias{position:relative;margin:0;width:100%;border-radius:14px;overflow:visible;border:1px solid var(--oro-suave);background:#0c0a08;container-type:inline-size}
.ol-estancias img{border-radius:14px}
.ol-estancias img{display:block;width:100%;height:auto}
/* El tablero del Olimpo: cada puerta rotulada sobre su arco, como el título de
   una estancia, y las fichas de los semidioses abajo a la izquierda. */
.ol-mapa-titulo{z-index:2}
.ol-mapa-etiqueta{position:absolute;transform:translate(-50%,-50%);padding:1px 6px;border-radius:999px;background:rgba(12,10,8,.9);border:1px solid rgba(230,193,105,.4);font:600 clamp(7px,1.55vw,10px)/1.25 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:#f2d878;white-space:nowrap;pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,.8)}
.ol-mapa-tick{color:#7bbf7b;font-weight:700;letter-spacing:0}
.ol-estancia-tick{color:#7bbf7b;font-weight:700}
/* Los tres círculos de visitas del día, encima del nombre de cada sala. */
.ol-estancias .ol-mapa-visitas{position:absolute;transform:translate(-50%,calc(-100% - 2.8cqi));gap:.44cqi;z-index:3;pointer-events:none}
.ol-estancias .ol-mapa-visitas i{width:4.8cqi;height:4.8cqi;border:.5px dashed rgba(255,255,255,.35);background:rgba(12,10,8,.55)}
.ol-estancias .ol-mapa-visitas i.tiene{border-style:solid;border-color:rgba(255,255,255,.8);background:#0c0a08}
.ol-estancias .ol-mapa-visitas i.letra{font:700 3.04cqi/4.8cqi ui-serif,Georgia,serif;text-align:center;color:rgba(242,234,221,.8)}
.ol-estancias .ol-mapa-visitas img{display:block;width:100%;height:100%;object-fit:contain;border-radius:50%}
/* El precio de las salas que cuestan dracmas: insignia negra sobre la línea
   de arriba del arco, en el centro. */
.ol-mapa-coste{position:absolute;left:50%;top:2.8cqi;transform:translate(-50%,-50%);display:inline-flex;align-items:center;justify-content:center;gap:.5cqi;padding:.45cqi 1.5cqi .45cqi .9cqi;border-radius:999px;background:rgba(12,10,8,.88);border:.5px solid rgba(230,193,105,.55);font:600 clamp(7px,1.55vw,10px)/1.25 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.07em;color:#f2d878;white-space:nowrap;pointer-events:none;z-index:4}
.ol-mapa-coste-num{line-height:1}
.ol-estancias .ol-mapa-coste img{display:block;width:2.8cqi;height:2.8cqi;object-fit:contain;border-radius:0}
.ol-mapa-fichas{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;gap:5px}
.ol-mapa-ficha{position:relative;display:grid;place-items:center;width:43px;height:43px;border-radius:50%;border:.5px solid rgba(255,255,255,.8);background:#0c0a08;box-shadow:0 2px 6px rgba(0,0,0,.6);font:700 10px/1 ui-serif,Georgia,serif;color:rgba(242,234,221,.7)}
.ol-mapa-tu{position:absolute;top:-12px;left:50%;transform:translateX(-50%);font:700 8px/1 -apple-system,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#ffd700;text-shadow:0 1px 2px rgba(0,0,0,.8);white-space:nowrap;z-index:10}
.ol-estancias .ol-mapa-ficha img{display:block;width:100%;height:100%;border-radius:50%}
.ol-mapa-ficha.tuya{border-color:rgba(255,255,255,.8);box-shadow:0 0 0 .5px var(--oro),0 2px 8px rgba(0,0,0,.6)}
/* Las doce salas, elegibles desde la propia lámina: cada arco con su caja
   redondeada y el mismo fondito que el papiro de Hermes. */
.ol-mapa-sala{position:absolute;transform:translateX(-50%);width:16.1%;height:15.25%;border-radius:50% 50% 12% 12%;border:.5px solid rgba(230,193,105,.55);background:linear-gradient(180deg,rgba(58,45,28,.1),rgba(26,21,15,.2));padding:0;cursor:pointer;transition:border-color .15s,background .15s}
.ol-mapa-sala:hover{border-color:rgba(230,193,105,.95)}
.ol-mapa-sala.on{border-color:var(--oro);background:linear-gradient(180deg,rgba(230,193,105,.22),rgba(120,90,40,.28));box-shadow:0 0 0 .5px var(--oro),0 0 16px rgba(230,193,105,.3)}
.ol-mapa-sala:disabled{opacity:1;cursor:default;border-color:rgba(230,193,105,.22);background:linear-gradient(180deg,rgba(58,45,28,.04),rgba(26,21,15,.08))}
.ol-mapa-sala:disabled .ol-mapa-coste{opacity:.7}
.ol-mapa-ficha.tuya::after{content:"tú";position:absolute;left:50%;top:calc(100% + 2px);transform:translateX(-50%);padding:2px 5px;border-radius:999px;background:rgba(0,0,0,.75);border:.5px solid rgba(230,193,105,.5);font:700 9px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#f2d878;white-space:nowrap;pointer-events:none}
.ol-mapa-ficha.tiene-botin{cursor:pointer}
.ol-mapa-ficha.sin-jugar{opacity:.8;filter:grayscale(.6)}
.ol-mapa-ficha.tiene-botin::before{content:attr(data-num);position:absolute;left:50%;bottom:calc(100% + 2px);transform:translateX(-50%);padding:2px 5px;border-radius:999px;background:rgba(0,0,0,.75);border:.5px solid rgba(230,193,105,.5);font:700 9px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#f2d878;white-space:nowrap;pointer-events:none;z-index:2}
@media (max-width:430px){
.ol-mapa-ficha{width:37.8px;height:37.8px}
.ol-mapa-fichas{bottom:calc(22px - 3%)}
.ol-mapa-sep{height:18px}
.ol-mapa-ficha.tiene-botin::before,.ol-mapa-ficha.tuya::after{font-size:8px;padding:1px 4px}
}
.ol-mapa-sep{align-self:center;width:1px;height:20px;background:rgba(230,193,105,.35);margin:0 2px;flex:0 0 auto}
.ol-ficha-modal{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6)}
.ol-ficha-modal[hidden]{display:none}
.ol-ficha-caja{background:#1a1410;border:1px solid rgba(230,193,105,.4);border-radius:12px;padding:16px;max-width:320px;width:90%;display:flex;flex-direction:column;gap:10px;align-items:center}
.ol-ficha-titulo{margin:0;color:#f2d878;font:600 14px/1.2 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif}
.ol-ficha-grid{max-width:280px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:center;gap:7px;grid-template-columns:none}
.ol-ficha-modal .ol-inv-slot{background:#000;width:60px;height:60px;border-radius:9px}
.ol-ficha-modal .ol-inv-slot-img{mix-blend-mode:normal;filter:brightness(1.15)}
.ol-ficha-caja{align-items:center;text-align:center}
.ol-ficha-caja .ol-parar{width:100%;height:55px}
.ol-fragua-modal{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);backdrop-filter:blur(3px)}
.ol-fragua-modal-caja{background:#070503;border:1px solid rgba(242,234,221,.13);border-radius:14px;padding:22px 12px 12px;max-width:380px;width:90%;text-align:center;display:flex;flex-direction:column;gap:8px;position:relative}
.ol-estancias-rejilla{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin-top:8px}
/* R57: con todos los augurios, el Olimpo se queda solo con el mapa y las insignias. */
.ol-estancias.solo-insignias .ol-mapa-etiqueta,.ol-estancias.solo-insignias .ol-mapa-sala,.ol-estancias.solo-insignias .ol-mapa-visitas,.ol-estancias.solo-insignias .ol-prueba-info{display:none}
.ol-h3-estancias{margin-top:20px}
.ol-h3-pistas{padding-bottom:10px;margin-bottom:9px}
.ol-h3-pistas::after{content:'';display:block;width:100%;height:0;padding-bottom:8.13%;background:url('/app/juegos/olimpo/img/ui/long-arrow.png') center/100% 100% no-repeat;opacity:.6;margin-top:10px}
.ol-estancia{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:0;padding:0;overflow:hidden;border-radius:10px;border:1px solid rgba(242,234,221,.16);background:linear-gradient(165deg,rgba(230,193,105,.1),rgba(255,255,255,.02)),var(--panel-ol);color:inherit;text-align:center;cursor:pointer}
.ol-estancia-img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:cover;background:#0c0a08}
.ol-estancia-nombre{display:block;padding:5px 4px;font:600 10px/1.12 ui-serif,Georgia,serif}
.ol-estancia.on{border-color:var(--laton);box-shadow:0 0 0 .5px var(--laton),0 0 14px rgba(195,154,82,.25)}
.ol-estancia:disabled{cursor:default}
.ol-estancia:disabled .ol-estancia-img{opacity:.45;filter:grayscale(.4)}
.ol-estancia-tag{position:absolute;top:5px;right:5px;display:flex;align-items:center;gap:4px;padding:4px 6px 4px 4px;border-radius:999px;background:rgba(14,11,9,.75);border:1px solid var(--oro-suave);font:700 9px/1 ui-monospace,SFMono-Regular,monospace;color:var(--oro);backdrop-filter:blur(4px)}
.ol-estancia-tag.pagada{background:rgba(14,11,9,.5);color:rgba(230,193,105,.7);border-color:rgba(195,154,82,.35)}
.ol-estancia-dep{position:absolute;left:4px;right:4px;bottom:26px;display:flex;flex-wrap:wrap;justify-content:center;gap:3px;pointer-events:none}
/* Sin láminas: cada puerta es un hueco con su nombre y lo que cuesta abrirla. */
.ol-estancia-slot{aspect-ratio:auto;flex-direction:column;align-items:stretch;justify-content:space-between;gap:6px;padding:10px;border:.5px solid rgba(200,200,200,.32);background:rgba(255,255,255,.055)}
.ol-estancia-fila{display:flex;align-items:center;justify-content:space-between;gap:2px;padding-right:18px}
.ol-estancia-slot .ol-estancia-nombre{flex:1;min-width:0;padding:0;min-height:18px;font:600 8px/1.12 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.01em;text-transform:uppercase;text-align:left;white-space:normal;overflow-wrap:break-word}
.ol-estancia-datos{position:absolute;top:10px;right:10px;display:flex;align-items:center;gap:2px;font:700 9px/1 ui-monospace,SFMono-Regular,monospace;color:rgba(230,193,105,.85)}
.ol-estancia-visitas{display:flex;align-items:center;gap:4px}
.ol-estancia-visitas i{display:block;width:18px;height:18px;border-radius:50%;border:.5px dashed rgba(255,255,255,.3)}
/* Cada visita deja su insignia en el círculo: así se ve de un golpe quién ha
   pasado por la sala sin poder entrar en ella. */
.ol-estancia-visitas i.tiene{overflow:hidden;border-style:solid;border-color:rgba(255,255,255,.8);background:#0c0a08}
.ol-estancia-visitas i img{display:block;width:100%;height:100%;object-fit:contain;border-radius:50%}
.ol-estancia-visitas i.letra{font:700 9px/18px ui-serif,Georgia,serif;text-align:center;color:rgba(242,234,221,.75)}
.ol-estancia-num{flex:0 0 auto;font:700 9px/1 ui-monospace,SFMono-Regular,monospace;color:var(--oro)}
.ol-estancia-slot.on{border-color:var(--oro);border-style:solid;background:rgba(230,193,105,.16);box-shadow:0 0 0 .5px var(--oro),0 0 12px rgba(230,193,105,.3)}
.ol-estancia-slot:disabled{opacity:.62}
.ol-estancia-precio{display:flex;align-items:center;justify-content:center;gap:3px;font:700 9px/1 ui-monospace,SFMono-Regular,monospace;letter-spacing:.04em;color:rgba(230,193,105,.75);text-transform:lowercase}
.ol-dep{font:700 8px/1 ui-monospace,SFMono-Regular,monospace;letter-spacing:.02em;padding:3px 4px;border-radius:5px;background:rgba(12,9,7,.82);border:1px solid rgba(195,154,82,.4);color:#e6d8bd}
.ol-dep-tipo{color:var(--oro);border-color:rgba(230,193,105,.6)}
.ol-dep-dracma{display:flex;align-items:center;gap:3px}
.ol-dep-hoy{color:var(--oro);font-weight:800;text-decoration:underline}
.ol-estancia-dracma{width:11px;height:11px;object-fit:contain}
/* La crónica del día, al pie del tablero: quién entró, dónde y qué se llevó. */
.ol-cronica{margin-top:14px;padding:12px;border-radius:12px;border:1px solid var(--oro-suave);background:linear-gradient(180deg,rgba(58,45,28,.35),rgba(20,16,12,.8))}
.ol-cronica .ol-h3-pistas{margin-bottom:20px;padding-bottom:0}
.ol-cronica .ol-h3-pistas::after{display:none}
.ol-cronica-tabs{display:flex;gap:6px;overflow-x:auto;margin:0 0 9px;padding-bottom:2px;scrollbar-width:none}
.ol-cronica-tabs::-webkit-scrollbar{display:none}
.ol-cronica-tab{flex:0 0 auto;padding:6px 11px;border-radius:999px;border:1px solid rgba(230,193,105,.32);background:rgba(0,0,0,.35);color:rgba(242,234,221,.62);font:700 9px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;cursor:pointer}
.ol-cronica-tab.on{border-color:var(--oro);background:var(--oro);color:#191307}
.ol-cronica-lista{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:7px}
.ol-cronica-lista li{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:12px;line-height:1.35;color:rgba(242,234,221,.8)}
.ol-cronica-ins{flex:0 0 auto;width:26px;height:26px;border-radius:50%;overflow:hidden;background:#0c0a08}
.ol-cronica-ins img{display:block;width:100%;height:100%;object-fit:contain}
.ol-cronica-sala{flex:0 0 auto;align-self:center;padding:3px 8px;border-radius:999px;border:1px solid rgba(230,193,105,.45);background:rgba(0,0,0,.35);font:700 9px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#f2d878;white-space:nowrap}
.ol-cronica-texto b{color:#f2eadd;font-weight:600}
.ol-cronica-texto b.ol-cronica-tu{color:var(--oro);font-weight:700}
/* La caja y la llave que se llevó, con su color, al final de la línea. */
.ol-cronica-piezas{display:inline-flex;align-items:center;gap:3px;flex:0 0 auto;margin-left:auto}
.ol-cronica-piezas img{display:block;width:18px;height:18px;object-fit:contain;mix-blend-mode:screen}
/* Debajo de la línea: las recompensas que había en la sala, para llevar la
   pista de las cajas y llaves que quedan. */
.ol-cronica-recompensas{flex-basis:100%;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;padding-left:33px}
.ol-cronica-recompensas-tit{margin-right:4px;font:600 9px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:rgba(230,193,105,.6);align-self:center}
.ol-cronica-recompensas-grande{gap:8px}
.ol-rec-slot.conseguido{border-color:#7fb069;box-shadow:0 0 0 1px rgba(127,176,105,.5)}
.ol-rec-slot.conseguido::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,.35);z-index:1;pointer-events:none}
.ol-conseguido-etiq{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 9px/1 -apple-system,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#7fb069;pointer-events:none;transform:rotate(-12deg);text-shadow:0 0 4px rgba(127,176,105,.6);z-index:2}
/* El nombre griego: la mesa no ve el de la cuenta. */
.ol-apodo{display:flex;flex-direction:column;align-items:center;gap:6px;margin:8px 0 2px}
.ol-apodo-lbl{font:600 9px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:rgba(242,234,221,.55)}
.ol-apodo-sel{min-width:210px;padding:9px 36px 9px 14px;border-radius:10px;border:1px solid var(--oro-suave);background-color:#14100c;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23e6c169' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 13px center;background-size:10px 6px;color:var(--oro);font:600 14px/1.2 ui-serif,Georgia,serif;text-align:center;text-align-last:center;appearance:none;-webkit-appearance:none}
.ol-apodo-sel:disabled{opacity:.5}
.ol-carta{display:flex;gap:10px;padding:11px 12px;border-radius:12px;border:1px solid var(--oro-suave);background:linear-gradient(180deg,rgba(58,45,28,.55),rgba(26,21,15,.9))}
.ol-carta b{display:block;margin-bottom:5px;font:600 10px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--oro)}
.ol-carta p{margin:0;font-size:12.5px;line-height:1.45;color:rgba(242,234,221,.85)}
.ol-dichos-lista{margin:4px 0 0;padding-left:14px;display:flex;flex-direction:column;gap:3px;font-size:12px;line-height:1.35;color:rgba(242,234,221,.75)}
.ol-carta-sello{flex:0 0 auto;width:38px;height:38px;border-radius:50%;overflow:hidden;background:#000;box-shadow:0 0 0 .5px var(--oro-suave)}
.ol-carta-sello img{display:block;width:100%;height:100%;object-fit:contain}
.ol-hojas{position:fixed;left:0;right:0;bottom:calc(76px + env(safe-area-inset-bottom));z-index:39;display:flex;flex-direction:column;gap:8px;max-height:60vh;overflow:auto;padding:0 12px 8px;pointer-events:none}
.ol-hoja{pointer-events:auto}
.ol-hoja[hidden]{display:none}
.ol-hoja{padding:12px;border:1px solid var(--oro-suave);border-radius:14px;background:linear-gradient(180deg,#241f19,#16130f);box-shadow:0 -8px 30px rgba(0,0,0,.5)}
/* La bolsa no es una hoja de la barra: se abre en el centro de la pantalla. */
.ol-hojas:has(.ol-hoja-bolsa:not([hidden])){inset:0;justify-content:center;align-items:center;max-height:none;padding:16px;overflow:auto}
.ol-hojas:has(.ol-hoja-bolsa:not([hidden])) .ol-hoja-bolsa{width:100%;max-width:380px;max-height:calc(100dvh - 32px);overflow:auto}
.ol-hojas:has(.ol-hoja-bolsa:not([hidden]))::before{content:'';position:fixed;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(3px);z-index:-1}
.ol-hoja-bolsa{background:#000;border:1px solid rgba(242,234,221,.13);padding:22px 12px 12px;display:flex;flex-direction:column;gap:5px;position:relative}
.ol-hoja-bolsa .ol-h3-pistas{margin-bottom:0;padding-bottom:0}
.ol-hoja-bolsa .ol-h3-pistas::after{margin-top:13px}
.ol-bolsa-flecha-bot{width:100%;height:0;padding-bottom:8.13%;background:url('/app/juegos/olimpo/img/ui/long-arrow.png') center/100% 100% no-repeat;opacity:.6;transform:scaleY(-1)}
.ol-bolsa-cerrar{position:absolute;top:10px;right:10px;padding:4px 8px;border:0;background:none;color:rgba(242,234,221,.4);font:600 16px/1 ui-monospace,SFMono-Regular,monospace;cursor:pointer;transition:color .15s}
.ol-bolsa-cerrar:hover{color:rgba(242,234,221,.8)}
.ol-bolsa-fija{position:fixed;bottom:calc(80px + 2vh + env(safe-area-inset-bottom));right:12px;z-index:38;width:52px;height:52px;padding:0;border-radius:50%;overflow:hidden;border:1px solid var(--oro-suave);background:#000;box-shadow:0 4px 14px rgba(0,0,0,.55),0 0 12px rgba(230,193,105,.18);cursor:pointer;display:grid;place-items:center}
.ol-bolsa-fija img{display:block;width:80%;height:80%;margin:auto;object-fit:contain}
.ol-bolsa-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
.ol-bolsa-btns{display:flex;gap:8px;margin-top:4px}
.ol-bolsa-btns .ol-parar{flex:1;min-height:52px;font-size:13px}
.ol-bolsa-usar{display:none}
.ol-bolsa-usar .ol-parar{height:70px;min-height:70px;margin-bottom:30px}
.ol:has([data-vista="sala"]:not([hidden])) .ol-bolsa-usar{display:flex}
.ol:has([data-vista="pruebas"]:not([hidden])) .ol-bolsa-usar{display:flex}
.ol:has([data-vista="estancia"]:not([hidden])) .ol-bolsa-usar{display:flex}
.ol-bolsa-grid .ol-inv-slot[data-inv-objeto]{cursor:pointer}
.ol-bolsa-grid .ol-inv-slot[data-inv-objeto].elegido{border-color:var(--oro);box-shadow:0 0 0 1px var(--oro);background:rgba(230,193,105,.1)}
.ol-sala-figura{position:relative;width:100%;aspect-ratio:1/1;overflow:hidden;border-radius:14px;background:#0e0b09;border:1px solid var(--oro-suave);margin:0;isolation:isolate}
.ol-sala-figura .ol-sala-fondo{display:block;width:100%;height:100%;object-fit:cover}
/* La llama va en trama: el negro del PNG desaparece y solo queda el fuego. */
.ol-sala-llama{position:absolute;left:50%;bottom:27.5%;height:34%;width:auto;transform:translateX(-50%);mix-blend-mode:screen;pointer-events:none}
/* El título de la sala va arriba, como el de la lámina del Olimpo, y debajo la
   fogata que toca ese día. */
.ol-sala-figura .ol-escena-titulo,.ol-sala-figura .ol-escena-prueba-tag{z-index:2}
.ol-sala-figura .ol-escena-prueba-tag{color:rgba(255,252,245,.95);background:rgba(0,0,0,.7);text-shadow:0 1px 2px rgba(0,0,0,.65)}
/* Los que están en la sala, encima de la lámina: dos columnas pegadas a los
   lados, apiladas hacia arriba y alternando izquierda-derecha. */
.ol-sala-slots{position:absolute;inset:0;z-index:6;pointer-events:none}
.ol-sala-slot{position:absolute;width:86px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 4px;border-radius:12px;border:.5px solid rgba(230,193,105,.4);background:rgba(12,9,7,.62);backdrop-filter:blur(3px);min-width:0;box-sizing:border-box}
.ol-sala-slot.izq{left:10px}
.ol-sala-slot.der{right:10px}
.ol-sala-slot-vacio{border-style:dashed;opacity:.35;justify-content:center}
.ol-sala-slot-avatar{position:relative;flex:0 0 auto;width:40px;height:40px;border-radius:50%;overflow:visible;background:#0e0b09}
.ol-sala-slot-avatar svg{display:block;width:100%;height:100%}
.ol-sala-slot-info{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center}
.ol-sala-slot-nombre{font:600 9.5px/1.2 ui-sans-serif,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;color:rgba(242,234,221,.9)}
.ol-sala-slot-nombre small{margin-left:3px;font-size:7.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--oro);opacity:.8}
.ol-sala-slot-chip{font:400 9px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ol-sala-slot-chip i{display:inline-block;width:7px;height:7px;border-radius:50%;background:currentColor;margin-right:3px;vertical-align:middle}
.ol-sala-slot-avatar img{display:block;width:100%;height:100%;object-fit:contain}
.ol-sala-slot-tu{position:absolute;top:5px;right:5px;padding:1px 4px;border-radius:5px;background:var(--oro);color:#16120e;font:700 7px/1.3 ui-sans-serif,system-ui,sans-serif;letter-spacing:.06em}
.ol-sala-slot.pendiente{opacity:.7}
.ol-sala-slot.pendiente.ol-sala-slot-robar-on{opacity:.95}
.ol-sala-slots .ol-sala-slot-robar{pointer-events:auto;cursor:pointer}
.ol-sala-slot-robar{border-color:rgba(196,85,63,.6)}
.ol-sala-slots .ol-sala-slot-acusar{pointer-events:auto;cursor:pointer}
.ol-sala-slot-acusar{border-color:rgba(196,85,63,.6);box-shadow:0 0 0 1px rgba(196,85,63,.4)}
.ol-sala-slot-robar-on{background:rgba(196,85,63,.28);border-color:#c4553f}
.ol-sala-slot-robar-marca{font:700 8.5px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.04em;color:#e08a76;text-transform:uppercase;min-height:14px;display:inline-flex;align-items:center;justify-content:center;gap:3px}
.ol-sala-slot-robar-marca-vacio{visibility:hidden}
.ol-sala-slot-espera{font:400 7.5px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:rgba(242,234,221,.55)}
/* La noche: el campamento a pantalla casi completa, sin tapar cabecera ni menú. */
.ol-noche-titulo{margin:0 0 4px;font:700 16px/1.2 ui-serif,Georgia,serif;color:#f2d878;letter-spacing:.04em;text-shadow:0 1px 3px rgba(0,0,0,.8)}
.ol-noche-modal{position:fixed;left:0;right:0;top:0;bottom:var(--noche-abajo,0px);z-index:198;display:grid;place-items:start center;padding:calc(var(--noche-arriba,0px) + 10px) 12px 12px;background:rgba(0,0,0,.92)}
.ol-noche-modal[hidden]{display:none}
.ol-noche-caja{display:flex;flex-direction:column;align-items:stretch;gap:10px;width:100%;max-width:420px;max-height:100%;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.ol-noche-caja::-webkit-scrollbar{display:none}
.ol-noche-caja > .ol-parar{width:100%;height:70px}
.ol-noche-caja > .ol-parar[data-noche-cerrar]{height:60px;min-height:60px;margin-top:20px;margin-bottom:30px}
.ol-noche-caja > .ol-parar[hidden]{display:none}
/* El plano manda: la figura mide justo lo que la lámina y los cuadrados van en un
   velo encima de ella, en % de ese mismo rectángulo. Ni aspect-ratio ni
   object-fit: así ningún navegador puede dejar franjas que descuadren las filas. */
.ol-noche-figura{position:relative;margin:0 auto;width:100%;flex:0 0 auto;min-height:0;border-radius:14px;overflow:hidden;border:1px solid var(--oro-suave);background:#0c0a08}
.ol-noche-figura img{display:block;width:100%;height:auto}
.ol-noche-mapa{position:absolute;inset:0}
.ol-noche-sitio{position:absolute;transform:translate(-50%,-50%);width:12.6%;height:11.6%;padding:0;border-radius:6px;border:.5px solid rgba(255,255,255,.45);background:rgba(0,0,0,.12);cursor:pointer;transition:border-color .15s,background .15s}
.ol-noche-sitio.on{border:1px solid var(--oro);background:rgba(230,193,105,.28);box-shadow:0 0 0 .5px var(--oro),0 0 12px rgba(230,193,105,.35)}
.ol-noche-sitio.visitada{border-color:#ff5a3c;background:rgba(255,72,40,.22);box-shadow:0 0 0 .5px #ff5a3c,0 0 14px rgba(255,72,40,.45)}
.ol-noche-figura.viendo .ol-noche-sitio{pointer-events:none;border-color:rgba(255,255,255,.18);background:transparent}
/* El monstruo: un punto rojo que entra por la puerta y va de caseta en caseta. */
.ol-noche-punto{position:absolute;z-index:3;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:radial-gradient(circle,#ffb08a 0%,#ff4a24 45%,#8d1405 100%);box-shadow:0 0 14px 5px rgba(255,70,35,.6);transition:left .9s ease-in-out,top .9s ease-in-out;pointer-events:none}
.ol-replay-token{position:absolute;z-index:4;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;display:flex;align-items:center;justify-content:center;transition:left .6s ease-in-out,bottom .6s ease-in-out;pointer-events:none}
.ol-replay-token img{width:40px;height:40px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 8px rgba(0,0,0,.5)}
.ol-replay-contador{position:absolute;bottom:-6px;right:-6px;background:#1a1a1a;color:#ffd700;font-size:11px;font-weight:bold;padding:1px 5px;border-radius:8px;border:1px solid #ffd700}
.ol-noche-ladron{position:absolute;border-radius:50%;z-index:999;transition:left 1.5s ease-in-out,top 1.5s ease-in-out,opacity .8s ease}
.ol-noche-conos{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;justify-content:center;align-items:center;pointer-events:none;z-index:4;width:100%;height:100%}
.ol-noche-cono{width:24px !important;height:24px !important;aspect-ratio:1/1;border-radius:50%;object-fit:contain;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.45);margin:0 2px}
.ol-noche-cono-grande{width:30.8px !important;height:30.8px !important}
.ol-noche-cono-pequeno{width:22px !important;height:22px !important}
.ol-noche-conos-grupo{position:relative;display:inline-block;width:100%;height:100%}
.ol-noche-cono-wrap{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
.ol-noche-cono-wrap:nth-child(1){z-index:1}
.ol-noche-cono-wrap:nth-child(2){z-index:2}
.ol-noche-cono-wrap:nth-child(3){z-index:3}
.ol-noche-cono-wrap:nth-child(4){z-index:4}
.ol-noche-cono-wrap:nth-child(5){z-index:5}
.ol-noche-cono-wrap:nth-child(6){z-index:6}
.ol-noche-tu{position:absolute;top:-18px;left:50%;transform:translateX(-50%);z-index:10;font:700 9px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;color:#fff;background:rgba(196,85,63,.9);padding:2px 5px;border-radius:4px;white-space:nowrap;pointer-events:none}.ol-noche-pie{margin:0;text-align:center;font:500 11px/1.35 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.04em;color:rgba(255,214,200,.85)}
.ol-noche-resumen{margin:0;text-align:center;font:500 11px/1.4 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;color:rgba(242,234,221,.72)}
/* El amanecer: la bolsa tal cual, con la misma rejilla y los mismos cuadros que
   la bolsa de verdad, y lo que se han llevado tachado. */
.ol-noche-tit{margin:10px 0 6px;text-align:center;font:600 9px/1 -apple-system,system-ui,sans-serif;letter-spacing:.11em;text-transform:uppercase;color:rgba(242,234,221,.45)}
.ol-noche-resumen .ol-bolsa-grid{max-width:280px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:center;gap:7px;grid-template-columns:none}
.ol-noche-resumen .ol-nota{text-align:center;margin:0}
.ol-noche-resumen .ol-inv-slot.robado{border-style:dashed;border-color:#c4553f;position:relative}
.ol-noche-resumen .ol-inv-slot.robado::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,.5);z-index:1;pointer-events:none}
.ol-noche-resumen .ol-inv-slot.robado .ol-robado-etiq{display:flex !important}
  .ol-noche-resumen .ol-inv-slot.robado-a{border-style:dashed;border-color:#7fb069;position:relative}
  .ol-noche-resumen .ol-inv-slot.robado-a .ol-robado-etiq{display:flex !important}
  .ol-robado-etiq-propio{color:#7fb069 !important;text-shadow:0 0 4px rgba(127,176,105,.6) !important}
.ol-noche-resumen .ol-inv-slot-img{mix-blend-mode:normal;filter:brightness(1.15)}
.ol-noche-resumen .ol-inv-slot{background:#000;width:60px;height:60px}
.ol-noche-slots{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;margin-bottom:10px}
.ol-noche-doscol{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:6px 0}
.ol-noche-col{flex:1 1 0;min-width:120px;display:flex;flex-direction:column;align-items:center}
.ol-noche-nota{text-align:center;margin:8px 0 0;font:500 10px/1.3 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.55)}
.ol-inv-slot{position:relative}
.ol-inv-slot[data-abrir-directo]{cursor:pointer}
.ol-robado-etiq{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 9px/1 -apple-system,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#ff5a3c;pointer-events:none;transform:rotate(-12deg);text-shadow:0 0 4px rgba(255,90,60,.6);z-index:2}
/* El aviso de turno: lo primero del día y hay que cerrarlo. */
.ol-turno-modal{--oro:#e6c169;--oro-suave:rgba(230,193,105,.35);position:fixed;inset:0;z-index:220;display:grid;place-items:center;padding:24px 16px;background:radial-gradient(circle at 50% 28%,rgba(230,193,105,.16),transparent 62%),rgba(6,5,4,.9)}
.ol-turno-modal[hidden]{display:none}
.ol-veredicto-modal{z-index:240}
.ol-veredicto-modal .ol-turno-caja{max-width:380px}
.ol-veredicto-card{margin:10px 0;padding:11px 10px;border-radius:10px;border:1px solid rgba(231,122,90,.45);background:rgba(231,122,90,.08);text-align:center}
.ol-veredicto-card.ol-veredicto-acierto{border-color:rgba(127,176,105,.55);background:rgba(127,176,105,.1)}
.ol-veredicto-card.ol-veredicto-fallo{border-color:rgba(231,122,90,.55);background:rgba(231,122,90,.1)}
.ol-veredicto-card.ol-veredicto-retirada{border-color:rgba(242,234,221,.25);background:rgba(242,234,221,.05)}
.ol-veredicto-tipo{margin:0 0 3px;font:600 8.5px/1 -apple-system,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:rgba(242,234,221,.55)}
.ol-veredicto-res{margin:0 0 5px;font:700 16px/1.1 ui-serif,Georgia,serif;color:#e6c169}
.ol-veredicto-acierto .ol-veredicto-res{color:#9fd18a}
.ol-veredicto-fallo .ol-veredicto-res{color:#ef9a82}
.ol-veredicto-texto{margin:0;font:500 12px/1.45 -apple-system,system-ui,sans-serif;color:#f2eadd}
.ol-veredicto-votos{margin:6px 0 0;font:400 10.5px/1.35 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.55)}
.ol-veredicto-sin{margin:6px 0 0;font:400 11px/1.35 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.65)}
.ol-veredicto-cambio{margin:9px 0 0;padding:8px 6px;border-radius:8px;border:1px solid rgba(242,234,221,.14);background:rgba(0,0,0,.28)}
.ol-veredicto-cambio.gana{border-color:rgba(127,176,105,.5);background:rgba(127,176,105,.12)}
.ol-veredicto-cambio.pierde{border-color:rgba(196,85,63,.55);background:rgba(196,85,63,.13)}
.ol-veredicto-cambio-tit{margin:0 0 6px;font:700 9.5px/1 -apple-system,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:rgba(242,234,221,.7)}
.ol-veredicto-cambio.gana .ol-veredicto-cambio-tit{color:#9fd18a}
.ol-veredicto-cambio.pierde .ol-veredicto-cambio-tit{color:#ef9a82}
.ol-veredicto-piezas{display:flex;flex-wrap:wrap;justify-content:center;gap:7px}
.ol-veredicto-pieza{position:relative;width:50px;height:50px;flex:0 0 auto;border-radius:9px;overflow:hidden;border:1px solid rgba(230,193,105,.35);background:#000;display:grid;place-items:center}
.ol-veredicto-pieza img{display:block;width:88%;height:88%;object-fit:contain;mix-blend-mode:screen}
.ol-veredicto-pieza b{position:absolute;right:3px;bottom:2px;font:700 8px/1 ui-monospace,SFMono-Regular,monospace;color:#f2d878;text-shadow:0 1px 2px #000}
.ol-veredicto-pieza-vacia{font:600 8px/1.1 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.7)}
.ol-veredicto-insignia{display:flex;align-items:center;justify-content:center;gap:7px;margin:8px 0 0;font:600 10px/1.2 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.8)}
.ol-veredicto-insignia img{display:block;width:40px;height:40px;object-fit:contain}
.ol-turno-caja{width:100%;max-width:360px;max-height:calc(100dvh - 48px);overflow:auto;padding:22px 18px 18px;border-radius:16px;border:1px solid var(--oro-suave);background:linear-gradient(170deg,#241e17,#141110);box-shadow:0 24px 60px rgba(0,0,0,.72);text-align:center}
.ol-turno-kicker{margin:0 0 6px;font:600 9px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:rgba(242,234,221,.55)}
.ol-turno-tit{margin:0 0 14px;font:600 26px/1.05 ui-serif,Georgia,serif;color:var(--oro)}
.ol-turno-pasos{display:flex;flex-direction:column;gap:8px;margin:0 0 16px;padding:0;list-style:none;text-align:left}
.ol-turno-pasos li{display:flex;gap:9px;align-items:flex-start;font:500 12px/1.35 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;color:rgba(242,234,221,.86)}
.ol-turno-pasos b{flex:0 0 auto;display:grid;place-items:center;width:18px;height:18px;margin-top:1px;border-radius:50%;border:1px solid var(--oro-suave);color:var(--oro);font:700 9px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif}
.ol-turno-empezar{width:100%;height:48px;margin-top:10px}
/* La guía del turno: las dos salas, la sala del dios y la noche. */
.ol-guia{display:flex;gap:5px;margin:0;width:100%}
.ol-guia:not(.ol-guia-fases) .ol-guia-paso{flex:1 1 0;min-width:0}
.ol-guia-paso{flex:0 1 auto;display:flex;align-items:center;justify-content:center;gap:5px;padding:8px 10px;border-radius:9px;border:1px solid rgba(242,234,221,.14);background:rgba(255,255,255,.02);color:rgba(242,234,221,.5);font:600 9px/1.12 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.05em;text-transform:uppercase;text-align:center}
.ol-guia-paso-txt{display:flex;flex-direction:column;align-items:center;gap:2px;line-height:1.05}
.ol-guia-paso-sub{font:500 8px/1.05 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.04em;opacity:.85;text-transform:none}
.ol-guia-paso i{display:grid;place-items:center;flex:0 0 auto;width:14px;height:14px;border-radius:50%;border:1px solid currentColor;font:700 8px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;font-style:normal}
.ol-guia-paso.hecho{color:rgba(230,193,105,.62);border-color:rgba(230,193,105,.26)}
.ol-guia-paso.hecho i{background:rgba(230,193,105,.18);border-color:rgba(230,193,105,.7);color:#e6c169}
.ol-guia-paso.ahora{color:#16120e;background:linear-gradient(135deg,#c39a52,#e6c169);border-color:transparent;box-shadow:0 0 12px rgba(230,193,105,.22)}
/* Stepper de arriba: 3 fases ancho completo. */
.ol-guia-fases{width:100%}
.ol-guia-fases .ol-guia-paso:nth-child(1){flex:1 1 0;min-width:0;padding:10px 6px}
.ol-guia-fases .ol-guia-paso:nth-child(2){flex:2 1 0;min-width:0;padding:10px 6px}
.ol-guia-fases .ol-guia-paso:nth-child(3){flex:1 1 0;min-width:0;padding:10px 6px}
.ol-guia-fases .ol-guia-paso{justify-content:center;gap:8px;text-align:left}
.ol-guia-fases .ol-guia-paso-txt{align-items:flex-start;text-align:left}
.ol-guia-fases .ol-guia-paso-txt{font-size:10px}
.ol-guia-fases .ol-guia-paso-sub{font-size:9px}
.ol-guia-panteon{display:inline-flex;align-items:center;white-space:nowrap}
@media (max-width:430px){
.ol-guia-panteon{flex-direction:column;align-items:flex-start;white-space:normal;gap:2px}
.ol-guia-panteon-punto{display:none}
}
/* Stepper de semidioses: icono y textos centrados, como Acciones libres y Noche. */
.ol-guia-semidioses .ol-guia-paso{justify-content:center;gap:8px;text-align:center}
.ol-guia-semidioses .ol-guia-paso-txt{align-items:center;text-align:center}
.ol-guia-compacta .ol-guia-paso{padding:5px 7px;font-size:8px;gap:4px}
.ol-guia-compacta .ol-guia-paso i{width:12px;height:12px;font-size:7px}
.ol-guia-compacta .ol-guia-paso-sub{font-size:7px}
.ol-hoy-tienes{margin:8px 0 0;padding:8px 10px;border:1px solid rgba(230,193,105,.28);border-radius:9px;background:rgba(230,193,105,.06)}
.ol-hoy-tienes-tit{margin:0 0 4px;font:700 9px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#e6c169}
.ol-hoy-tienes ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:3px;font:500 11px/1.35 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;color:rgba(242,234,221,.9);text-align:left}
.ol-hoy-tienes li{position:relative;padding-left:11px}
.ol-hoy-tienes li::before{content:"◆";position:absolute;left:0;top:0;font-size:7px;line-height:1.8;color:#e6c169}
/* La noche va en su sitio, debajo del cuadro de la sala. */
.ol [data-noche-abrir]{margin-top:4px}
.ol-sala-slot-estado.listo{color:#7bbf7b}
.ol-sala-acciones{display:flex;flex-direction:column;gap:10px;margin-top:16px}
.ol-sala-accion{padding:12px;border:1px solid var(--oro-suave);border-radius:12px;background:linear-gradient(165deg,rgba(230,193,105,.06),rgba(0,0,0,0) 70%),#181410}
.ol-sala-accion-titulo{font:700 10px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--oro);margin-bottom:8px}
.ol-sala-pistas{display:flex;flex-direction:column;gap:5px}
.ol-sala-pista{display:flex;align-items:flex-start;gap:8px;padding:7px 9px;border-radius:8px;border:1px solid rgba(242,234,221,.1);background:none;color:rgba(242,234,221,.75);font:400 11px/1.35 ui-sans-serif,system-ui,sans-serif;text-align:left;cursor:pointer;width:100%}
.ol-sala-pista b{color:var(--oro);font-variant-numeric:tabular-nums;flex:0 0 auto}
.ol-sala-pista.on{border-color:var(--laton);background:rgba(195,154,82,.12);color:#f2eadd}
.ol-sala-pista-vacia{padding:7px 9px;border-radius:8px;border:1px dashed rgba(242,234,221,.18);font:400 10px/1.3 ui-sans-serif,system-ui,sans-serif;color:rgba(242,234,221,.4);cursor:pointer;width:100%;background:none;text-align:left}
.ol-sala-pista-vacia.on{border-color:var(--laton);color:rgba(242,234,221,.75)}
.ol-sala-escondite-ph{padding:8px 10px;border-radius:8px;border:1px dashed rgba(242,234,221,.14);font:400 10px/1.35 ui-sans-serif,system-ui,sans-serif;color:rgba(242,234,221,.35);text-align:center}
.ol-sala-objetos{display:flex;gap:7px;flex-wrap:wrap;margin-top:4px}
.ol-sala-objeto{padding:5px 10px;border-radius:999px;border:1px solid var(--oro-suave);background:rgba(230,193,105,.07);color:var(--oro);font:600 10px/1 ui-sans-serif,system-ui,sans-serif;cursor:pointer}
.ol-sala-objeto.on{background:rgba(230,193,105,.2);box-shadow:0 0 0 1px var(--laton)}
.ol-sala-confirmar{margin-top:6px;width:100%;padding:13px;border-radius:11px;border:0;background:linear-gradient(135deg,#c39a52,#e6c169);color:#0e0b09;font:700 13px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.03em;cursor:pointer}
.ol-sala-confirmar:disabled{opacity:.35;cursor:default}
.ol-cabana-subnav{position:fixed;bottom:0;left:0;right:0;z-index:199;display:grid;grid-template-columns:1fr 1fr auto 1fr 1fr;background:rgba(14,11,9,.97);backdrop-filter:blur(8px);padding:0 8px calc(6px + 48px + env(safe-area-inset-bottom));border-top:1px solid rgba(242,234,221,.1)}
.ol-cabana-subnav-centro{width:calc(58px + 12px);pointer-events:none}
.ol-cabana-tab{padding:10px 4px 10px;border:0;background:none;color:rgba(242,234,221,.4);font:600 9.5px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;cursor:pointer;border-top:2px solid transparent;transition:color .15s,border-color .15s}
.ol-cabana-tab.on{color:var(--oro);border-top-color:var(--laton)}
.ol-cabana-tab-cuenta{display:inline-flex;align-items:center;justify-content:center;min-width:14px;height:14px;padding:0 3px;border-radius:999px;background:rgba(230,193,105,.2);color:var(--oro);font:700 8px/1 ui-monospace,SFMono-Regular,monospace;margin-left:4px;vertical-align:middle}
.ol-cabana-panel{padding-top:14px;display:flex;flex-direction:column;gap:0}
.ol-cabana-panel[hidden]{display:none}
.ol-pista-origen{align-self:flex-start;padding:2px 5px;border-radius:4px;font:600 9px/1.2 ui-sans-serif,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;border:1px solid rgba(242,234,221,.14);color:rgba(242,234,221,.4)}
.ol-pista-origen.cofre{color:var(--laton);border-color:rgba(195,154,82,.3);background:rgba(195,154,82,.07)}
.ol-pista-origen.sala{color:#7bbf7b;border-color:rgba(123,191,123,.3);background:rgba(123,191,123,.07)}
.ol-pista-origen.padre{color:var(--oro);border-color:rgba(230,193,105,.4);background:rgba(230,193,105,.1)}
.ol-pista-origen.recompensas{color:#8fc7e8;border-color:rgba(143,199,232,.35);background:rgba(143,199,232,.08)}
.ol-pista-filtros{display:flex;gap:5px;flex-wrap:wrap}
.ol-pista-filtro{padding:5px 11px;border-radius:999px;border:1px solid rgba(242,234,221,.18);background:none;color:rgba(242,234,221,.5);font:600 9.5px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;transition:color .15s,border-color .15s,background .15s}
.ol-pista-filtro.on{border-color:var(--laton);background:rgba(195,154,82,.12);color:var(--oro)}
.ol-inv-secciones{display:flex;flex-direction:column;gap:18px}
.ol-inv-seccion{display:flex;flex-direction:column;gap:9px}
.ol-inv-label{display:block;font:600 10px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:rgba(242,234,221,.45);text-align:center;padding-bottom:8px;border-bottom:1px solid rgba(242,234,221,.13)}
.ol-inv-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
.ol-inv-slot{position:relative;aspect-ratio:1;border-radius:9px;border:1px solid rgba(242,234,221,.12);background:rgba(255,255,255,.02);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:5px;transition:border-color .15s,background .15s}
.ol-inv-slot.vacio{border-style:dashed;opacity:.35}
.ol-inv-slot.usado{opacity:.7;filter:grayscale(.3)}
.ol-inv-slot.dup{border-color:rgba(230,193,105,.5)}
.ol-inv-slot.sel{border-color:var(--oro);background:rgba(230,193,105,.12)}
.ol-inv-slot-fragua{position:absolute;top:5px;left:5px;padding:1px 4px;border-radius:999px;background:rgba(0,0,0,.75);border:.5px solid rgba(230,193,105,.5);font:700 7px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#f2d878;white-space:nowrap;cursor:pointer;z-index:2}
.ol-arcon-abrir{display:block;width:100%;margin-bottom:14px;padding:9px 0;border:1px solid rgba(242,234,221,.18);border-radius:10px;background:none;color:rgba(242,234,221,.6);font:600 11px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;transition:border-color .15s,color .15s}
.ol-arcon-abrir:hover,.ol-arcon-abrir.on{border-color:var(--laton);color:var(--laton)}
.ol-arcon-abrir.on{background:rgba(195,154,82,.08)}
.modo-apertura [data-inv-cofre]:not(.vacio):not(.usado),.modo-apertura [data-inv-llave]:not(.vacio):not(.usado){cursor:pointer;border-color:rgba(230,193,105,.4)}
.modo-apertura .ol-inv-slot.usado{cursor:default}
.modo-apertura [data-inv-cofre]:not(.vacio):hover,.modo-apertura [data-inv-llave]:not(.vacio):hover{border-color:var(--oro);background:rgba(230,193,105,.08)}
.modo-apertura [data-inv-cofre].elegido{border-color:var(--oro);background:rgba(230,193,105,.15);box-shadow:0 0 0 1px var(--oro)}
.ol-arcon-modal{position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.7);backdrop-filter:blur(4px)}
.ol-arcon-modal[hidden]{display:none}
.ol-arcon-modal-caja{background:#1a1510;border:1px solid rgba(230,193,105,.3);border-radius:16px;padding:28px 24px;max-width:320px;width:100%;display:flex;flex-direction:column;gap:16px;align-items:center;text-align:center}
.ol-arcon-modal-titulo{font:700 13px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--oro)}
.ol-arcon-modal-cuerpo{font:400 14px/1.5 ui-sans-serif,system-ui,sans-serif;color:rgba(242,234,221,.85)}
.ol-arcon-modal-cerrar,.ol-prueba-mini-cerrar{padding:9px 24px;border:1px solid rgba(242,234,221,.2);border-radius:8px;background:none;color:rgba(242,234,221,.7);font:600 11px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
.ol-arcon-modal-cerrar:hover,.ol-prueba-mini-cerrar:hover{border-color:var(--laton);color:var(--laton)}
@keyframes ol-nope{0%,100%{transform:translateX(0)}20%{transform:translateX(-5px)}40%{transform:translateX(5px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}
.ol-inv-slot-nope{animation:ol-nope .35s ease;border-color:var(--traicion)!important}
.ol-inv-slot-ico{font-size:22px;line-height:1}
.ol-inv-slot-img{flex:1 1 auto;min-height:0;height:0;width:100%;object-fit:contain;mix-blend-mode:screen}
.ol-inv-slot-num{font:700 10px/1 ui-sans-serif,system-ui,sans-serif;color:var(--oro)}
.ol-inv-slot-num-esq{position:absolute;top:5px;right:5px;padding:1px 4px;border-radius:999px;background:rgba(0,0,0,.75);border:.5px solid rgba(230,193,105,.5);font:700 9px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.08em;color:#f2d878;white-space:nowrap;z-index:2}
.ol-inv-slot-cuenta{position:absolute;top:4px;right:4px;min-width:18px;height:18px;padding:0 4px;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;background:rgba(0,0,0,.82);border:1px solid rgba(230,193,105,.65);font:700 10px/1 -apple-system,system-ui,"Segoe UI",Roboto,Arial,sans-serif;color:#f2d878;z-index:3}
.ol-pista-fila{display:grid;grid-template-columns:auto 1fr 28px;grid-template-rows:auto auto;column-gap:10px;row-gap:4px;padding:10px 0;border-bottom:1px solid rgba(242,234,221,.13);align-items:center}
.ol-pista-fila:last-child{border-bottom:0}
.ol-pista-num{font:700 11px/1 ui-monospace,SFMono-Regular,monospace;color:rgba(242,234,221,.3);grid-column:1;grid-row:1;white-space:nowrap}
.ol-pista-fila.tiene .ol-pista-num{color:var(--laton)}
.ol-pista-cuerpo{display:contents}
.ol-pista-origen{grid-column:2;grid-row:1;align-self:center;justify-self:start}
.ol-pista-texto{font:400 13px/1.3 ui-sans-serif,system-ui,sans-serif;color:rgba(242,234,221,.85);grid-column:1/3;grid-row:2;align-self:start}
.ol-pista-fila.vacia .ol-pista-texto{color:rgba(242,234,221,.2);grid-row:1;grid-column:2}
.ol-pista-tachar{padding:0;border:0;background:none;color:rgba(242,234,221,.2);font:600 18px/1 ui-monospace,SFMono-Regular,monospace;cursor:pointer;text-align:center;transition:color .15s;grid-column:3;grid-row:1/3;align-self:center}
.ol-pista-tachar:hover{color:rgba(242,234,221,.6)}
.ol-pista-fila.tachada .ol-pista-texto{text-decoration:line-through;color:rgba(242,234,221,.2)}
.ol-pista-fila.tachada .ol-pista-num{color:rgba(242,234,221,.18)}
.ol-pista-fila.tachada .ol-pista-tachar{color:var(--laton)}
.ol-sospecha{display:grid;grid-template-columns:20% 1fr;gap:0 10px;padding:12px;border:1px solid rgba(242,234,221,.1);border-radius:12px;background:#0f0b08;margin-bottom:10px}
.ol-sospecha:last-child{margin-bottom:0}
.ol-sospecha-izq{display:flex;flex-direction:column;align-items:center;gap:3px}
.ol-sospecha-nombre{font:600 10px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:0;text-transform:uppercase;color:rgba(242,234,221,.45);text-align:center;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-bottom:4px}
.ol-sospecha-farol-chapa{width:68%;margin:0 auto;aspect-ratio:1;border-radius:50%;background:#000;overflow:hidden;border:1.5px solid rgba(242,234,221,.15)}
.ol-sospecha-farol-chapa img{display:block;width:100%;height:100%;object-fit:contain}
.ol-sospecha-farol-chapa.vacio{opacity:.18}
.ol-sospecha-veredicto{font:600 8px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:transparent;text-align:center;min-height:8px}
.ol-sospecha.miente .ol-sospecha-veredicto{color:#c0392b}
.ol-sospecha.verdad .ol-sospecha-veredicto{color:var(--oro)}
/* Aviso dentro del slot: la apuesta de ese semidiós ya está hecha hoy. */
.ol-sospecha-hecha{position:absolute;right:0;top:0;font:600 8px/1.15 ui-sans-serif,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:rgba(230,193,105,.8);text-align:right;white-space:nowrap}
.ol-sospecha-titulo{font:600 10px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:rgba(242,234,221,.45);display:block;text-align:center}
.ol-sospecha-insignias{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));column-gap:0;row-gap:7px;border-left:1px solid rgba(242,234,221,.12);padding-left:6px;align-content:start}
.ol-sospecha-ins{display:flex;flex-direction:column;align-items:center;gap:3px;padding:0 3.5px;border:0;background:none;cursor:pointer}
.ol-sospecha-ins-chapa{position:relative;width:100%;aspect-ratio:1;border-radius:50%;background:#000;overflow:hidden;border:1.5px solid transparent;transition:border-color .15s,opacity .15s}
.ol-sospecha-ins-chapa img{display:block;width:100%;height:100%;object-fit:contain}
.ol-sospecha-ins.on .ol-sospecha-ins-chapa{border-color:var(--oro)}
.ol-sospecha-insignias:has(.ol-sospecha-ins.on) .ol-sospecha-ins:not(.on) .ol-sospecha-ins-chapa{opacity:.45}
.ol-sospecha-ins-nom{font:600 8px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.04em;color:rgba(242,234,221,.4);text-align:center;text-transform:uppercase}
.ol-sospecha-ins.on .ol-sospecha-ins-nom{color:var(--oro)}
/* Tabla de la matriz */
.ol-matriz{width:100%;border-collapse:collapse;font-size:10px;table-layout:fixed}
.ol-matriz th,.ol-matriz td{padding:4px 2px;text-align:center;border:1px solid rgba(242,234,221,.1)}
.ol-matriz th{font:600 8.5px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:rgba(242,234,221,.4);background:#0c0a08;vertical-align:bottom;height:60px}
.ol-matriz th:first-child{text-align:center;width:28px;padding:2px;vertical-align:middle;height:auto}
.ol-matriz-th-rot{writing-mode:vertical-rl;transform:rotate(180deg);display:inline-block;white-space:nowrap;padding-bottom:4px}
.ol-matriz th.ol-matriz-th-altar{padding:4px 3px;height:auto;vertical-align:middle}
.ol-matriz-th-altar-img{display:block;width:100%;max-width:64px;height:auto;margin:0 auto;border-radius:4px}
.ol-matriz td:first-child{text-align:center;font:600 8px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:rgba(242,234,221,.4);padding:3px 2px;background:#0c0a08}
.ol-matriz-td-rot{writing-mode:vertical-rl;transform:rotate(180deg);display:inline-block;white-space:nowrap}
.ol-matriz-celda{display:block;width:100%;background:none;border:0;padding:3px 1px;color:rgba(242,234,221,.85);font:400 10px/1.2 ui-sans-serif,system-ui,sans-serif;cursor:pointer;border-radius:4px;transition:background .15s;text-align:center;min-height:22px}
.ol-matriz-celda:empty::after{content:"—";color:rgba(242,234,221,.18)}
.ol-matriz-celda.on{background:rgba(195,154,82,.15);color:var(--oro)}
.ol-catalogo{display:flex;flex-direction:column;gap:13px;margin-top:18px;padding-top:15px;border-top:1px solid rgba(242,234,221,.1);text-align:center}
.ol-cat-grupo{display:flex;flex-direction:column;gap:7px}
.ol-cat-tit{display:flex;align-items:baseline;justify-content:center;gap:5px;margin:0;font:600 9.5px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--oro);opacity:.85}
.ol-cat-tit small{font:400 9px/1 ui-monospace,SFMono-Regular,monospace;letter-spacing:0;color:rgba(242,234,221,.3)}
.ol-cat-lista{display:flex;flex-wrap:wrap;justify-content:center;gap:5px}
.ol-cat-valor{padding:5px 9px;border-radius:999px;border:1px solid rgba(242,234,221,.13);background:rgba(255,255,255,.02);color:rgba(242,234,221,.72);font:400 10.5px/1 ui-sans-serif,system-ui,sans-serif;white-space:nowrap}
.ol-noche-overlay{position:fixed;inset:0;z-index:200;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;opacity:0;transition:opacity .6s ease;pointer-events:none}
.ol-noche-overlay.visible{opacity:1;pointer-events:auto}
.ol-noche-titulo{font:700 10px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:rgba(242,234,221,.35);text-align:center}
.ol-noche-plano-wrap{position:relative;width:100%;max-width:360px}
.ol-noche-plano{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(4,minmax(0,1fr));gap:7px;padding:10px;border-radius:16px;background:#060402;aspect-ratio:1}
.ol-noche-caseta{position:relative;display:flex;align-items:center;justify-content:center;border-radius:8px;border:1px solid rgba(242,234,221,.1);background:#0e0b08;font:600 8.5px/1.2 ui-sans-serif,system-ui,sans-serif;color:rgba(242,234,221,.3);text-align:center;padding:3px;overflow:hidden;transition:border-color .4s,background .4s,color .4s}
.ol-noche-caseta.visitada{border-color:rgba(196,85,63,.7);background:rgba(196,85,63,.12);color:rgba(242,234,221,.6)}
.ol-noche-caseta.victima::after{content:"";position:absolute;inset:0;background:radial-gradient(circle,rgba(196,85,63,.5) 0%,transparent 70%);animation:ol-pulso-noche .8s ease-out forwards}
@keyframes ol-pulso-noche{0%{opacity:1}100%{opacity:0}}
.ol-noche-patio{display:flex;align-items:center;justify-content:center;border-radius:8px;border:1px dashed rgba(242,234,221,.07);font:600 7px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:rgba(242,234,221,.15)}
.ol-noche-actor{position:absolute;width:32px;height:32px;border-radius:50%;margin-left:-16px;margin-top:-16px;transition:left .65s cubic-bezier(.4,0,.2,1),top .65s cubic-bezier(.4,0,.2,1);pointer-events:none;z-index:10;display:flex;align-items:center;justify-content:center}
.ol-noche-actor-monstruo{background:radial-gradient(circle,rgba(196,85,63,.95) 25%,rgba(196,85,63,0) 100%);box-shadow:0 0 16px rgba(196,85,63,.9),0 0 40px rgba(196,85,63,.4),0 0 60px rgba(196,85,63,.2)}
.ol-noche-actor-ladron{background:radial-gradient(circle,rgba(140,110,220,.95) 25%,rgba(140,110,220,0) 100%);box-shadow:0 0 16px rgba(140,110,220,.9),0 0 40px rgba(140,110,220,.4)}
.ol-noche-pie{font:400 11px/1.5 ui-serif,Georgia,serif;color:rgba(242,234,221,.6);text-align:center;min-height:2.2em;max-width:300px}
.ol-noche-pie b{color:rgba(242,234,221,.9)}
.ol-noche-saltar{padding:8px 22px;border-radius:999px;border:1px solid rgba(242,234,221,.18);background:none;color:rgba(242,234,221,.4);font:400 11px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;transition:color .2s,border-color .2s}
.ol-noche-saltar:hover{color:rgba(242,234,221,.75);border-color:rgba(242,234,221,.4)}
body.ol-noche-abierta .barra{pointer-events:none;opacity:.35;transition:opacity .4s}
body.ol-noche-abierta .ol-menu{pointer-events:none;opacity:.35;transition:opacity .4s}
.ol-menu{position:fixed;left:0;right:0;bottom:0;z-index:201;display:grid;grid-template-columns:1fr 1fr auto 1fr 1fr;align-items:center;padding:6px 8px calc(6px + env(safe-area-inset-bottom));background:linear-gradient(180deg,rgba(30,26,20,.97),rgba(14,11,9,.99));backdrop-filter:blur(10px)}
.ol-menu.ol-menu-recta{grid-template-columns:1fr auto 1fr;padding-top:12px}
.ol-menu::before{content:"";position:absolute;left:0;right:0;top:-17px;height:35px;background:url("/app/juegos/olimpo/img/ui/sep.png") center / 100% 100% no-repeat;clip-path:inset(0 0 18px 0);opacity:.95;pointer-events:none}
.ol-menu-btn{padding:7px 2px;border:0;background:none;color:rgba(242,234,221,.4);font:600 9.5px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;text-align:center;cursor:pointer}
.ol-menu-btn.abierta{color:var(--oro)}
.ol-menu-btn[disabled]{opacity:.25;cursor:default;pointer-events:none}
/* La insignia no se apaga cuando está bloqueada: se deja a color y solo deja
   de responder al clic (dentro de una sala el menú está apagado). */
.ol-menu-centro[disabled]{cursor:default;pointer-events:none}
.ol-menu-centro{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;margin-top:-28px;padding:0 6px;border:0;background:none;color:inherit;cursor:pointer}
.ol-menu-centro.abierta .ol-menu-insignia{box-shadow:0 0 0 1px var(--laton),0 6px 18px rgba(0,0,0,.65),0 0 18px rgba(195,154,82,.35)}
.ol-menu-insignia{display:block;width:58px;height:58px;border-radius:50%;overflow:hidden;background:#000;box-shadow:0 0 0 .5px var(--oro-suave),0 6px 18px rgba(0,0,0,.65),0 0 16px rgba(230,193,105,.2)}
.ol-menu-insignia img{display:block;width:100%;height:100%;object-fit:contain}
.ol-plano{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(4,minmax(0,1fr));gap:6px;padding:10px;border-radius:13px;border:1px solid var(--oro-suave);background:radial-gradient(120% 120% at 50% 50%,rgba(230,193,105,.08),transparent 65%),#100d0a;aspect-ratio:1}
.ol-patio{display:flex;align-items:center;justify-content:center;border-radius:10px;border:1px dashed rgba(242,234,221,.18);background:repeating-linear-gradient(45deg,rgba(255,255,255,.02) 0 6px,transparent 6px 12px);font:600 9.5px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:rgba(242,234,221,.35)}
.ol-caseta{position:relative;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;padding:6px 7px;border-radius:10px;border:1px solid rgba(242,234,221,.14);background:linear-gradient(165deg,rgba(230,193,105,.08),rgba(255,255,255,.02) 60%),#181410;color:inherit;font:600 10px/1.2 ui-sans-serif,system-ui,sans-serif;text-align:left;cursor:pointer;min-width:0;overflow:hidden}
.ol-caseta span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.ol-caseta:disabled{cursor:default;opacity:.55}
.ol-caseta.mia{border-color:var(--oro);box-shadow:0 0 0 1px var(--oro-suave) inset;opacity:1}
.ol-caseta.visitada{border-color:#c4553f;background:linear-gradient(165deg,rgba(196,85,63,.3),rgba(255,255,255,.02) 60%),#181410}
.ol-caseta.a-la-vista:not(.visitada){border-color:rgba(196,85,63,.55)}
.ol-caseta-ojo{font-size:8.5px;letter-spacing:.06em;text-transform:uppercase;color:#e08a76}
`;

/* Cada dios con su color, para que dos faroles no se confundan de un vistazo. */
const COLOR_DIOS = {
  Zeus: "#e6c169",
  Atenea: "#9ec6e0",
  Ares: "#c4553f",
  Afrodita: "#c98a9a",
  Hades: "#9a8fb0",
};

function romano(n) {
  const v = [[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];
  let r = "";
  for (const [val, sym] of v) { while (n >= val) { r += sym; n -= val; } }
  return r;
}

function colorDe(dios) {
  return COLOR_DIOS[dios] ?? "var(--oro)";
}

/* Bronce rojizo: el color de llevar una insignia que no es la de tu padre. */
const BRONCE_TRAIDOR = "#b64a2c";
/* El mismo tono vive en la CSS como --traicion, para el aro de la insignia. */

function esTraidor(linaje, dios) {
  return Boolean(linaje && dios && dios !== linaje);
}

/* Selección local de la insignia antes de encenderla: no es verdad de partida,
   solo el cap que se está mirando. El motor sigue siendo quien enciende. */
let eleccionFarol = { quien: null, dios: null };
let estanciasElegidas = { quien: null, salas: [] };
/* La caseta elegida para dormir esta noche, mientras se mira el campamento. */
let casetaNoche = null;
/* El mapa abierto para elegir caseta no se cierra cuando la mesa repinta. */
let nocheAbierta = false;
/* El amanecer (noche del día anterior) está abierto hasta que el usuario lo
cierra: no se esconde con un repintado ni con el cambio de turno. */
let amanecerAbierto = false;
let amanecerAnimado = false;
/* Dos salas por día: la segunda que se elige se apunta y el tablero entra solo
   en ella al cerrar la primera. */
let pruebaPendiente = null;
/* Firma de la prueba que está montada ahora mismo. Mientras no cambie, las
   jugadas de otros jugadores no repintan la prueba: reiniciarían su cuenta
   atrás. */
let pruebaMontada = null;
function clavePrueba(privada) {
  const p = privada ?? {};
  if (p.reto) return `reto:${p.reto.sala ?? ""}:${p.reto.nombre ?? ""}`;
  if (p.eco) return `eco:${p.eco.sala ?? ""}:${JSON.stringify(p.eco.secuencia ?? [])}`;
  if (p.peso) return `peso:${p.peso.sala ?? ""}:${(p.peso.rondas ?? []).map((r) => r?.meta ?? "").join(",")}`;
  if (p.saqueo) return `saqueo:${p.saqueo.sala ?? ""}`;
  if (p.balanza) return `balanza:${p.balanza.sala ?? ""}`;
  return null;
}
/* La app pregunta esto antes de repintar: si sigo dentro de la misma prueba,
   que no me quite la pantalla de debajo de los dedos. */
export function frenaRepintado(vista) {
  const clave = clavePrueba(vista?.privada);
  return !!(pruebaMontada && clave && clave === pruebaMontada);
}
/* Firma de la última recompensa animada: el modal se repinta entero con cada
   jugada y, sin esto, las bolsas se fundían una y otra vez. */
let recompensaVista = null;
let pruebaAbierta = false;
/* Al guardar la recompensa se entra en la segunda sala elegida, si la hay. */
let segundaTrasRecompensa = null;
let autoContinuarTimer = null;
/* Sala cerrada a la que se entra en cuanto llegue su llave: así «Realizar
   pruebas» abre la sala con un solo toque aunque haya que comprarla. */
let compraPendiente = null;
/* Día al que pertenecen las salas marcadas: al amanecer se sueltan. */
let diaElegidas = null;

let salaEleccion = { quien: null, pista: null, sinPista: false };
let sospechas = {}; // jugadorId → dios sospechado (solo local, no viaja al servidor)
let pistaFiltro = "todos";
let cabanaPanelActivo = "sospechas";
let matrizDeduccion = {}; // "altar:categoria" → valor deducido (solo local)
let pistasTachadas = new Set(); // números de pistas marcadas como usadas (solo local)
let semillaMatrizActual = null;
let matrizSyncExterno = null; // envía la matriz al servidor (persistencia por jugador)
function cargarMatrizSiCambia(semilla) {
  if (semilla === semillaMatrizActual) return;
  semillaMatrizActual = semilla;
  matrizDeduccion = {};
  pistasTachadas = new Set();
  if (!semilla) return;
  try {
    const raw = localStorage.getItem(`olimpo-matriz.${semilla}`);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && data.ded && typeof data.ded === "object") matrizDeduccion = data.ded;
      if (data && Array.isArray(data.tach)) pistasTachadas = new Set(data.tach);
    }
  } catch (e) {}
}
function guardarMatriz() {
  if (!semillaMatrizActual) return;
  try {
    localStorage.setItem(`olimpo-matriz.${semillaMatrizActual}`, JSON.stringify({
      ded: matrizDeduccion,
      tach: [...pistasTachadas],
    }));
  } catch (e) {}
  try { matrizSyncExterno?.({ ded: matrizDeduccion, tach: [...pistasTachadas] }); } catch (e) {}
}
let nocheAnimada = null; // "dia-N" para no repetir la animación
/* Día, fase y si tu día se ha acabado: al cambiar, la pantalla vuelve a la
   sala de tu dios, que es donde se elige la caseta. */
let momentoVista = null;
/* La crónica va por días: el tab abierto vive fuera del pintado y vuelve al día
   de la partida en cuanto cambia la jornada. */
let cronicaElegida = null;
let cronicaDiaVisto = null;
/* La tira del turno avisa una vez por jornada de que empieza el día y de que
   te toca a ti. */
let tiraDia = null;
let tiraTurno = null;
/* El aviso se repinta con la tira en cada jugada: se guarda su texto y hasta
   cuándo vive, en vez de un temporizador que se llevaría el repintado. */
let tiraAviso = "";
let tiraHasta = 0;
/* El campamento de noche (la página del plano con las casetas) todavía no es la
   página que será: por ahora se queda oculto, sin colarse encima de ninguna
   otra vista. Al levantarlo, basta con poner esto en true. */
const CAMPAMENTO_VISIBLE = false;
/* El papiro de Hermes, de momento guardado; se enciende poniéndolo en true. */
const PAPIRO_VISIBLE = false;
/* El rótulo de «empieza el día» y «es tu turno», guardado de momento: la tira
   ya lo dice. Se enciende poniéndolo en true. */
const AVISOS_TIRA = false;
/* Banco de pruebas: oculto en el menú por defecto. */
const PRUEBAS_VISIBLE = false;
let modoApertura = false;
let fichaAbiertaId = null;
let cofreElegido = null;
let llaveElegida = null;
/* Cofre recién abierto: su augurio se enseña en un modal sin cambiar de pestaña. */
let cofreAugurioPendiente = null;
let modoFragua = null; // null | "cofre" | "llave"
let fraguaSelCofres = [];
let fraguaSelLlaves = [];
let fraguaItemsCofres = [];
let fraguaItemsLlaves = [];
function fraguaSel(tipo) { return tipo === "cofre" ? fraguaSelCofres : fraguaSelLlaves; }

const CAMPAMENTO_DEFAULT = {
  casetas: [
    { id: "c1",  nombre: "I",    col: 0, fila: 0 },
    { id: "c2",  nombre: "II",   col: 1, fila: 0 },
    { id: "c3",  nombre: "III",  col: 2, fila: 0 },
    { id: "c4",  nombre: "IV",   col: 3, fila: 0 },
    { id: "c5",  nombre: "V",    col: 0, fila: 1 },
    { id: "c6",  nombre: "VI",   col: 3, fila: 1 },
    { id: "c7",  nombre: "VII",  col: 0, fila: 2 },
    { id: "c8",  nombre: "VIII", col: 3, fila: 2 },
    { id: "c9",  nombre: "IX",   col: 0, fila: 3 },
    { id: "c10", nombre: "X",    col: 1, fila: 3 },
    { id: "c11", nombre: "XI",   col: 2, fila: 3 },
    { id: "c12", nombre: "XII",  col: 3, fila: 3 },
  ],
  patio: [
    { col: 1, fila: 1 }, { col: 2, fila: 1 },
    { col: 1, fila: 2 }, { col: 2, fila: 2 },
  ],
};

/* El arte de los dioses: el retrato de la primera pose (de frente, sereno) y
   la chapa de la insignia sobre negro (R4, R7). Los nombres de fichero son el
   dios en minúsculas, que es como se guardan en `app/juegos/olimpo/img/`. */
function retratoDe(dios) {
  return `/app/juegos/olimpo/img/dioses/${String(dios ?? "").toLowerCase()}-imponente.webp`;
}

function insigniaDe(dios) {
  return `/app/juegos/olimpo/img/insignias/i-${String(dios ?? "").toLowerCase()}.png`;
}

/* Coste en dracmas: chapa negra con la moneda y el número. */
function badgeDracma(n, mr) {
  const m = mr ? `margin-left:${mr}px;margin-right:${mr}px;` : "";
  return `<span style="display:inline-flex;align-items:center;gap:2.4px;padding:3px 6px;border-radius:10.8px;background:rgba(0,0,0,.7);color:#fff;font:400 11px/1 ui-sans-serif,system-ui,sans-serif;vertical-align:middle;${m}"><img src="/app/juegos/olimpo/img/ui/dracma.png" alt="" style="width:14.4px;height:14.4px;object-fit:contain;" />${n}</span>`;
}

/* Dónde cae cada caseta en la lámina del campamento, en % del ancho y del alto.
   Van numeradas en anillo, como en la pintura: 1-4 arriba, 5 y 6 a la derecha,
   7-10 abajo y 11 y 12 a la izquierda. */
/* El punto de cada caseta cae sobre el tejado; la caseta entera (tejado y
   cuerpo) baja un poco más: eso es lo que se corre el recuadro y el monstruo. */
const CASETAS_BAJADA = 2.6;
const CASETAS_MAPA = {
  "caseta-1": [29.8, 13.9], "caseta-2": [43.6, 14.0], "caseta-3": [56.9, 13.9], "caseta-4": [70.9, 13.9],
  "caseta-5": [71.8, 26.9], "caseta-12": [29.4, 26.9],
  "caseta-11": [29.2, 40.6], "caseta-6": [72.7, 40.5],
  "caseta-10": [28.9, 53.8], "caseta-9": [43.5, 53.3], "caseta-8": [58.4, 53.8], "caseta-7": [73.3, 53.6],
};
const HOGUERA = [50.6, 34.3];
const CASAS_MAPA = {
  "Zeus": [11.7, 72.6], "Atenea": [31.1, 73.1], "Ares": [51.5, 72.8],
  "Afrodita": [70.9, 72.8], "Hades": [90.9, 72.4],
};

/* Dónde cae cada una de las doce puertas en la lámina del Olimpo, en % del ancho
   y del alto: planta baja (1-4), media (5-8) y alta (9-12), de izquierda a
   derecha. Es el rótulo que va encima de cada arco. */
const PUERTAS_MAPA = [
  /* x = centro de la puerta; y = centro del rótulo; by = lo que queda del borde
     de abajo de la lámina al borde de arriba del rótulo: ahí empieza la caja. */
  { x: 19, y: 79, by: 22.7 }, { x: 40, y: 79, by: 22.7 },
  { x: 59.8, y: 79, by: 22.7 }, { x: 81.3, y: 79, by: 22.7 },
  { x: 19, y: 56.8, by: 44.8 }, { x: 40, y: 56.8, by: 44.8 },
  { x: 59.8, y: 56.8, by: 44.8 }, { x: 81.3, y: 56.8, by: 44.8 },
  { x: 19, y: 36.2, by: 65.3 }, { x: 40, y: 36.2, by: 65.3 },
  { x: 59.8, y: 36.2, by: 65.3 }, { x: 81.3, y: 36.2, by: 65.3 },
];

/* Lo que significa llevar una insignia (R4–R7): la de tu padre te lleva con
   los tuyos; una falsa te lleva a la casa de ese dios y te deja engañarles. */
function fraseInsignia(linaje, insignia) {
  if (!linaje) return "";
  /* Sin recuadro ni exclamaciones: solo lo que llevas. */
  if (!insignia || insignia === linaje) return `Llevas con <b>orgullo</b> la insignia de ${linaje}.`;
  return `Llevas con <b>vileza</b> la insignia de ${insignia}.`;
}

/* El campamento es otro sitio (R41): un plano cuadrado de 4×4 con doce
   casetas alrededor de un patio de 2×2. No enciende a nadie: solo enseña dónde
   ha entrado el monstruo, nunca quién duerme dónde. */
function nombreCaseta(plano, id) {
  return plano?.casetas?.find((c) => c.id === id)?.nombre ?? "una caseta";
}

const OBJETO_DICHO = {
  cristal: "el Cristal Revelador",
  enmascarar: "el Velo de Nix",
  antorcha: "la Antorcha de Hestia",
  manos: "las Manos de ladrón",
  hilo: "el Hilo de Ariadna",
  escudo: "el Escudo de la Égida",
  daga: "la Daga de Célix",
  mascara: "la Máscara de Proteo",
  espejo: "el Espejo de Hécate",
  balanza: "la Balanza de Temis",
};

/* Guía de objetos del arcón: nombre y qué hace cada uno. */
const OBJETOS_GUIA = [
  { clave: "cristal", nombre: "Cristal Revelador", texto: "Miras a un semidiós y te dice de qué dios es hijo de verdad." },
  { clave: "enmascarar", nombre: "Velo de Nix", texto: "Al elegir caseta, pone una caseta falsa para que quien venga a robarte entre en otra." },
  { clave: "antorcha", nombre: "Antorcha de Hestia", texto: "Te da una sala más el día siguiente. Se utiliza dentro de una sala del Olimpo." },
  { clave: "manos", nombre: "Manos de ladrón", texto: "Te dejan robar esa noche, como el farsante. Se usan antes de elegir caseta." },
  { clave: "hilo", nombre: "Hilo de Ariadna", texto: "Lo dejas en una sala: otros que entren quedan bloqueados, sin prueba ni premios. Aguanta 3 entradas." },
  { clave: "escudo", nombre: "Escudo de la Égida", texto: "Esa noche no te roba nadie. Se usa antes de elegir caseta." },
  { clave: "daga", nombre: "Daga de Célix", texto: "La primera persona que venga a robarte esa noche no te roba y tú le quitas un objeto de su bolsa. Las siguientes te roban normal. Se usa antes de elegir caseta." },
  { clave: "mascara", nombre: "Máscara de Proteo", texto: "Se prepara en el Panteón: la primera acusación que te hagan no te hará culpable." },
  { clave: "espejo", nombre: "Espejo de Hécate", texto: "Se prepara en el Panteón: la acusación que te hagan no tiene efecto." },
  { clave: "balanza", nombre: "Balanza de Temis", texto: "Se prepara en el Panteón: tu próxima acusación directa no costará dracmas." },
];

/* Lista de «Qué hace cada objeto», igual en el Arcón y en la pestaña Reglas. */
function guiaObjetosHTML(objetosMios) {
  return `<div class="ol-inv-seccion" style="margin-top:12px">
              <div class="ol-inv-seccion-cab" style="position:relative;margin-bottom:4px;margin-top:20px">
                <span class="ol-inv-label">Qué hace cada objeto</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px">${OBJETOS_GUIA.map((o) => {
                const tiene = objetosMios.has(o.clave);
                return `<div style="display:flex;align-items:center;gap:10px;padding:8px;border:1px solid rgba(230,193,105,${tiene ? ".35" : ".14"});border-radius:10px;background:rgba(230,193,105,${tiene ? ".07" : ".02"});${tiene ? "" : "opacity:.68;"}">
                  <span style="flex:0 0 auto;width:54px;height:54px;border-radius:9px;overflow:hidden;background:#000;border:1px solid rgba(230,193,105,.25);display:grid;place-items:center"><img src="/app/juegos/olimpo/img/objetos/${o.clave}.webp" alt="" width="54" height="54" loading="lazy" style="display:block;width:100%;height:100%;object-fit:contain" onerror="this.style.display='none'" /></span>
                  <span style="min-width:0;flex:1;text-align:left">
                    <span style="display:block;font:700 11px/1.2 -apple-system,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#e6c169">${esc(o.nombre)}${tiene ? ` <span style="margin-left:5px;padding:2px 6px;border-radius:8px;background:rgba(0,0,0,.55);font:600 8.5px/1 -apple-system,system-ui,sans-serif;letter-spacing:.06em;color:rgba(242,234,221,.85);vertical-align:middle">TIENES</span>` : ""}</span>
                    <span style="display:block;margin-top:3px;font:400 11px/1.35 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.8)">${esc(o.texto)}</span>
                  </span>
                </div>`;
              }).join("")}</div>
            </div>`;
}

/* Qué se llevó el monstruo, en palabras (R110). */
function describirRobo(robado) {
  if (!robado) return "nada";
  if (robado.cofres?.length) return `el cofre ${robado.cofres[0]}`;
  if (robado.llaves?.length) return `la llave ${robado.llaves[0]}`;
  if (robado.dracmas) return `${robado.dracmas} dracma${robado.dracmas === 1 ? "" : "s"}`;
  if (robado.objetos?.length) return OBJETO_DICHO[robado.objetos[0]] ?? robado.objetos[0];
  return "nada";
}

function planoHTML(plano, { interactivo = false, escondite = null, visita = [], publicas = [], accionDe, bloqueado = false } = {}) {
  if (!plano?.casetas?.length) return "";
  const patio = plano.patio ?? [];
  const c0 = Math.min(...patio.map((p) => p.col));
  const f0 = Math.min(...patio.map((p) => p.fila));
  const ancho = Math.max(...patio.map((p) => p.col)) - c0 + 1;
  const alto = Math.max(...patio.map((p) => p.fila)) - f0 + 1;

  const patioHTML = patio.length
    ? `<div class="ol-patio" style="grid-column:${c0 + 1} / span ${ancho};grid-row:${f0 + 1} / span ${alto}">Patio</div>`
    : "";

  const casetas = plano.casetas
    .map((c) => {
      const accion = interactivo ? accionDe?.(c.id) ?? null : null;
      const clases = ["ol-caseta"];
      if (c.id === escondite) clases.push("mia");
      if (visita.includes(c.id)) clases.push("visitada");
      if (publicas.includes(c.id)) clases.push("a-la-vista");
      return `<button class="${clases.join(" ")}" type="button" data-caseta="${esc(c.id)}" style="grid-column:${c.col + 1};grid-row:${c.fila + 1}" aria-label="${esc(
        interactivo ? `Dormir en ${c.nombre}` : c.nombre
      )}" ${interactivo && accion && !bloqueado ? "" : "disabled"}>
        <span>${esc(c.nombre)}</span>
        ${visita.includes(c.id) ? `<span class="ol-caseta-ojo">el monstruo</span>` : ""}
        ${publicas.includes(c.id) ? `<span class="ol-caseta-ojo">a la vista</span>` : ""}
      </button>`;
    })
    .join("");

  return `<div class="ol-plano">${patioHTML}${casetas}</div>`;
}

/* El pulso es una prueba de mano (R94): una barra que va y viene, tres paradas
       y la franja se estrecha. Con las tres dentro se gana. Se dibuja aquí y se manda el
   resultado; el motor decide. */
function montarPulso(raiz, reto, alAccion) {
  const boton = raiz.querySelector("[data-parar]");
  const marca = raiz.querySelector("[data-marca]");
  const franja = raiz.querySelector("[data-franja]");
  const paso = raiz.querySelector("[data-paso]");
  const aciertos = raiz.querySelector("[data-aciertos]");
  if (!boton || !marca || !franja) return;

  const paradas = [];
  /* Ida y vuelta lenta para abrir, y cada estocada más rápida: la primera es
     de mano, la última de reflejo. La barra vuelve a salir por la izquierda en
     cada parada, así el pulso se puede leer en vez de adivinarse. */
  const PERIODOS = [2200, 1800, 1450];
  let periodo = PERIODOS[0];
  let t0 = performance.now();
  let vivo = true;
  let raf = 0;

  const posicion = (ahora) => {
    const t = ((ahora - t0) % periodo) / periodo;
    return t < 0.5 ? t * 2 : 2 - t * 2;
  };

  const pintar = () => {
    marca.style.left = `${posicion(performance.now()) * 100}%`;
    if (vivo) raf = requestAnimationFrame(pintar);
  };
  pintar();

  const pintarFranja = () => {
    const f = reto.franjas?.[paradas.length];
    if (!f) return;
    franja.style.left = `${(f.centro - f.ancho / 2) * 100}%`;
    franja.style.width = `${f.ancho * 100}%`;
  };
  pintarFranja();

  /* A la derecha del botón, un punto por parada: dorado si entró en la franja. */
  const pintarAciertos = () => {
    if (!aciertos) return;
    aciertos.innerHTML = Array.from({ length: 3 }, (_, i) => {
      const f = reto.franjas?.[i];
      const valor = paradas[i];
      const hecha = valor !== undefined;
      const dentro = hecha && f && Math.abs(valor - f.centro) <= f.ancho / 2;
      /* Dorado si entra, rojo si se sale; apagado mientras no se ha tirado. */
      return `<span class="ol-acierto${dentro ? " on" : hecha ? " fallo" : ""}"></span>`;
    }).join("");
  };
  pintarAciertos();

  /* El tiro se cobra al tocar, no al soltar: en un juego de pulso, el `click`
     llega 50-100 ms tarde y eso es media franja. El `click` solo se usa cuando
     la parada se da desde el teclado. */
  let ultimoToque = -Infinity;
  const tirar = () => {
    if (!vivo) return;
    paradas.push(posicion(performance.now()));
    /* Los puntos se pintan antes de nada: el tercero también cuenta. */
    pintarAciertos();

    if (paradas.length >= 3) {
      vivo = false;
      cancelAnimationFrame(raf);
      boton.disabled = true;
      if (paso) paso.textContent = "Enviando el pulso…";
      for (const b of raiz.querySelectorAll("button")) b.disabled = true;
      alAccion?.({ tipo: "parar", paradas });
      return;
    }

    if (paso) paso.textContent = `Golpe ${paradas.length} de 3`;
    /* La siguiente estocada: más corta y otra vez desde la izquierda. La barra
       no se repinta aquí; el bucle que ya corre lee el periodo nuevo. */
    periodo = PERIODOS[paradas.length] ?? periodo;
    t0 = performance.now();
    pintarFranja();
  };

  boton.addEventListener("pointerdown", (e) => {
    ultimoToque = performance.now();
    if (e.cancelable) e.preventDefault();
    tirar();
  });
  boton.addEventListener("click", () => {
    if (performance.now() - ultimoToque < 800) return;
    tirar();
  });
}

/* El eco: la lámina enciende cinco discos en un orden y hay que repetirlo con
   toques. Un toque fuera de orden rompe el eco y cierra la prueba con lo que
   llevabas; los cinco bien y te llevas la sala entera. */
function montarEco(raiz, eco, alAccion) {
  const puntos = [...raiz.querySelectorAll("[data-eco-punto]")];
  const paso = raiz.querySelector("[data-eco-paso]");
  const aciertos = raiz.querySelector("[data-eco-aciertos]");
  const cuenta = raiz.querySelector("[data-eco-cuenta]");
  const marcador = raiz.querySelector("[data-eco-reloj]");
  const secuencia = eco.secuencia ?? [];
  if (!puntos.length || !secuencia.length) return;

  const ENCENDIDO = 620;
  const APAGADO = 170;
  const CUENTA = 700;
  const RESPITO = 1000;
  /* Aire después del último disco y ventana para los cinco toques. Sin reloj,
     grabar la pantalla y contestar con calma más tarde sería gratis. */
  const ESPERA = 1000;
  const TIEMPO = 12000;
  let vivo = true;
  let turno = 0;
  let enMarcha = false;
  const toques = [];

  /* Un punto por toque, en el orden en que se dan: dorado si era el disco
     esperado, rojo si no. Los fallos no se borran. */
  const pintarAciertos = () => {
    if (!aciertos) return;
    aciertos.innerHTML = Array.from({ length: secuencia.length }, (_, i) => {
      const hecho = i < toques.length;
      const bien = hecho && toques[i] === secuencia[i];
      return `<span class="ol-acierto${hecho ? (bien ? " on" : " fallo") : ""}"></span>`;
    }).join("");
  };
  pintarAciertos();

  const bloquear = (si) => {
    for (const b of puntos) b.disabled = si;
  };
  bloquear(true);

  /* Se cierra la prueba con lo que haya: los cinco discos bien, el tiempo
     agotado o el último toque. */
  const terminar = (texto) => {
    enMarcha = false;
    vivo = false;
    if (paso) paso.textContent = texto;
    if (marcador) marcador.textContent = "";
    bloquear(true);
    alAccion?.({ tipo: "eco", toques });
  };

  /* El reloj de la respuesta: doce segundos para los cinco toques, contados
     desde que se puede tocar. Cuando llega a cero, se manda lo que haya. */
  const reloj = async () => {
    const fin = performance.now() + TIEMPO;
    while (vivo && enMarcha) {
      const queda = Math.max(0, fin - performance.now());
      if (marcador) marcador.textContent = `${Math.ceil(queda / 1000)} s`;
      if (queda <= 0) {
        terminar("Se acabó el tiempo.");
        return;
      }
      await esperar(100);
    }
  };

  /* La cuenta atrás 3, 2, 1 en el centro de la lámina: avisa de que empieza el
     eco, se quita, se deja un segundo de aire y entonces se encienden los discos. */
  const contar = async () => {
    if (!cuenta) { await esperar(600); return; }
    for (const n of [3, 2, 1]) {
      if (!vivo) return;
      cuenta.textContent = String(n);
      cuenta.hidden = false;
      cuenta.classList.add("on");
      await esperar(CUENTA);
      cuenta.classList.remove("on");
      await esperar(90);
    }
    cuenta.hidden = true;
    cuenta.textContent = "";
    await esperar(RESPITO);
  };

  /* El eco se escucha una vez: los discos se encienden por turno y el jugador
     solo puede tocar cuando el último se apaga. */
  const presentar = async () => {
    if (paso) paso.textContent = "Prepárate…";
    await contar();
    if (!vivo) return;
    if (paso) paso.textContent = "Escucha el eco…";
    await esperar(200);
    for (const i of secuencia) {
      if (!vivo) return;
      puntos[i]?.classList.add("on");
      await esperar(ENCENDIDO);
      puntos[i]?.classList.remove("on");
      await esperar(APAGADO);
    }
    if (!vivo) return;
    if (paso) paso.textContent = `Tu turno: 1 de ${secuencia.length}`;
    await esperar(ESPERA);
    if (!vivo) return;
    enMarcha = true;
    bloquear(false);
    reloj();
  };

  const tocar = (i) => {
    if (!vivo || !enMarcha) return;
    toques.push(i);
    const bien = i === secuencia[turno];
    /* Un fallo no corta el eco: se apunta en rojo y se sigue, porque los cinco
       discos se dan del tirón y el premio depende de cuántos entren. */
    if (bien) {
      puntos[i]?.classList.add("on");
      setTimeout(() => puntos[i]?.classList.remove("on"), 280);
    } else {
      puntos[i]?.classList.add("fallo");
      setTimeout(() => puntos[i]?.classList.remove("fallo"), 520);
    }
    turno++;
    pintarAciertos();
    if (turno >= secuencia.length) {
      terminar("Eco completo.");
      return;
    }
    if (paso) paso.textContent = `Tu turno: ${turno + 1} de ${secuencia.length}`;
  };

  /* Como el pulso: el toque se cobra al bajar, que el `click` de móvil llega
     tarde y aquí cada toque es una parada. */
  for (const b of puntos) {
    b.addEventListener("pointerdown", (e) => {
      if (e.cancelable) e.preventDefault();
      tocar(Number(b.dataset.ecoPunto));
    });
  }

  /* Nada arranca solo: primero el botón del centro, para que dé tiempo a leer la
     «?» de la prueba. Al pulsarlo se va el botón y empieza la cuenta atrás. */
  const empezar = raiz.querySelector("[data-eco-empezar]");
  if (empezar) {
    if (paso) paso.textContent = `Cuando quieras: ${secuencia.length} ecos del destino.`;
    empezar.addEventListener("click", () => {
      empezar.remove();
      presentar();
    });
  } else {
    presentar();
  }
}

/* El peso justo: dos rondas contrarreloj sobre la lámina. La primera es la de
   siempre (siete segundos); la segunda pide más cifra y da cinco. Las piezas solo
   se pueden tocar cuando arranca cada ronda. */
function montarPeso(raiz, peso, alAccion) {
  const fichas = [...raiz.querySelectorAll("[data-peso-ficha]")];
  const capa = raiz.querySelector("[data-peso]");
  const metaEl = raiz.querySelector("[data-peso-meta]");
  const rondaEl = raiz.querySelector("[data-peso-ronda]");
  const relojEl = raiz.querySelector("[data-peso-reloj]");
  const aciertos = raiz.querySelector("[data-peso-aciertos]");
  const boton = raiz.querySelector("[data-pesar]");
  const empezar = raiz.querySelector("[data-peso-empezar]");
  const cuentaAtras = raiz.querySelector("[data-peso-cuenta-atras]");
  const rondas = peso.rondas ?? [];
  if (!fichas.length || !rondas.length) return;

  let vivo = true;
  let abierto = false;
  let ronda = 0;
  const puestas = new Set();
  const hechas = [];
  /* Un punto por tirada, a la derecha de Pesar: dorado si la suma dio la cifra,
     rojo si no. Se decide al cerrar la ronda, con el mismo criterio que premia. */
  const marcas = [];

  const pintar = () => {
    for (const f of fichas) {
      const on = puestas.has(Number(f.dataset.pesoFicha));
      f.classList.toggle("on", on);
      f.setAttribute("aria-pressed", String(on));
    }
    if (boton) boton.disabled = !abierto || puestas.size === 0;
  };

  /* Cada ronda cambia la cifra que pide y los valores de las seis piezas. */
  const pintarRonda = () => {
    const r = rondas[ronda];
    if (!r) return;
    if (metaEl) metaEl.textContent = String(r.meta);
    if (rondaEl) rondaEl.textContent = `Tirada ${ronda + 1} de ${rondas.length}`;
    fichas.forEach((f, i) => {
      f.textContent = String(r.piezas[i] ?? "");
      f.classList.remove("on");
    });
  };

  const pintarAciertos = () => {
    if (!aciertos) return;
    aciertos.innerHTML = rondas
      .map((_, i) => {
        const hecha = marcas[i] !== undefined;
        return `<span class="ol-acierto${hecha ? (marcas[i] ? " on" : " fallo") : ""}"></span>`;
      })
      .join("");
  };

  const terminar = () => {
    vivo = false;
    abierto = false;
    for (const f of fichas) f.disabled = true;
    if (relojEl) relojEl.textContent = "";
    if (boton) boton.disabled = true;
    alAccion?.({ tipo: "pesar", rondas: hechas });
  };

  /* Se cierra la ronda con lo que haya —Pesar o tiempo agotado— y se pasa a la
     siguiente; al cerrar la última se manda la prueba. Lo cogido solo cuenta si
     se ha pesado: si se acaba el tiempo, la ronda va vacía aunque la suma
     cuadrara. */
  const cerrarRonda = (texto, cuenta) => {
    if (!abierto) return;
    abierto = false;
    const regla = rondas[ronda];
    const suma = [...puestas].reduce((m, i) => m + (regla?.piezas?.[i] ?? 0), 0);
    marcas[ronda] = Boolean(cuenta && suma === regla?.meta);
    hechas.push(cuenta ? [...puestas] : []);
    puestas.clear();
    pintarAciertos();
    for (const f of fichas) f.disabled = true;
    if (relojEl) relojEl.textContent = texto;
    pintar();
    siguiente();
  };

  const siguiente = async () => {
    ronda++;
    capa?.classList.remove("listo");
    if (ronda >= rondas.length) {
      terminar();
      return;
    }
    await esperar(800);
    if (!vivo) return;
    pintarRonda();
    if (relojEl) relojEl.textContent = "";
    arrancarRonda();
  };

  const arrancarRonda = async () => {
    capa?.classList.add("listo");
    for (const f of fichas) f.disabled = false;
    abierto = true;
    pintar();
    const fin = performance.now() + (rondas[ronda]?.tiempo ?? TIEMPO_PESO);
    while (vivo && abierto) {
      const queda = Math.max(0, fin - performance.now());
      if (relojEl) relojEl.textContent = `${(queda / 1000).toFixed(1)} s`;
      if (queda <= 0) {
        cerrarRonda("¡Tiempo!", false);
        return;
      }
      await esperar(70);
    }
  };

  for (const f of fichas) {
    f.addEventListener("click", () => {
      if (!vivo || !abierto) return;
      const i = Number(f.dataset.pesoFicha);
      if (puestas.has(i)) puestas.delete(i);
      else puestas.add(i);
      pintar();
    });
  }

  boton?.addEventListener("click", () => cerrarRonda("Pesado.", true));

  /* Empezar → 3 · 2 · 1 → primera ronda. La segunda entra sola, sin cuenta. */
  const arrancar = async () => {
    pintarRonda();
    if (cuentaAtras) {
      for (const n of [3, 2, 1]) {
        if (!vivo) return;
        cuentaAtras.textContent = String(n);
        cuentaAtras.hidden = false;
        cuentaAtras.classList.add("on");
        await esperar(700);
        cuentaAtras.classList.remove("on");
        await esperar(90);
      }
      cuentaAtras.hidden = true;
      cuentaAtras.textContent = "";
    }
    if (!vivo) return;
    arrancarRonda();
  };

  if (empezar) {
    empezar.addEventListener("click", () => {
      empezar.remove();
      arrancar();
    });
  } else {
    arrancar();
  }
}

/* La balanza: un montón se marca y se confirma, igual que los escondites.
   Tocar un saco no gasta la prueba; el botón sí. */
function montarBalanza(raiz, balanza, alAccion) {
  const botones = [...raiz.querySelectorAll("[data-monton]")];
  const confirmar = raiz.querySelector("[data-elegir-monton]");
  if (!confirmar) return;

  let elegido = null;
  const pintar = () => {
    for (const b of botones) {
      const on = Number(b.dataset.monton) === elegido;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    }
    confirmar.disabled = elegido === null;
  };

  for (const b of botones) {
    b.addEventListener("click", () => {
      const i = Number(b.dataset.monton);
      elegido = elegido === i ? null : i;
      pintar();
    });
  }

  confirmar.addEventListener("click", () => {
    if (elegido === null) return;
    confirmar.disabled = true;
    for (const b of raiz.querySelectorAll("button")) b.disabled = true;
    alAccion?.({ tipo: "elegir_balanza", monton: elegido });
  });

  pintar();
}

/* R92: cinco escondites y tres elecciones. Se marcan tocando y se confirman de
   una vez; lo que no se marca se queda en la sala para el siguiente. */
function montarSaqueo(raiz, saqueo, alAccion) {
  const botones = [...raiz.querySelectorAll("[data-hueco]")];
  const paso = raiz.querySelector("[data-saqueo-paso]");
  const confirmar = raiz.querySelector("[data-saquear]");
  if (!botones.length) return;

  const elegidos = new Set();
  const pintar = () => {
    for (const b of botones) {
      const on = elegidos.has(Number(b.dataset.hueco));
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    }
    const n = elegidos.size;
    if (paso) {
      paso.textContent = n === 0
        ? "Elige 3 de los 5 huecos para registrar."
        : n === saqueo.elige
          ? `${n} de ${saqueo.elige}: cuando quieras.`
          : `${n} de ${saqueo.elige} escondites. Elige ${saqueo.elige - n} más.`;
    } else if (confirmar) {
      /* Sin línea de progreso debajo: la cuenta va en el propio botón. */
      confirmar.textContent = n ? `Finalizar prueba (${n} de ${saqueo.elige})` : "Finalizar prueba";
    }
    if (confirmar) confirmar.disabled = n !== saqueo.elige;
  };

  for (const b of botones) {
    b.addEventListener("click", () => {
      const i = Number(b.dataset.hueco);
      if (elegidos.has(i)) elegidos.delete(i);
      else if (elegidos.size < saqueo.elige) elegidos.add(i);
      pintar();
    });
  }

  confirmar?.addEventListener("click", () => {
    if (elegidos.size !== saqueo.elige) return;
    confirmar.disabled = true;
    if (paso) paso.textContent = "Registrando…";
    alAccion?.({ tipo: "saquear", elecciones: [...elegidos] });
  });

  pintar();
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function posicionCaseta(casetaEl, wrap) {
  const cr = casetaEl.getBoundingClientRect();
  const wr = wrap.getBoundingClientRect();
  return {
    left: cr.left - wr.left + cr.width / 2,
    top: cr.top - wr.top + cr.height / 2,
  };
}

async function animarNoche({ plano, noche, miNoche }) {
  console.log("[OLIMPO-CLIENTE] animarNoche", JSON.stringify({ dia: noche?.dia, visita: noche?.visita, ladrones: noche?.ladrones, miCaseta: miNoche?.caseta, enTuCaseta: miNoche?.enTuCaseta, robado: miNoche?.robado }));
  const camp = plano ?? CAMPAMENTO_DEFAULT;
  const overlay = document.createElement("div");
  overlay.className = "ol-noche-overlay";

  /* Construir el plano */
  const cols = Math.max(...camp.casetas.map((c) => c.col), ...camp.patio.map((p) => p.col)) + 1;
  const filas = Math.max(...camp.casetas.map((c) => c.fila), ...camp.patio.map((p) => p.fila)) + 1;
  const celdas = Array.from({ length: filas }, () => Array(cols).fill(null));
  for (const c of camp.casetas) celdas[c.fila][c.col] = { tipo: "caseta", ...c };
  for (const p of camp.patio) celdas[p.fila][p.col] = { tipo: "patio" };

  const celdasHTML = celdas.flatMap((fila) =>
    fila.map((c) => {
      if (!c) return `<div></div>`;
      if (c.tipo === "patio") return `<div class="ol-noche-patio">Patio</div>`;
      return `<div class="ol-noche-caseta" data-caseta="${c.id}">${c.nombre}</div>`;
    })
  ).join("");

  overlay.innerHTML = `
    <p class="ol-noche-titulo">La noche · Día ${noche.dia}</p>
    <div class="ol-noche-plano-wrap">
      <div class="ol-noche-plano" style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-template-rows:repeat(${filas},minmax(0,1fr))">${celdasHTML}</div>
    </div>
    <p class="ol-noche-pie" data-pie>…</p>
    <button class="ol-noche-saltar" type="button">Continuar</button>`;

  document.body.appendChild(overlay);
  const wrap = overlay.querySelector(".ol-noche-plano-wrap");
  const pie = overlay.querySelector("[data-pie]");
  const saltar = overlay.querySelector(".ol-noche-saltar");

  let terminado = false;
  const terminar = () => {
    if (terminado) return;
    terminado = true;
    overlay.classList.remove("visible");
    document.body.classList.remove("ol-noche-abierta");
    setTimeout(() => overlay.remove(), 650);
  };
  saltar.addEventListener("click", terminar);

  await esperar(60);
  document.body.classList.add("ol-noche-abierta");
  overlay.classList.add("visible");
  await esperar(700);

  /* Noche tranquila: no hay ladrones. */
  if (!(noche.visita ?? []).length) {
    await esperar(700);
    pie.textContent = "La noche ha sido tranquila: no ha pasado nadie.";
    await esperar(2500);
    terminar();
    return;
  }

  /* Ladrón: un punto que entra en cada caseta robada. */
  const actor = document.createElement("div");
  actor.className = "ol-noche-actor ol-noche-actor-monstruo";
  wrap.appendChild(actor);

  /* Aparece fuera de pantalla (abajo del plano) */
  const planoEl = wrap.querySelector(".ol-noche-plano");
  const wr = wrap.getBoundingClientRect();
  const pr = planoEl.getBoundingClientRect();
  actor.style.left = `${pr.left - wr.left + pr.width / 2}px`;
  actor.style.top = `${pr.bottom - wr.top + 40}px`;
  await esperar(100);

  pie.innerHTML = `Un ladrón ronda el campamento…`;

  /* Mover a cada caseta visitada */
  for (const id of noche.visita) {
    if (terminado) break;
    const casetaEl = overlay.querySelector(`[data-caseta="${id}"]`);
    if (!casetaEl) continue;
    const pos = posicionCaseta(casetaEl, wrap);
    actor.style.left = `${pos.left}px`;
    actor.style.top = `${pos.top}px`;
    await esperar(750);
    casetaEl.classList.add("visitada");
    casetaEl.classList.add("victima");
    const nombre = camp.casetas.find((c) => c.id === id)?.nombre ?? id;
    pie.innerHTML = `Un ladrón entra en la caseta <b>${esc(nombre)}</b>…`;
    await esperar(1000);
    casetaEl.classList.remove("victima");
  }

      if (!terminado) {
    /* Sale por abajo */
    actor.style.left = `${pr.left - wr.left + pr.width / 2}px`;
    actor.style.top = `${pr.bottom - wr.top + 40}px`;
    await esperar(750);

    console.log("[OLIMPO-CLIENTE] noche resumen", JSON.stringify({ monstruo: noche?.monstruo, visita: noche?.visita, ladrones: noche?.ladrones, miCaseta: miCaseta?.id, enTuCaseta: miNoche?.enTuCaseta, robado: miNoche?.robado }));
    if (miNoche) {
      pie.innerHTML = miNoche.enTuCaseta
        ? `Entró en tu caseta y se llevó <b>${esc(describirRobo(miNoche.robado))}</b>.`
        : "No entró en tu caseta esta noche.";
    } else {
      pie.textContent = "Ya puedes ver en qué casetas estuvo.";
    }
    await esperar(2500);
  }

  terminar();
}

function contarBotin(b) {
  if (!b) return 0;
  return (b.cofres?.length ?? 0) + (b.llaves?.length ?? 0) + (b.objetos?.length ?? 0);
}

let veredictosAplicadosClave = "";

export function pintar(contenedor, { publica, privada: privadaOriginal, jugadores, tu, acciones = [], alAccion: alAccionExterno, alMatriz: alMatrizExterno, scroll = 0, alFinal = false }) {
  if (autoContinuarTimer) { clearTimeout(autoContinuarTimer); autoContinuarTimer = null; }
  /* Música del juego: se monta una vez y sobrevive a los repintados. */
  montarMusicaOl();
  const p = publica ?? {};
  matrizSyncExterno = typeof alMatrizExterno === "function" ? alMatrizExterno : null;
  const semillaAnterior = semillaMatrizActual;
  const semillaCambio = semillaAnterior !== p?.semilla;
  cargarMatrizSiCambia(p?.semilla);
  /* Persistencia en servidor: si el servidor trae la matriz del jugador, se
     usa como fuente de verdad (sobrevive a reinicios y deploys). */
  const matrizServidor = (!sandbox && privadaOriginal && privadaOriginal.matriz) || null;
  if (matrizServidor && p?.semilla) {
    const s = matrizServidor;
    let aplicar = false;
    if (semillaCambio) {
      // nueva semilla: si el servidor tiene datos, sobrescribe (localStorage ya cargó)
      aplicar = !!(s.ded && Object.keys(s.ded).length) || (Array.isArray(s.tach) && s.tach.length > 0);
    } else {
      // misma semilla: solo si no hay datos locales
      aplicar = Object.keys(matrizDeduccion).length === 0 && pistasTachadas.size === 0
        && (!!s.ded && Object.keys(s.ded).length > 0 || (Array.isArray(s.tach) && s.tach.length > 0));
    }
    if (aplicar) {
      if (s.ded && typeof s.ded === "object") matrizDeduccion = { ...s.ded };
      if (Array.isArray(s.tach)) pistasTachadas = new Set(s.tach);
      guardarMatriz();
    }
  }
  /* La app vacía la pantalla antes de este repintado; el scroll que tenía el
     jugador llega en `scroll` y se devuelve al final del pintado, para que la
     jugada de otro no le suba la vista. */
  const pantallaScroll = document.getElementById("pantalla");
  const scrollPrevio = Number.isFinite(scroll) ? scroll : (pantallaScroll?.scrollTop ?? 0);
  /* Al amanecer se sueltan las salas marcadas ayer y cualquier cola de
     entrada: las salas del día son otras y no se arrastran selecciones. */
  if (diaElegidas !== (p.dia ?? null)) {
    diaElegidas = p.dia ?? null;
    estanciasElegidas = { quien: null, salas: [] };
    pruebaPendiente = null;
    segundaTrasRecompensa = null;
    compraPendiente = null;
    /* La caseta de anoche no es la de hoy. */
    casetaNoche = null;
    nocheAbierta = false;
    amanecerAbierto = false;
    amanecerAnimado = false;
    /* Se retira el modal de la noche anterior para que no quede flotando. */
    document.querySelectorAll("body > [data-noche-modal]").forEach((n) => n.remove());
  }
  /* Banco de pruebas: si hay una sala de sandbox abierta, se sustituye lo
     privado por datos de ejemplo y las acciones se resuelven en local. */
  const opcionesOriginales = { publica, privada: privadaOriginal, jugadores, tu, acciones, alAccion: alAccionExterno, scroll: scrollPrevio, alFinal };
  const contenidoPrueba = () => PRUEBAS_CONTENIDO[sandbox?.sala] ?? PRUEBAS_CONTENIDO["sala-1"];
  /* La secuencia del eco: cinco discos distintos, sorteados con el nombre de la
     sala. Se guarda en el sandbox para que un repintado no cambie el eco que ya
     se está escuchando. */
  const secuenciaEco = () => {
    if (sandbox.secuencia) return sandbox.secuencia;
    /* Al azar en cada entrada: no hay dos ecos iguales. */
    const libres = DISCOS_ECO.map((_, i) => i);
    const out = [];
    while (out.length < Math.min(ECOS, libres.length)) {
      out.push(libres.splice(Math.floor(Math.random() * libres.length), 1)[0]);
    }
    sandbox.secuencia = out;
    return out;
  };
  const montonesPrueba = () => {
    const c = contenidoPrueba();
    return [
      { cofres: c.cofres.slice(0, 1), llaves: c.llaves.slice(0, 1), dracmas: Math.ceil(c.dracmas / 2), claves: c.claves.slice(0, 1), objetos: [] },
      { cofres: c.cofres.slice(1), llaves: c.llaves.slice(1), dracmas: Math.floor(c.dracmas / 2), claves: c.claves.slice(1), objetos: [] },
    ];
  };
  const sueltas = (m) => {
    const out = [];
    for (const n of m.cofres ?? []) out.push({ cofres: [n], llaves: [], dracmas: 0, claves: [] });
    for (const n of m.llaves ?? []) out.push({ cofres: [], llaves: [n], dracmas: 0, claves: [] });
    if (m.dracmas > 0) out.push({ cofres: [], llaves: [], dracmas: m.dracmas, claves: [] });
    for (const c of m.claves ?? []) out.push({ cofres: [], llaves: [], dracmas: 0, claves: [c] });
    return out.length ? out : [{ cofres: [], llaves: [], dracmas: 0, claves: [] }];
  };
  const datosSandbox = () => {
    const c = contenidoPrueba();
    const tipos = PRUEBAS_ESTANCIAS.find((r) => r.sala === sandbox.sala)?.tipos.map((t) => t.tipo) ?? ["busqueda", "balanza"];
    const reparto = [{ sala: sandbox.sala, tipo: sandbox.tipo, cuerpos: tipos, cofres: [...c.cofres], llaves: [...c.llaves], dracmas: c.dracmas, objetos: [], claves: [...c.claves] }];
    const vacio = { saqueo: null, balanza: null, reto: null, escapada: null, eco: null, peso: null };
    if (sandbox.resultado) return { reparto, ...vacio, ultimoBotin: sandbox.resultado };
    if (sandbox.tipo === "saqueo") return { reparto, ...vacio, saqueo: { sala: sandbox.sala, nombre: sandbox.nombre, huecos: 5, elige: 3 }, ultimoBotin: null };
    if (sandbox.tipo === "dios-ayuda") return { reparto, ...vacio, dios: { tipo: "ayuda", sala: sandbox.sala, nombre: sandbox.nombre, img: sandbox.tipo === "dios-ayuda" ? "sala-dios-ayuda" : "sala-dios-ayuda" }, ultimoBotin: null };
    if (sandbox.tipo === "pulso") return { reparto, ...vacio, reto: { sala: sandbox.sala, nombre: sandbox.nombre, franjas: FRANJAS_PRUEBA }, ultimoBotin: null };
    if (sandbox.tipo === "eco") return { reparto, ...vacio, eco: { sala: sandbox.sala, nombre: sandbox.nombre, secuencia: secuenciaEco() }, ultimoBotin: null };
    if (sandbox.tipo === "peso") {
      const rondas = sandbox.rondas ?? rondasPeso(sandbox.sala);
      return { reparto, ...vacio, peso: { sala: sandbox.sala, nombre: sandbox.nombre, rondas }, ultimoBotin: null };
    }
    if (sandbox.tipo === "escapada") return { reparto, ...vacio, escapada: { sala: sandbox.sala, nombre: sandbox.nombre }, ultimoBotin: null };
    if (sandbox.tipo === "hilo") return { reparto, ...vacio, ultimoBotin: null };
    return { reparto, ...vacio, balanza: { sala: sandbox.sala, nombre: sandbox.nombre, montones: montonesPrueba() }, ultimoBotin: null };
  };
  const repintar = () => pintar(contenedor, opcionesOriginales);
  const manejarSandbox = (a) => {
    if (!sandbox) return;
    if (a?.tipo === "continuar") { sandbox = null; vistaElegida = "olimpo"; repintar(); return; }
    if (a?.tipo === "agradecer_padre") { sandbox.resultado = null; sandbox = null; vistaElegida = "olimpo"; repintar(); return; }
    if (a?.tipo === "saquear") {
      const abiertos = (a.elecciones ?? []).map((h) => ({ hueco: h, ...HUECOS_PRUEBA[h] }));
      sandbox.resultado = { sala: sandbox.sala, nombre: sandbox.nombre, abiertos };
      repintar(); return;
    }
    if (a?.tipo === "elegir_balanza") {
      const m = montonesPrueba()[Number(a.monton) === 1 ? 1 : 0];
      sandbox.resultado = { sala: sandbox.sala, nombre: sandbox.nombre, abiertos: sueltas(m) };
      repintar(); return;
    }
    if (a?.tipo === "parar") {
      const paradas = Array.isArray(a.paradas) ? a.paradas : [];
      const verdes = FRANJAS_PRUEBA.reduce(
        (n, f, i) => (Math.abs(Number(paradas[i]) - f.centro) <= f.ancho / 2 ? n + 1 : n),
        0
      );
      const c = contenidoPrueba();
      /* Una pieza por recuadro, como en la sala de verdad: todas si caen las
         tres estocadas, la mitad hacia abajo si se falla una. */
      const piezas = sueltas(c);
      const abiertos = verdes >= 3 ? piezas : piezas.slice(0, Math.floor(piezas.length / 2));
      sandbox.resultado = {
        sala: sandbox.sala,
        nombre: sandbox.nombre,
        tipo: "pulso",
        verdes,
        gana: verdes >= 3,
        abiertos,
      };
      repintar(); return;
    }
    if (a?.tipo === "eco") {
      const secuencia = secuenciaEco();
      const toques = Array.isArray(a.toques) ? a.toques : [];
      let verdes = 0;
      while (verdes < secuencia.length && toques[verdes] === secuencia[verdes]) verdes++;
      const piezas = sueltas(contenidoPrueba());
      const gana = verdes >= secuencia.length;
      /* El eco entero o la mitad hacia abajo, igual que el pulso. */
      const abiertos = gana ? piezas : piezas.slice(0, Math.floor(piezas.length / 2));
      sandbox.resultado = {
        sala: sandbox.sala,
        nombre: sandbox.nombre,
        tipo: "eco",
        verdes,
        gana,
        abiertos,
      };
      repintar(); return;
    }
    if (a?.tipo === "usar_objeto") {
      const obj = String(a.objeto ?? "");
      sandbox.usados ??= new Set();
      sandbox.usados.add(obj);
      if (obj === "hilo") {
        sandbox.hilo = true;
        alert("Hilo de Ariadna dejado en la sala (prueba).");
      } else if (obj === "enmascarar") {
        sandbox.veloArmado = true;
        alert("Velo de Nix listo para esta noche (prueba).");
      } else if (obj === "cristal") {
        alert("Cristal Revelador usado (prueba).");
      } else {
        alert(`${obj} usado (prueba).`);
      }
      repintar(); return;
    }
    if (a?.tipo === "pesar") {
      const regla = sandbox.rondas ?? rondasPeso(sandbox.sala);
      const jugadas = Array.isArray(a.rondas) ? a.rondas : [];
      /* Una ronda cuenta si la suma de lo cogido da exactamente su cifra. */
      const verdes = regla.reduce((n, r, k) => {
        const cogidas = Array.isArray(jugadas[k]) ? jugadas[k] : [];
        const suma = cogidas.reduce((m, i) => m + (r.piezas[i] ?? 0), 0);
        return suma === r.meta ? n + 1 : n;
      }, 0);
      const piezas = sueltas(contenidoPrueba());
      const gana = verdes === regla.length;
      const abiertos = gana ? piezas : piezas.slice(0, Math.floor(piezas.length / 2));
      sandbox.resultado = {
        sala: sandbox.sala,
        nombre: sandbox.nombre,
        tipo: "peso",
        verdes,
        meta: regla.length,
        gana,
        abiertos,
      };
      repintar(); return;
    }
  };
  const alAccion = (a) => {
    console.log("[OLIMPO-CLIENTE] accion", sandbox ? "sandbox" : "servidor", JSON.stringify(a));
    if (sandbox) { manejarSandbox(a); return; }
    const r = alAccionExterno?.(a);
    /* Si el servidor rechaza la jugada no llega estado nuevo: se repinta para
       devolver los botones que se deshabilitaron al enviarla. */
    if (r && typeof r.then === "function") {
      const volver = (res) => { if (res?.error && contenedor.isConnected) repintar(); };
      r.then(volver, () => { if (contenedor.isConnected) repintar(); });
    }
  };
  const privada = sandbox ? { ...privadaOriginal, ...datosSandbox() } : privadaOriginal;
  if (sandbox) {
    sandbox.usados ??= new Set();
    const baseBolsa = privadaOriginal?.bolsa ?? { cofres: [], llaves: [], objetos: [] };
    privada.bolsa = { ...baseBolsa, objetos: (baseBolsa.objetos ?? []).filter((o) => !sandbox.usados.has(o?.clave ?? o)) };
    privada.veloArmado = !!sandbox.veloArmado;
  }
  privadaViva = privada;
  if (privada?.sospechas) sospechas = { ...privada.sospechas, ...sospechas };
  /* Pista según turno: Shadow of the Hydra si te toca, Harp and Aulos si no. */
  actualizarPistaOl(privada?.teToca ?? (publica?.turno === tu));
  const salas = p.salas ?? [];
  const semidioses = p.jugadores ?? [];
  const totalSospechas = privada?.totalSospechas ?? Math.max(0, semidioses.length - 1);
  const aciertosSospechas = privada?.aciertosSospechas ?? 0;
  /* Los premios van siempre en los tres últimos circuitos: con 5 semidioses
     son el 3.º, el 4.º y el 5.º; con 8, el 6.º, el 7.º y el 8.º. */
  const tercioSospechas = Math.max(1, totalSospechas - 2);
  const dosTerciosSospechas = Math.max(tercioSospechas, totalSospechas - 1);
  /* Cada premio se gana una sola vez en la partida: se guarda el día en que
     se ganó para enseñar el tick y si ya se ha recibido. */
  const premiosSospechas = [
    { n: 1, titulo: "+1 sala", umbral: tercioSospechas, dia: privada?.premioSalaSospechas ? (privada?.premioSalaSospechasDia ?? 1) : 0 },
    { n: 2, titulo: "+1 cofre o llave", umbral: dosTerciosSospechas, dia: privada?.recompensaSospechasDia ?? 0 },
    { n: 3, titulo: "+1 augurio", umbral: totalSospechas, dia: privada?.augurioSospechasDia ?? 0 },
  ];
  const otrosSospechas = semidioses.filter((j) => j.id !== tu);
  /* Hasta 4 cambios de sospecha por día en total. */
  const sospechasHechas = privada?.sospechasHechas ?? {};
  const cambiosSospechasHoy = Object.keys(sospechasHechas).filter((k) => sospechasHechas[k] === p.dia).length;
  const limiteSospechasDia = 4;
  const hechaHoy = (id) => sospechasHechas[id] === p.dia;
  const secciones = p.secciones ?? [];
  /* La crónica del día y el nombre griego con el que te ve la mesa. */
  const cronica = p.cronica ?? [];
  /* Visitas de hoy por jugador: quién ya ha hecho cosas en el Olimpo y qué
     botín se ha llevado. Sirve para pintar el número sobre su ficha. */
  const visitasHoyPorJugador = new Map();
  for (const c of cronica) {
    if (Number(c.dia) !== Number(p.dia ?? 1)) continue;
    if (!c.jugadorId) continue;
    if (!visitasHoyPorJugador.has(c.jugadorId)) visitasHoyPorJugador.set(c.jugadorId, []);
    visitasHoyPorJugador.get(c.jugadorId).push(c);
  }
  /* La crónica va por jornadas: el día más nuevo arriba y, dentro, lo último
     primero. */
  /* La crónica personal: solo tus visitas, para que sigas la pista de las
     cajas y llaves que has recogido. */
  /* Los regalos de la fogata verde (altar) no van a «Aprendizaje del Olimpo». */
  const cronicaPersonal = cronica.filter((c) => c.jugadorId === tu && c.tipo !== "regalo");
  const diasCronica = (() => {
    const porDia = new Map();
    for (const c of cronicaPersonal) {
      const d = Number(c.dia) || 0;
      if (!porDia.has(d)) porDia.set(d, []);
      porDia.get(d).push(c);
    }
    return [...porDia.entries()]
      .map(([dia, lista]) => ({ dia, lista: [...lista].reverse() }))
      .sort((a, b) => b.dia - a.dia);
  })();
  /* El tab abierto es el del día en curso; si todavía no tiene crónica, el más
     nuevo. Al cambiar la jornada vuelve sola al día que toca. */
  const diaEnCurso = Number(p.dia ?? 1);
  if (cronicaDiaVisto !== diaEnCurso) {
    cronicaDiaVisto = diaEnCurso;
    cronicaElegida = null;
  }
  const diaCronica =
    diasCronica.find((d) => d.dia === cronicaElegida)?.dia ??
    diasCronica.find((d) => d.dia === diaEnCurso)?.dia ??
    diasCronica[0]?.dia ??
    null;
  const apodosLibres = acciones.filter((a) => a.tipo === "apodo");
  const apodo = privada?.apodo ?? null;
  /* Diez chicos y diez chicas; el que ya lleva otro sale de la lista solo. */
  const gruposApodo = [
    { rot: "Chicos", lista: apodosLibres.filter((a) => a.genero === "chico") },
    { rot: "Chicas", lista: apodosLibres.filter((a) => a.genero === "chica") },
  ];
  const apodoSuelto = apodo && !apodosLibres.some((a) => a.nombre === apodo) ? apodo : null;
  const accionSala = (id) => acciones.find((a) => a.tipo === "entrar_sala" && a.sala === id) ?? null;
  const accionLlave = (id) => acciones.find((a) => a.tipo === "comprar_llave" && a.sala === id) ?? null;
  const accionAhorro = acciones.find((a) => a.tipo === "ahorrar") ?? null;
  const todosAugurios = !!privada?.todosAugurios;
  const rectaFinalActiva = !!privada?.rectaFinal;
  /* R124: con la cuenta atrás empezada solo se ven Augurios y Altares. */
  const enRecta = rectaFinalActiva && !!privada?.rectaFinal?.empezado;
  if (enRecta && cabanaPanelActivo !== "pistas" && cabanaPanelActivo !== "matriz") cabanaPanelActivo = "matriz";
  const salasVisitadas = new Set(privada?.visitadasSiempre ?? []);
  const accionFarol = (dios) => acciones.find((a) => a.tipo === "farol" && a.dios === dios) ?? null;
  const accionAbrir = (numero) =>
    acciones.find((a) => a.tipo === "abrir_cofre" && a.numero === numero) ?? null;
  const accionCaseta = (id) =>
    acciones.find((a) => a.tipo === "esconderse" && a.caseta === id) ?? null;

  const enFarol = (p.fase ?? "dia") === "farol";
  /* Con el farol ya encendido la mesa solo espera a los demás: el linaje y el
     selector se esconden hasta que todos entran en el Olimpo. */
  const soloEspera = enFarol && !!privada?.insignia;
  /* La lista de espera sigue el orden del día: empieza por quien va a jugar
     primero y sigue hacia adelante, igual que los turnos. */
  const ordenEspera = (lista) => {
    const ids = Array.isArray(p.ordenHoy) && p.ordenHoy.length
      ? p.ordenHoy
      : lista.map((j) => j.id);
    const porId = new Map(lista.map((j) => [j.id, j]));
    return ids.map((id) => porId.get(id)).filter(Boolean);
  };
  /* R33: la caseta se elige dentro del turno, en cuanto has gastado tus salas
     del día; hasta que la eliges, el turno no pasa. La fase "escondite" queda
     para las mesas que se quedaron a medias con el sistema viejo. */
  const miTurnoCaseta = p.turno === tu && !!privada?.entroHoy && !privada?.escondite;
  const enEscondite = (p.fase ?? "dia") === "escondite" || miTurnoCaseta;
  const plano = p.campamento ?? null;
  const noche = p.noche ?? null;
  const miNoche = privada?.noche ?? null;
  const miCaseta = privada?.escondite ?? null;
  const faroles = [...acciones.filter((a) => a.tipo === "farol"), ...acciones.filter((a) => a.tipo === "cambiar_farol")];
  /* La insignia del padre va en el centro y las demás casas se abren a los
     lados: primero izquierda y derecha, luego los extremos. */
  const filaInsignias = (propia, todos) => {
    const fila = [null, null, propia ?? null, null, null];
    const otras = (todos ?? []).filter((d) => d !== propia);
    [1, 3, 0, 4].forEach((pos, i) => {
      if (otras[i]) fila[pos] = otras[i];
    });
    return fila;
  };
  const cambios = acciones.filter((a) => a.tipo === "cambiar_farol");
  /* Lo que se está mirando: la que ya llevas, la que has seleccionado o, de
     entrada, la de tu padre. */
  const elegidaActual = () =>
    (eleccionFarol.quien === tu ? eleccionFarol.dios : null) ?? privada?.insignia ?? privada?.linaje ?? null;
  const elegida = elegidaActual();
  const insigniaActual = privada?.insignia ?? privada?.linaje ?? null;
  /* La sala de descanso es la de la insignia que llevas encendida, no la del
     linaje: con el farol de Ares se entra en la sala de los hijos de Ares.
     Una insignia falsa solo cambia la sala a la que entras, no quién eres. */
  const SALA_DE_INSIGNIA = { Zeus: "zeus", Atenea: "atenea", Ares: "ares", Afrodita: "afrodita", Hades: "hades" };
  /* Las cinco casas, aunque no todas tengan hijos en esta mesa: las que no
     juegan se ven apagadas, no desaparecen. */
  const DIOSES_OLIMPO = Object.keys(SALA_DE_INSIGNIA);
  /* De momento todas las salas encienden la misma llama: el color dirá lo que
     pide la sala cuando se decida la mecánica. */
  const LLAMA_SALA = privada?.fogataRoja ? "llama-rojo" : privada?.fogataVerde ? "llama-verde" : privada?.fogataAzul ? "llama-azul" : "llama-oro";
  /* Cómo se llama la fogata que arde ese día, para el rótulo de la sala. */
  const FOGATA_DE_LLAMA = {
    "llama-oro": "fogata amarilla",
    "llama-rosa": "fogata rosa",
    "llama-azul": "fogata azul",
    "llama-rojo": "fogata roja",
    "llama-verde": "fogata verde",
  };
  const FOGATA_ETIQUETA_SALA = {
    "llama-oro": "fogata amarilla",
    "llama-rosa": "fogata rosa",
    "llama-azul": "fogata azul - sala extra",
    "llama-rojo": "fogata roja - traición",
    "llama-verde": "FOGATA VERDE REGALO",
  };
  const salaDeInsignia = SALA_DE_INSIGNIA[insigniaActual] ?? null;
  /* Quiénes están en esta sala: los que llevan encendido este mismo farol. */

  /* Solo las casas con hijos en la mesa: la insignia de una casa vacía no
     lleva a ninguna sala del dios. */
  const casas = Array.isArray(p.casas) && p.casas.length ? p.casas : Object.keys(COLOR_DIOS);
  const libres = salas.filter((s) => !s.premium || s.abierta).length;
  const cerradas = salas.length - libres;
  const reto = privada?.reto ?? null;
  const saqueo = privada?.saqueo ?? null;
  const hiloBloqueado = privada?.hiloBloqueado ?? null;
  const balanza = privada?.balanza ?? null;
  const escapada = privada?.escapada ?? null;
  const eco = privada?.eco ?? null;
  const peso = privada?.peso ?? null;
  const dios = privada?.dios ?? null;
  /* Lo que te has llevado en la última prueba: se enseña al cerrarla. */
  const resultado = privada?.ultimoBotin ?? null;
  /* Regalo del padre (ayuda al rezagado): la sala real cambia su imagen por la
     del padre y muestra los augurios en vez de la prueba. */
  const diosRegalo = resultado?.padre ? { tipo: "ayuda", img: "sala-dios-ayuda", augurios: resultado.augurios ?? [] } : null;
  const diosActivo = dios ?? diosRegalo;
  /* Dentro de una sala el menú se apaga salvo la bolsa: solo se sale de la
     sala registrando, parando el pulso o eligiendo montón. */
  const enSala = !!(reto || saqueo || balanza || escapada || eco || peso || diosActivo || sandbox?.tipo === "hilo" || hiloBloqueado);

  /* La guía del turno: las dos salas, la sala del dios y la noche. Es el hilo
     del día, para no tener que recordar en qué punto estás. */
  /* R116: el tope del día va con la insignia puesta —dos con la de tu padre,
     una de farol—. El servidor manda el número para no duplicar la regla. */
  const topeSalas = Math.max(1, Number(privada?.topeSalas ?? 2));
  const entradasHoy = privada?.entroHoy
    ? topeSalas
    : Math.min(topeSalas, Number(privada?.entradas ?? 0));
  /* Los pasos del día solo se enseñan cuando te toca: mientras esperas, la
     tira ya dice quién juega y la guía no es asunto tuyo. */
  /* R117: por la noche la guía cambia de pasos. Si el farsante decide robar,
     marca primero a quién y después elige su caseta; robar es opcional. */
  const milCaseta = !!(privada?.escondite || casetaNoche);
  const marcados = (privada?.robo ?? []).length;
  /* Si no hay nadie más con su insignia, el farsante no tiene a quién robar y
     la noche se le queda en la caseta. */
  const hayGenteEnSala = semidioses.some(
    (j) =>
      j.id !== tu &&
      j.insignia &&
      String(j.insignia).toLowerCase() === String(insigniaActual ?? "").toLowerCase()
  );
  /* Fogata roja: hasta cambiar la insignia no se ofrece el robo. */
  const cambioRojoPendiente = !!(privada?.fogataRojaObligado && !privada?.cambioInsigniaPendiente);
  /* R117: acciones de robo de esta noche (farsante o Manos de ladrón). */
  const robos = acciones.filter((a) => a.tipo === "robar");
   const yaRobo = privada?.robo ?? [];
   const roboEnCurso = robos.length > 0 && yaRobo.length < robos.length;
  /* Fogata azul: el hijo de esa casa ve su regalo (una sala extra) en el
     bloque de abajo, hasta que pasa a robar. */
  const esHijoAzul = !!privada?.fogataAzul && String(privada?.insignia ?? "").toLowerCase() === String(privada?.fogataAzulDios ?? "").toLowerCase();
  const roboPasado = roboEnCurso || yaRobo.length > 0;
  /* Mientras el hijo de la fogata azul no recoja su regalo, el robo espera
     (igual que con el regalo de la fogata verde). */
  const regaloAzulPendiente = esHijoAzul && !!privada?.regaloAzul;
  /* Hijo de la fogata verde: lo es solo quien lleva la insignia de esa casa
     (o quien aún tiene el regalo de hoy pendiente), no todo el mundo. */
  const esHijoVerde = !!privada?.fogataVerde || !!privada?.regaloVerde;
  /* El stepper manda: las acciones de un paso solo salen cuando es el paso actual. */
  const regaloVerdePendiente = !!privada?.regaloVerde;
  const puedeRobarAhora = roboEnCurso && !regaloVerdePendiente && !regaloAzulPendiente && !cambioRojoPendiente;
  const puedeElegirNoche = !roboEnCurso && !regaloVerdePendiente && !regaloAzulPendiente && !cambioRojoPendiente;
  /* Avisos privados de este jugador. */
  const avisosRecientes = (privada?.avisos ?? []).slice(-5);
  /* Guía unificada del turno: los mismos pasos en el Olimpo y en la sala,
     personalizados por insignia (tope de salas) y por rol (el farsante roba).
     Las fogatas añaden su propio paso: roja → cambiar insignia; verde → regalo. */
  const mostrarGuia = p.turno === tu || enEscondite || enFarol;
  /* Panteón y fogata se unifican en un solo slot: "Panteón:" arriba y la
     fogata que toque (roja o verde) debajo. */
  const fogatasPanteon = [];
  if (privada?.fogataRoja) fogatasPanteon.push("fogata roja");
  if (privada?.fogataVerde) fogatasPanteon.push("fogata verde");
  const panteonHecho = !!casetaNoche
    && (!privada?.fogataRoja || !privada?.fogataRojaObligado || !!privada?.cambioInsigniaPendiente)
    && (!privada?.fogataVerde || !privada?.regaloVerde);
  const panteonAhora = (!!privada?.entroHoy && !casetaNoche)
    || (casetaNoche && !!privada?.fogataRojaObligado && !privada?.cambioInsigniaPendiente)
    || (casetaNoche && !!privada?.fogataVerde && !!privada?.regaloVerde);
  const nocheAhora = (!!casetaNoche || (privada?.insigniaFalsa && !hayGenteEnSala)) && !milCaseta && panteonHecho;
  /* Lista de acciones del panteón para el subtexto del paso "Panteón". */
  const accionesPanteon = [];
  if (privada?.fogataRojaObligado) accionesPanteon.push("Cambio insignia");
  if (esHijoVerde) accionesPanteon.push("Regalo");
  if (privada?.insigniaFalsa && hayGenteEnSala) accionesPanteon.push("Robo");
  const acusPendientesGuia = privada?.acusacionesPendientes ?? [];
  if (acusPendientesGuia.length) accionesPanteon.push("Acusación");
  /* Título del paso Panteón: "PANTEÓN · FOGATA ROJA/VERDE" en color. */
  const estFogata = "display:inline-block;padding:0 4px;border-radius:4px;background:rgba(0,0,0,.5)";
  const partesTituloPanteon = ["PANTEÓN"];
  if (privada?.fogataRoja) partesTituloPanteon.push(`<span style="color:#e77a5a;${estFogata}">FOGATA ROJA</span>`);
  if (privada?.fogataVerde) partesTituloPanteon.push(`<span style="color:#40c9a2;${estFogata}">FOGATA VERDE</span>`);
  if (privada?.fogataAzul) partesTituloPanteon.push(`<span style="color:#6cf;${estFogata}">FOGATA AZUL</span>`);
  if (!privada?.fogataRoja && !privada?.fogataVerde && !privada?.fogataAzul) {
    partesTituloPanteon.push(`<span style="color:#e6c169;${estFogata}">FOGATA AMARILLA</span>`);
  }
  const tituloPanteon = partesTituloPanteon.map((parte) => `<span class="ol-guia-panteon-parte">${parte}</span>`).join("<span class=\"ol-guia-panteon-punto\"> · </span>");
  /* Stepper de arriba: 3 fases ancho completo: Olimpo, Panteón, Noche. */
  const pasosGuia = [
    { etiqueta: "OLIMPO", sub: `Pruebas ${entradasHoy}/${topeSalas}`, hecho: !!privada?.entroHoy, ahora: !privada?.entroHoy },
    { etiqueta: `<span class="ol-guia-panteon">${tituloPanteon}</span>`, sub: accionesPanteon.join(", "), hecho: panteonHecho, ahora: panteonAhora },
    { etiqueta: "NOCHE", sub: "Casetas", hecho: !!milCaseta, ahora: nocheAhora },
  ];
  /* Lo ganado al empezar el día, con su motivo. */
  const hoyTienes = (privada?.recompensasHoy ?? [])
    .map((r) => {
      const motivo = r.motivo ? ` por ${r.motivo}` : "";
      if (r.tipo === "sala") return `Tienes una sala más${motivo}.`;
      if (r.tipo === "cofre") return `Tienes el cofre ${r.numero}${motivo}.`;
      if (r.tipo === "llave") return `Tienes la llave ${r.numero}${motivo}.`;
      if (r.tipo === "augurio") return `Tienes el augurio ${r.numero}${motivo}.`;
      return "";
    })
    .filter(Boolean);
  const bloqueHoy = hoyTienes.length
    ? `<div class="ol-hoy-tienes">
        <p class="ol-hoy-tienes-tit">Lo que tienes hoy</p>
        <ul>${hoyTienes.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      </div>`
    : "";
  const guia = mostrarGuia
    ? `<div class="ol-guia ol-guia-fases" role="group" aria-label="El día de hoy">
${pasosGuia
  .map((paso, i) => {
    const cls = paso.hecho ? "hecho" : paso.ahora ? "ahora" : "";
    const icono = paso.hecho ? "✓" : String(i + 1);
    return `    <span class="ol-guia-paso ${cls}"><i>${icono}</i><span class="ol-guia-paso-txt">${paso.etiqueta}${paso.sub ? `<span class="ol-guia-paso-sub">${esc(paso.sub)}</span>` : ""}</span></span>`;
  })
  .join("\n")}
  </div>${bloqueHoy}`
    : "";

  /* Stepper de acciones del panteón: guía por los pasos obligatorios que hay
     que hacer dentro de la sala (cambiar insignia, recoger regalo, robar,
     votar acusación, pasar la noche). Solo se muestra en la sala. */
  const pasosAcciones = [];
  if (privada?.fogataRojaObligado) {
    pasosAcciones.push({ etiqueta: "Cambiar insignia", hecho: !!privada?.cambioInsigniaPendiente, ahora: !privada?.cambioInsigniaPendiente });
  }
  if (esHijoVerde) {
    pasosAcciones.push({ etiqueta: "Recoger regalo", hecho: !privada?.regaloVerde, ahora: !!privada?.regaloVerde });
  }
  if (esHijoAzul) {
    const azulHecho = !privada?.regaloAzul || !!privada?.escondite;
    pasosAcciones.push({ etiqueta: "Regalo sala", hecho: azulHecho, ahora: !azulHecho });
  }
  if (robos.length) {
    /* El farsante (o quien lleva las Manos) marca a quién roba antes de
       elegir caseta. */
    /* El paso de robo no acaba hasta marcar a todos los que se pueden robar
       (uno si hay una persona en la sala, dos si hay dos o más): si no, al
       marcar solo a una se cerraba el bloque de robo y no salía ni acciones
       libres ni la caseta. */
    pasosAcciones.push({ etiqueta: "A quién robo", hecho: marcados >= robos.length, ahora: false });
  }
  const acusadosHoy = new Set(privada?.acusadosHoy ?? []);
  const hayGenteAcusable = semidioses.some(
    (j) =>
      j.id !== tu &&
      !acusadosHoy.has(j.id) &&
      j.insignia &&
      String(j.insignia).toLowerCase() === String(insigniaActual ?? "").toLowerCase()
  );
  const hayObjetosUsables = (acciones ?? []).some((a) => a.tipo === "usar_objeto" && ["cristal", "antorcha", "manos", "escudo", "daga", "balanza", "mascara", "espejo"].includes(a.objeto));
  /* El stepper no puede pedir una acusación que el motor no ofrece (sin
     dracmas, siendo farsante o con la acusación del día ya hecha): si no,
     el paso queda pendiente para siempre y tapa la caseta de la noche. */
  const hayAcusacionUsable = (acciones ?? []).some((a) => a.tipo === "acusar_impostor" || a.tipo === "acusar_directo");
  const cambioOpcionalDisponible = !privada?.fogataRojaObligado && (privada?.dracmas ?? 0) >= 5 && (acciones ?? []).some((a) => a.tipo === "cambiar_farol");
  const retos = (acciones ?? []).filter((a) => a.tipo === "retar");
  const retoDisponible = retos.length > 0;
  if (hayAcusacionUsable || hayObjetosUsables || cambioOpcionalDisponible || retoDisponible) {
    pasosAcciones.push({ etiqueta: "Acciones libres", hecho: !hayAcusacionUsable && !hayObjetosUsables && !cambioOpcionalDisponible && !retoDisponible, ahora: false });
  }
  const acusPendientesAcc = privada?.acusacionesPendientes ?? [];
  if (acusPendientesAcc.length) {
    pasosAcciones.push({ etiqueta: "Votar acusación", hecho: false, ahora: false });
  }
  if (!privada?.escondite) {
    pasosAcciones.push({ etiqueta: "Elegir caseta (noche)", hecho: false, ahora: false });
  }
  /* El paso activo es el primer paso no hecho (secuencial). */
  const primerNoHecho = pasosAcciones.findIndex((p) => !p.opcional && !p.hecho);
  if (primerNoHecho >= 0) pasosAcciones[primerNoHecho].ahora = true;
  const todosHechos = pasosAcciones.length > 0 && pasosAcciones.every((p) => p.hecho);
  /* Paso activo del stepper secundario: el primero no hecho. Si todo está
     hecho, no hay paso activo. */
  const primerNoHechoIdx = pasosAcciones.findIndex((p) => !p.opcional && !p.hecho);
  const pasoActivo = primerNoHechoIdx >= 0 ? pasosAcciones[primerNoHechoIdx].etiqueta : null;
  /* El stepper no se esconde: cuando no toca se ve atenuado al 60%. */
  const guiaAccionesApagada = !(enEscondite && !!privada?.entroHoy);
  const guiaAcciones = pasosAcciones.length
    ? (todosHechos
        ? `<div class="ol-guia ol-guia-compacta" role="group" aria-label="Acciones del panteón"><span class="ol-guia-paso ahora"><i>✓</i><span class="ol-guia-paso-txt">Todo listo</span></span></div>`
        : `<div class="ol-guia ol-guia-compacta" role="group" aria-label="Acciones del panteón">
${pasosAcciones
  .map((paso, i) => {
    const cls = paso.hecho ? "hecho" : paso.ahora ? "ahora" : "";
    const icono = paso.hecho ? "✓" : String(i + 1);
    return `    <span class="ol-guia-paso ${cls}"><i>${icono}</i><span class="ol-guia-paso-txt">${esc(paso.etiqueta)}</span></span>`;
  })
  .join("\n")}
  </div>`)
    : "";

  /* La estancia es una página aparte: su cuadro al fondo y las piezas encima,
     en los cinco arcos y en las dos mesas que están pintados en la lámina. Las
     dos salas hechas comparten encuadre, así que valen las mismas coordenadas. */
  const ESTANCIA_IMG = {
    "sala-1": "la-estigia",
    "sala-2": "eliseo-eco",
    "sala-3": "el-tartaro-ataque",
    "sala-4": "el-averno",
    "sala-5": "el-erebo",
    "sala-6": "el-laberinto",
    "sala-7": "la-atlantida",
    "sala-8": "flegetonte-eco",
    "sala-9": "el-lete",
    "sala-10": "el-parnaso",
    "sala-11": "delfos-ataque",
    "sala-12": "el-caos",
  };
  /* Las salas de dos modos tienen dos láminas: la de ataque y la del
     laberinto. Manda el cuerpo que se está mirando. */
  const ESTANCIA_IMG_CUERPO = {
    "sala-3:pulso": "el-tartaro-ataque",
    "sala-3:escapada": "el-tartaro-laberinto",
    "sala-11:pulso": "delfos-ataque",
    "sala-11:escapada": "delfos-laberinto",
    /* Las salas de eco: una lámina cada una, con sus diez discos. */
    "sala-2:eco": "eliseo-eco",
    "sala-8:eco": "flegetonte-eco",
  };
  /* Al cerrar la prueba la sala sigue detrás del modal de la recompensa. */
  const estancia =
    saqueo ?? balanza ?? reto ?? escapada ?? eco ?? peso ?? diosActivo ?? (sandbox?.tipo === "hilo" ? { sala: sandbox.sala, nombre: sandbox.nombre } : null) ?? (hiloBloqueado ? hiloBloqueado : null) ?? (resultado ? { sala: resultado.sala, nombre: resultado.nombre } : null);
  /* Qué cuerpo de la sala se está mirando: el del banco de pruebas si se está
     probando desde ahí y, si no, el de la prueba abierta de verdad (ataque,
     laberinto o eco). El Tártaro y Delfos entran por ataque, no por el banco. */
  const cuerpoEstancia = sandbox?.tipo || (reto ? "pulso" : escapada ? "escapada" : eco ? "eco" : "");
  const escena = diosActivo
    ? diosActivo.img
    : (estancia
        ? ESTANCIA_IMG_CUERPO[`${estancia.sala}:${cuerpoEstancia}`] ?? ESTANCIA_IMG[estancia.sala] ?? null
        : null);
  /* Todo medido sobre la lámina de 887 px y pasado a % del ancho: así el
     overlay se encoge y se estira con la imagen, sin números en píxeles. */
  const ARCOS = [12.9, 31.5, 50.2, 68.9, 87.5];
  /* Los dos sacos de la balanza, en cuadrados iguales; cada centro, movido a
     ojo sobre la lámina: A un poco a la izquierda, B un poco a la derecha. */
  const MESAS = [
    { x: 28.6, w: 20 },
    { x: 70.8, w: 20 },
  ];
  /* Qué bolsa hay en cada hornacina: se barajan las diez del set y se toman
     cinco. La semilla es la sala y el día, así que el reparto es al azar pero
     no salta cada vez que se repinta la página. */
  const bolsas = (() => {
    const idx = Array.from({ length: 10 }, (_, i) => i);
    let h = 2166136261;
    for (const ch of `${estancia?.sala ?? ""}|${p.dia ?? 1}`) {
      h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    }
    for (let i = idx.length - 1; i > 0; i--) {
      h = (Math.imul(h, 1103515245) + 12345) >>> 0;
      const j = h % (i + 1);
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx;
  })();
  const romano = (i) => ["I", "II", "III", "IV", "V", "VI", "VII"][i] ?? String(i + 1);
  /* Lo que queda dentro de esta estancia, en etiquetas al lado del nombre. */
  const dentroEstancia = estancia
    ? (privada?.reparto ?? []).find((r) => r.sala === estancia.sala) ?? null
    : null;
  /* Un círculo con la imagen de la pieza y el número al lado. Solo sale si hay
     algo, y no lleva ningún icono encima: la imagen va sola. */
  /* La tarjeta de la prueba: qué hay que hacer para llevarse lo que hay. */
  const prueba = saqueo
    ? {
        titulo: "El Don de los Elegidos",
        texto: "",
        ayuda: `Para realizar la prueba tienes que elegir ${saqueo.elige} de los ${saqueo.huecos} objetos que se muestran y darle a Finalizar prueba para obtener la recompensa.`,
      }
    : balanza
      ? { titulo: "La Balanza de Minos", texto: "", ayuda: "Para realizar la prueba tienes que seleccionar una de las dos bolsas, pulsando encima de ella, y a continuación darle a Finalizar prueba para ver tu resultado." }
      : reto
        ? {
            titulo: "La estocada certera",
            texto: "",
            ayuda: "Tienes que dar tres estocadas. Cada parada cuenta si la detienes dentro de la franja dorada: con las tres dentro, la fiera cae y te llevas la sala entera; si fallas una, te llevas la mitad de lo que hay, hacia abajo.",
          }
        : eco
          ? {
              titulo: "Los ecos del destino",
              texto: "",
              ayuda: `Pulsa Empezar en el centro de la sala: verás una cuenta atrás de tres y después los discos de latón se encenderán en un orden. Repítelo tocándolos en ese mismo orden, los ${ECOS} del tirón. Un disco equivocado se pone rojo y el eco sigue, pero ya no cuenta. Con los ${ECOS} bien te llevas la sala entera; si fallas alguno, te llevas la mitad de lo que hay, hacia abajo.`,
            }
          : peso
            ? {
                titulo: "La Pesada de Zeus",
                texto: "",
                ayuda: `Pulsa Empezar: verás la cuenta atrás de tres y después las piezas sobre la lámina. Son dos rondas: en la primera tienes ${TIEMPO_PESO / 1000} segundos para tocar las piezas que sumen justo la cifra que marca la vasija —ni una más— y darle a Pesar; la segunda pide más y da cinco segundos. Con las dos rondas bien te llevas la sala entera; si fallas alguna o se acaba el tiempo, te llevas la mitad de lo que hay, hacia abajo.`,
              }
            : null;
  /* La barra del pulso, con su espada. Va encima de la lámina cuando la sala
     tiene lámina, para ver a la fiera y la franja a la vez. */
  const pulsoHTML = reto
    ? `<section class="ol-pulso">
          <div class="ol-barra" data-barra>
            <div class="ol-franja" data-franja></div>
            <div class="ol-marca" data-marca><img src="/app/juegos/olimpo/img/estancias/sword.png" alt="" width="128" height="686" /></div>
          </div>
          <div class="ol-pulso-pie">
            <p class="ol-nota" data-paso>Golpe 0 de 3</p>
            <button class="ol-parar" type="button" data-parar>¡Estocada!</button>
            <p class="ol-nota ol-pulso-aciertos" data-aciertos></p>
          </div>
        </section>`
    : "";
  const cuenta = (n, imagen, etiqueta) =>
    !n
      ? ""
      : `<span class="ol-escena-cuenta" title="${esc(`${n} ${etiqueta}`)}">
          <span class="ol-escena-circulo">${imagen ? `<img src="${imagen}" alt="" width="128" height="128" onerror="this.remove()" />` : ""}</span>
          <b>${n}</b>
        </span>`;
  const file = (n) => String(n).padStart(2, "0");
  /* La lámina de una pieza: cofres y llaves se ven como son, no como un icono. */
  const piezaImg = (tipo, n) =>
    `<img class="ol-inv-slot-img" src="/app/juegos/olimpo/img/cofres-y-llaves/${tipo}-${file(n)}.webp" alt="${tipo === "cofre" ? "caja" : "llave"} ${n}" width="256" height="256" loading="lazy" onerror="this.style.display='none'" />`;
  /* Cajas y llaves van por piezas: una ficha cuadrada por cada una, con su
     imagen y sin número. Lo que no hay, no ocupa sitio. */
  const ficha = (imagen, etiqueta, clase = "") =>
    `<span class="ol-escena-ficha${clase ? " " + clase : ""}" title="${esc(etiqueta)}"><img src="${imagen}" alt="" width="128" height="128" onerror="this.remove()" /></span>`;
  /* La recompensa: una bolsa por escondite registrado. La bolsa va encima y lo
     que llevaba debajo; la bolsa se difumina y deja ver el contenido. */
  /* La pantalla de la recompensa dice si la estocada entró o no (R93). */
  const veredicto =
    resultado?.tipo === "pulso"
      ? `Has acertado ${resultado.verdes ?? 0} de 3.`
      : resultado?.tipo === "eco"
        ? `Has seguido ${resultado.verdes ?? 0} de ${ECOS} ecos.`
        : resultado?.tipo === "peso"
          ? `Has acertado ${resultado.verdes ?? 0} de ${resultado.meta ?? 0} pesadas.`
          : "";
  const firmaRecompensa = resultado
    ? JSON.stringify([
        resultado.sala,
        resultado.tipo,
        resultado.abiertos ?? [],
        resultado.cofres ?? [],
        resultado.llaves ?? [],
        resultado.dracmas ?? 0,
      ])
    : null;
  const animarRecompensa = !!firmaRecompensa && firmaRecompensa !== recompensaVista;
  /* Sin recompensa en pantalla se vuelve a empezar: la siguiente se anima. */
  recompensaVista = firmaRecompensa;
  const recompensa = resultado?.sinRecompensa
    ? `<section class="ol-rec-tarjeta">
          <h3 class="ol-rec-titulo">Sin recompensa</h3>
          <p class="ol-rec-veredicto">Has traicionado a tu dios: esta sala no te da nada.</p>
          <button class="ol-parar ol-llevar" type="button" data-guardar>${!privada?.entroHoy ? "Siguiente sala →" : "Continuar"}</button>
        </section>`
    : resultado
    ? `<section class="ol-rec-tarjeta">
          <h3 class="ol-rec-titulo">Tu recompensa</h3>
          ${veredicto ? `<p class="ol-rec-veredicto">${esc(veredicto)}</p>` : ""}
          <img class="ol-rec-flecha" src="/app/juegos/olimpo/img/ui/long-arrow.png" alt="" width="256" height="64" />
          <div class="ol-rec-slots${animarRecompensa ? "" : " ya-vista"}" style="grid-template-columns:repeat(${Math.max(1, resultado.abiertos?.length ?? 0)},minmax(0,1fr))">
            ${(resultado.abiertos ?? []).map((a, i) => {
              const dentro = [
                ...(a.llaves ?? []).map((n) => ficha(`/app/juegos/olimpo/img/cofres-y-llaves/llave-${file(n)}.webp`, `llave ${n}`)),
                ...(a.cofres ?? []).map((n) => ficha(`/app/juegos/olimpo/img/cofres-y-llaves/cofre-${file(n)}.webp`, `caja ${n}`)),
                cuenta(a.dracmas, "/app/juegos/olimpo/img/iconos/dracma.png", "dracmas"),
                ...(a.claves ?? []).map((clave) => ficha(`/app/juegos/olimpo/img/objetos/${clave}.webp`, clave)),
              ].join("");
              const nBolsa = bolsas[a.hueco ?? i] ?? bolsas[i] ?? i;
              /* Las bolsas son las del saqueo y se abren de izquierda a derecha,
                 una a una, con aire entre una y otra. */
              const espera = i * 0.9;
              /* Con solo cajas o llaves no hay recuadro: la pieza es el cuadrado. */
              const soloFichas =
                (a.cofres?.length ?? 0) + (a.llaves?.length ?? 0) > 0 &&
                !a.dracmas &&
                !(a.claves?.length ?? 0);
              return `<div class="ol-rec-slot" style="--d:${espera.toFixed(1)}s">
                <span class="ol-rec-contenido${soloFichas ? " con-fichas" : ""}">${dentro || `<span class="ol-rec-vacia">Vacía</span>`}</span>
                <img class="ol-rec-bolsa" src="/app/juegos/olimpo/img/bolsas/bolsa-${String(nBolsa + 1).padStart(2, "0")}.webp?v=1" alt="Bolsa ${i + 1}" width="256" height="256" />
              </div>`;
            }).join("")}
          </div>
          <img class="ol-rec-flecha ol-rec-flecha-bot" src="/app/juegos/olimpo/img/ui/long-arrow.png" alt="" width="256" height="64" />
          <button class="ol-parar ol-llevar" type="button" data-guardar>Guardar en la bolsa</button>
        </section>`
    : "";
  /* Izquierda: llaves y cajas. Derecha: dracmas y objetos. En una sala no hay
     más de cinco piezas, así que, si hay más de tres, las tres primeras se
     quedan a la izquierda y el resto a la derecha: el nombre de la sala nunca
     queda tapado. */
  const piezasIzquierda = dentroEstancia
    ? [
        ...dentroEstancia.llaves.map((n) =>
          ficha(`/app/juegos/olimpo/img/cofres-y-llaves/llave-${file(n)}.webp`, `llave ${n}`, "llave-caja"),
        ),
        ...dentroEstancia.cofres.map((n) =>
          ficha(`/app/juegos/olimpo/img/cofres-y-llaves/cofre-${file(n)}.webp`, `caja ${n}`, "llave-caja"),
        ),
      ]
    : [];
  const piezasDerecha = dentroEstancia
    ? [
        ...(dentroEstancia.dracmas
          ? [cuenta(dentroEstancia.dracmas, "/app/juegos/olimpo/img/iconos/dracma.png", "dracmas")]
          : []),
        ...(dentroEstancia.claves ?? []).map((clave) =>
          ficha(`/app/juegos/olimpo/img/objetos/${clave}.webp`, clave),
        ),
      ]
    : [];
  const piezas = [...piezasIzquierda, ...piezasDerecha];
  const cuentasIzquierda = (piezas.length > 3 ? piezas.slice(0, 3) : piezasIzquierda).join("");
  const cuentasDerecha = (piezas.length > 3 ? piezas.slice(3) : piezasDerecha).join("");
  const textoMonton = (m) => {
    const piezas = [
      ...m.cofres.map((n) => `caja ${n}`),
      ...m.llaves.map((n) => `llave ${n}`),
      ...m.objetos.map((o) => String(o)),
    ];
    if (m.dracmas) piezas.push(`${m.dracmas} dracmas`);
    return piezas.length ? piezas.join(" · ") : "vacío";
  };
  /* Lo que se llevó una visita, dicho en corto: «2 dracmas, una caja y una
     llave». Sin nada, la línea dice que no encontró nada. */
  const listaBotin = (b) => {
    const partes = [];
    const cuenta = (n, uno, varios) => {
      if (n === 1) partes.push(uno);
      else if (n > 1) partes.push(`${n} ${varios}`);
    };
    cuenta(b?.dracmas ?? 0, "1 dracma", "dracmas");
    cuenta((b?.cofres ?? []).length, "una caja", "cajas");
    cuenta((b?.llaves ?? []).length, "una llave", "llaves");
    for (const o of b?.objetos ?? []) partes.push(String(o));
    if (!partes.length) return "";
    return partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}`;
  };
  const textoVisita = (c) => {
    if (c.texto) return c.texto;
    if (c.tipo === "regalo") {
      const que = listaBotin(c.botin);
      return que ? `recogió ${que} del altar.` : `recogió un regalo del altar.`;
    }
    if (c.tipo === "padre") {
      return `recibió la visita de su padre.`;
    }
    const verbo = c.jugadorId === tu ? "Has entrado en" : "entró en";
    return `${verbo} ${c.salaNombre ?? "una sala"}.`;
  };

  /* Realizar pruebas: al cerrar la primera sala se entra solo en la segunda. */
  if (enSala) pruebaAbierta = true;
  const bolsa = privada?.bolsa ?? { cofres: [], llaves: [], objetos: [] };
  const estante = privada?.estante ?? { cofres: [], llaves: [], objetos: [] };
  const tieneHilo = (bolsa?.objetos ?? []).some((o) => (o?.clave ?? o) === "hilo");
  const tieneAntorcha = (bolsa?.objetos ?? []).some((o) => (o?.clave ?? o) === "antorcha");
  let pistas = privada?.pistas ?? [];
  const dichos = privada?.dichos ?? [];
  const abiertos = Array.isArray(privada?.abiertos)
    ? privada.abiertos
    : (privada?.pistas ?? []).filter((p) => p.origen === "cofre").map((p) => p.numero);
  const auguriosTengo = new Set([...pistas.map((x) => x?.numero), ...abiertos]);
  const usadosCofres = privada?.usados?.cofres ?? [];
  const usadosLlaves = privada?.usados?.llaves ?? [];
  const fraguaSelArr = (tipo) => (tipo === "cofre" ? fraguaSelCofres : fraguaSelLlaves);
  const fraguaSelTodosIguales = (tipo) => { const s = fraguaSelArr(tipo); return s.length >= 2 && s.every((n) => n === s[0]); };
  const fraguaListo = (tipo) => { const s = fraguaSelArr(tipo); if (s.length === 0) return false; const allSame = s.every((n) => n === s[0]); const min = allSame ? 2 : 3; return s.length >= min; };
  const cofresDups = (() => {
    const lista = [...(bolsa?.cofres ?? []), ...(estante?.cofres ?? []), ...usadosCofres].map((i) => i?.numero ?? i);
    const counts = new Map();
    for (const n of lista) counts.set(n, (counts.get(n) ?? 0) + 1);
    return new Set([...counts.entries()].filter(([, c]) => c >= 2).map(([n]) => n));
  })();
  const llavesDups = (() => {
    const lista = [...(bolsa?.llaves ?? []), ...(estante?.llaves ?? []), ...usadosLlaves].map((i) => i?.numero ?? i);
    const counts = new Map();
    for (const n of lista) counts.set(n, (counts.get(n) ?? 0) + 1);
    return new Set([...counts.entries()].filter(([, c]) => c >= 2).map(([n]) => n));
  })();
  const COSTE_FORJA = 2;
  const misDracmas = privada?.dracmas ?? 0;
  const fraguaLista = (tipo) => [...(bolsa?.[tipo] ?? []), ...(estante?.[tipo] ?? []), ...(tipo === "cofres" ? usadosCofres : usadosLlaves)].map((i) => i?.numero ?? i);
  const fraguaPuede = (tipo) => {
    const lista = fraguaLista(tipo);
    const counts = new Map();
    for (const n of lista) counts.set(n, (counts.get(n) ?? 0) + 1);
    /* Dos piezas iguales o tres distintas. */
    const receta = [...counts.values()].some((c) => c >= 2) || counts.size >= 3;
    const enInv = new Set(lista);
    const total = p.pistasTotales ?? 0;
    let falta = false;
    for (let n = 1; n <= total; n++) if (!enInv.has(n)) { falta = true; break; }
    const pago = misDracmas >= COSTE_FORJA;
    return { receta, falta, pago };
  };
  const fraguaCofreEstado = fraguaPuede("cofres");
  const fraguaLlaveEstado = fraguaPuede("llaves");
  const fraguaCofre = fraguaCofreEstado.receta && fraguaCofreEstado.falta && fraguaCofreEstado.pago;
  const fraguaLlave = fraguaLlaveEstado.receta && fraguaLlaveEstado.falta && fraguaLlaveEstado.pago;
  const abribles = (() => {
    /* Solo el estante (lo que sobrevivió la noche) es abrible: la bolsa aún
       no ha pasado la noche y no puede abrirse antes. */
    const nums = new Set((estante?.cofres ?? []).map((i) => i.numero));
    const llaves = new Set((estante?.llaves ?? []).map((i) => i.numero));
    /* Si ya tienes el augurio, aunque venga del padre o de una recompensa, el
       cofre no se abre: cofre y llave se quedan en el arcón para forjar. */
    return [...nums].filter((n) => llaves.has(n) && !auguriosTengo.has(n));
  })();
  const cofresUsados = usadosCofres.slice().sort((a, b) => a.numero - b.numero);
  const llavesUsadas = usadosLlaves.slice().sort((a, b) => a.numero - b.numero);
  const cofresEstante = estante.cofres.filter((c) => !abribles.includes(c.numero)).slice().sort((a, b) => a.numero - b.numero);
  const llavesEstante = estante.llaves.filter((l) => !abribles.includes(l.numero)).slice().sort((a, b) => a.numero - b.numero);
  fraguaItemsCofres = [...cofresEstante, ...cofresUsados];
  fraguaItemsLlaves = [...llavesEstante, ...llavesUsadas];

  const cosas = (lista, etiqueta) =>
    lista.length
      ? lista
          .map((c) => {
            const abrir = c.numero ? accionAbrir(c.numero) : null;
            return `
              <div class="ol-cosa">
                <span class="punto" style="background:${esc(c.hex ?? "var(--oro-suave)")}"></span>
                <span class="nombre">${esc(c.color ? `${etiqueta} ${c.numero} · ${c.color}` : c.nombre ?? etiqueta)}</span>
                ${abrir ? `<button type="button" data-abrir="${c.numero}">Abrir</button>` : ""}
              </div>`;
          })
          .join("")
      : "";

  /* Quiénes están en esta sala: los que llevan encendido este mismo farol. Se
     mira aquí, cuando los faroles del taller ya están repartidos. */
  /* Lo que pasó en la noche: si ya hay visita, el modal enseña al monstruo. */
  const visitaNoche = noche?.visita ?? [];
  /* Lo que la noche te ha dejado: lo que se llevó de tu caseta y lo que
     amanece guardado en el arcón. */
  /* La pantalla del amanecer: la bolsa tal y como estaba al empezar la noche,
     con lo que se han llevado tachado, y lo que te has traído si robaste. */
  const slotNoche = (item) => {
    const img =
      item.tipo === "cofre"
        ? piezaImg("cofre", item.numero)
        : item.tipo === "llave"
          ? piezaImg("llave", item.numero)
          : item.tipo === "dracma"
            ? `<img class="ol-inv-slot-img" src="/app/juegos/olimpo/img/iconos/dracma.png" alt="dracma" width="128" height="128" />`
            : item.tipo === "objeto"
              ? `<img class="ol-inv-slot-img" src="/app/juegos/olimpo/img/objetos/${esc(item.clave)}.webp" alt="${esc(item.nombre ?? item.clave)}" width="128" height="128" />`
              : `<span class="ol-inv-slot-ico">✦</span>`;
    return `<div class="ol-inv-slot${item.robado ? " robado" : ""}" title="${esc(item.nombre ?? "")}">${img}${item.robado ? `<span class="ol-robado-etiq">robado</span>` : ""}</div>`;
  };
  const itemsDeBolsa = (caja) => [
    ...(caja?.cofres ?? []).map((c) => { const n = c?.numero ?? c; return { tipo: "cofre", numero: n, nombre: `caja ${n}` }; }),
    ...(caja?.llaves ?? []).map((c) => { const n = c?.numero ?? c; return { tipo: "llave", numero: n, nombre: `llave ${n}` }; }),
    ...(caja?.dracmas ? [{ tipo: "dracma", numero: caja.dracmas, nombre: `${caja.dracmas} dracma${caja.dracmas === 1 ? "" : "s"}` }] : []),
    ...(caja?.objetos ?? []).map((o) => { const clave = o?.clave ?? o; return { tipo: "objeto", clave, nombre: OBJETO_DICHO[clave] ?? clave }; }),
  ];
  const quedaTrasNoche = (() => {
    if (!miNoche?.antes) return 0;
    const robado = miNoche?.enTuCaseta ? (miNoche.robado ?? {}) : {};
    const teLoHanQuitado = (item) =>
      item.tipo === "cofre"
        ? (robado.cofres ?? []).includes(item.numero)
        : item.tipo === "llave"
          ? (robado.llaves ?? []).includes(item.numero)
          : item.tipo === "dracma"
            ? !!robado.dracmas
            : (robado.objetos ?? []).includes(item.clave);
    const antes = itemsDeBolsa(miNoche.antes);
    const queda = antes.filter((i) => !teLoHanQuitado(i));
    const traido = (miNoche.robadoA ?? []).flatMap((r) => itemsDeBolsa(r.robado));
    const dracmasRestantes = (miNoche.antes?.dracmas ?? 0) - (robado.dracmas ?? 0);
    const dracmaRobadoParcial = (robado.dracmas ?? 0) > 0 && dracmasRestantes > 0;
    return queda.length + traido.length + (dracmaRobadoParcial ? 1 : 0);
  })();
  const resumenNoche = (() => {
    if (!miNoche) return "";
    const robado = miNoche?.enTuCaseta ? (miNoche.robado ?? {}) : {};
    const teLoHanQuitado = (item) =>
      item.tipo === "cofre"
        ? (robado.cofres ?? []).includes(item.numero)
        : item.tipo === "llave"
          ? (robado.llaves ?? []).includes(item.numero)
          : item.tipo === "dracma"
            ? !!robado.dracmas
            : (robado.objetos ?? []).includes(item.clave);
    const fila = (lista) =>
      `<div class="ol-bolsa-grid ol-noche-bolsa">${lista
        .map((i) => slotNoche({ ...i, robado: teLoHanQuitado(i) }))
        .join("")}</div>`;
    /* Las noches resueltas antes de guardar la foto de la bolsa no la tienen:
       en esas no se enseña la sección en vez de decir que ibas vacío. */
    const antes = itemsDeBolsa(miNoche.antes).filter((i) => i.tipo !== "objeto");
    const traido = (miNoche.robadoA ?? []).flatMap((r) => itemsDeBolsa(r.robado)).filter((i) => i.tipo !== "objeto");
    const slotRobadoA = (item) => {
      const img =
        item.tipo === "cofre"
          ? piezaImg("cofre", item.numero)
          : item.tipo === "llave"
            ? piezaImg("llave", item.numero)
            : item.tipo === "dracma"
              ? `<img class="ol-inv-slot-img" src="/app/juegos/olimpo/img/iconos/dracma.png" alt="dracma" width="128" height="128" />`
              : item.tipo === "objeto"
                ? `<img class="ol-inv-slot-img" src="/app/juegos/olimpo/img/objetos/${esc(item.clave)}.webp" alt="${esc(item.nombre ?? item.clave)}" width="128" height="128" />`
                : `<span class="ol-inv-slot-ico">✦</span>`;
      return `<div class="ol-inv-slot robado-a" title="${esc(item.nombre ?? "")}">${img}<span class="ol-robado-etiq ol-robado-etiq-propio">has robado</span></div>`;
    };
    const slotsHtml = [
      ...antes.map((i) => slotNoche({ ...i, robado: teLoHanQuitado(i) })),
      ...traido.map((i) => slotRobadoA(i)),
    ].join("");
    const hayAlgo = antes.length || traido.length;
    return [
      `<p class="ol-noche-tit">En tu bolsa</p>`,
      miNoche.antes
        ? (hayAlgo
            ? `<div class="ol-bolsa-grid ol-noche-bolsa">${slotsHtml}</div>`
            : `<p class="ol-nota">No llevabas nada en la bolsa.</p>`)
        : "",
      hayAlgo ? `<p class="ol-noche-nota">Ahora todo esto pasa a tu arcón y ya no te lo pueden robar nunca más.</p>` : "",
      antes.some(teLoHanQuitado) ? `<p class="ol-nota">Lo tachado te lo han robado.</p>` : "",
    ].join("");
  })();

  const enLaSala = semidioses.filter((j) => {
    /* Del mío manda mi farol de verdad; de los demás, el que exponen. */
    const dios = j.id === tu ? privada?.insignia ?? privada?.linaje ?? j.insignia : j.insignia;
    return dios && String(dios).toLowerCase() === String(insigniaActual ?? "").toLowerCase();
  });

  /* R117: el farsante roba a los que están sentados en su sala, a personas, y de
     cada una se lleva una cosa. Primero marca a quién y después elige caseta. */
  const acusarMesa = acciones.find((a) => a.tipo === "acusar_impostor");
  const acusarDirecta = acciones.find((a) => a.tipo === "acusar_directo");
  const gratisDirecta = !!privada?.acusacionDirectaGratis;
  const acusarDisponible = !!(acusarMesa || acusarDirecta);
  /* En el Panteón solo se usan los objetos que se gastan desde aquí: el Hilo se
     deja en las salas y el Velo se usa tras elegir caseta. */
  const OBJETOS_PANTEON = ["cristal", "manos", "escudo", "daga", "balanza", "mascara", "espejo", "enmascarar"];
  const objetosUsables = [...new Set(acciones.filter((a) => a.tipo === "usar_objeto" && OBJETOS_PANTEON.includes(a.objeto)).map((a) => a.objeto))];
  const roboPendiente = robos.length > 0 && yaRobo.length === 0;
  const bloqueoNoche = cambioRojoPendiente
    ? "Debes cambiar de insignia antes de elegir caseta."
    : privada?.regaloVerde
      ? "Debes recoger el regalo de la fogata verde antes de elegir caseta."
      : regaloAzulPendiente
        ? "Debes recoger el regalo de la fogata azul antes de elegir caseta."
        : roboPendiente
        ? "Debes marcar a quién robas antes de elegir dónde pasar la noche."
        : "";
  const papiroHTML = todosAugurios || !PAPIRO_VISIBLE
    ? ""
    : `<section class="ol-carta">
          <span class="ol-carta-sello"><img src="/app/juegos/olimpo/img/ui/bullet.png" alt="" width="48" height="48" /></span>
          <div>
            <b>El Papiro de Hermes</b>
            ${dichos.length
              ? `<ul class="ol-dichos-lista">${dichos.slice(0, 5).map((d) => `<li>${esc(d)}</li>`).join("")}</ul>`
              : `<p>${libres} estancias abiertas y ${cerradas} con llave de sala.</p>`}
          </div>
        </section>`;

  contenedor.innerHTML = `
    <style>${CSS}</style>
    <div class="ol">
      ${CAMPAMENTO_VISIBLE && (enEscondite || noche)
        ? `<section class="ol-bloque">
        <h3 class="ol-h3">${enEscondite ? "El campamento, de noche" : `La noche del día ${noche.dia}`}</h3>
        <p class="ol-nota">${
          enEscondite
            ? privada?.insigniaFalsa
              ? "Vas de farol: elige tu caseta a la vista de todos. La mesa entera verá dónde duermes."
              : "Elige una caseta en secreto: nadie verá dónde duermes."
            : (noche.visita ?? []).length
              ? `Un ladrón entró en ${noche.visita
                  .map((id) => esc(nombreCaseta(plano, id)))
                  .join(" y ")}. No se vio a quién encontró dentro.`
              : (noche.ladrones ?? 0) > 0
                ? "Esta noche nadie rondó el campamento: fue una noche de ladrones. Mira tu bolsa."
                : "La noche ha sido tranquila: no ha pasado nadie."
        }</p>
        ${CAMPAMENTO_VISIBLE
          ? planoHTML(plano, {
              interactivo: enEscondite,
              escondite: miCaseta?.id ?? null,
              visita: enEscondite ? [] : noche?.visita ?? [],
              /* R122: la caseta del farsante se ve desde el primer momento. */
              publicas: semidioses.filter((j) => j.caseta).map((j) => j.caseta),
              accionDe: accionCaseta,
              bloqueado: !!(privada?.fogataRojaObligado && !privada?.cambioInsigniaPendiente),
            })
          : ""}

        ${!enEscondite && miNoche
          ? `<p class="ol-nota">${
              miNoche.enTuCaseta
                ? `Un ladrón pasó por tu caseta: te llevó ${esc(describirRobo(miNoche.robado))}.`
                : (miNoche.ladrones ?? []).length
                  ? "Un ladrón no entró en tu caseta."
                  : "Nadie entró en tu caseta esta noche."
            }</p>
            ${miNoche.robadoA?.length
              ? `<p class="ol-nota">Robaste ${miNoche.robadoA
                  .map((r) => `${esc(describirRobo(r.robado))} de ${esc(r.nombre)}`)
                  .join(", ")}.</p>`
              : ""}`
          : ""}
      </section>`
        : ""}

      <div class="ol-vista${soloEspera ? " esperando" : ""}" data-vista="insignia"><section class="ol-bloque">
        <div class="ol-linaje-cols">
        <div class="ol-linaje-izq">
          <figure class="ol-heroe">
            <img src="${retratoDe(privada?.linaje)}" alt="Retrato de ${esc(privada?.linaje ?? "tu dios")}" width="640" height="640" />
          </figure>
        </div>
        <div class="ol-linaje-der">
        <h3 class="ol-h3">Eres hijo de</h3>
        <p class="ol-dios" style="color:${colorDe(privada?.linaje)}">El Dios ${esc(privada?.linaje ?? "—")}</p>
        <h3 class="ol-h3 ol-nombre-titulo">Tu nombre en el Olimpo</h3>
        <div class="ol-apodo">
          ${apodosLibres.length
            ? `<select id="ol-apodo-sel" class="ol-apodo-sel" data-apodo aria-label="Tu nombre en el Olimpo">
            ${apodoSuelto ? `<option value="${esc(apodoSuelto)}" selected>${esc(apodoSuelto)}</option>` : ""}
            ${gruposApodo
              .filter((g) => g.lista.length)
              .map((g) => `<optgroup label="${g.rot}">${g.lista
                .map((a) => `<option value="${esc(a.nombre)}"${a.nombre === apodo ? " selected" : ""}>${esc(a.nombre)}</option>`)
                .join("")}</optgroup>`)
              .join("")}
          </select>`
            : `<p class="ol-apodo-fijo">${esc(apodo ?? "—")}</p>`}
          <p class="ol-nota ol-centrado">${apodo ? `Te llaman <b>${esc(apodo)}</b>: la mesa no ve tu nombre de la cuenta.` : "La mesa aún no te ha puesto nombre."}</p>
        </div>
        </div>
        </div>
        <div class="ol-insignias-caja">
        <h3 class="ol-h3 ol-centrado">Tu insignia</h3>
        ${faroles.length
          ? `<div class="ol-insignias">
              ${filaInsignias(privada?.linaje, DIOSES_OLIMPO)
                .map((dios) => {
                  if (!dios) return `<span class="ol-insignia-hueco" aria-hidden="true"></span>`;
                  const on = dios === elegida;
                  const tuya = dios === privada?.linaje;
                  const traidor = on && esTraidor(privada?.linaje, dios);
                  const accion = faroles.find((a) => a.dios === dios);
                  return `<button class="ol-insignia${on ? " on" : ""}${traidor ? " traidor" : ""}${tuya ? " propia" : ""}" type="button" ${accion ? `data-farol="${esc(dios)}"` : "disabled"} aria-pressed="${on}">
                <span class="ol-chapa"><img src="${insigniaDe(dios)}" alt="Insignia de ${esc(dios)}" width="294" height="293" loading="lazy" /><img class="ol-traitor" src="/app/juegos/olimpo/img/ui/traitor.png" alt="" width="467" height="467"${on && esTraidor(privada?.linaje, dios) ? "" : " hidden"} /></span>
                <span class="ol-nombre"${on ? ` style="color:${colorDe(dios)}"` : ""}>${esc(dios)}</span>
                ${tuya ? "<em>tuya</em>" : ""}
              </button>`;
                })
                .join("")}
            </div>`
          : `<div class="ol-insignias">
          ${filaInsignias(privada?.linaje, DIOSES_OLIMPO)
            .map((d) => {
              if (!d) return `<span class="ol-insignia-hueco" aria-hidden="true"></span>`;
              const accion = acciones.find((a) => a.tipo === "cambiar_farol" && a.dios === d);
              const on = d === privada?.insignia;
              const traidor = on && privada?.insigniaFalsa;
              return `<button class="ol-insignia${on ? " on" : ""}${traidor ? " traidor" : ""}${d === privada?.linaje ? " propia" : ""}" type="button" ${accion ? `data-cambio="${esc(d)}"` : "disabled"} aria-pressed="${on}">
                <span class="ol-chapa"><img src="${insigniaDe(d)}" alt="Insignia de ${esc(d)}" width="294" height="293" loading="lazy" />${
                  on && privada?.insigniaFalsa
                    ? `<img class="ol-traitor" src="/app/juegos/olimpo/img/ui/traitor.png" alt="" width="467" height="467" />`
                    : ""
                }</span>
                <span class="ol-nombre"${on ? ` style="color:${colorDe(d)}"` : ""}>${esc(d)}</span>
                ${d === privada?.linaje ? "<em>tuya</em>" : ""}
              </button>`;
            })
            .join("")}
        </div>`}
        </div>
        ${faroles.length
          ? `<p class="ol-frase" data-frase style="color:${esTraidor(privada?.linaje, elegida) ? BRONCE_TRAIDOR : "var(--oro)"}">${fraseInsignia(privada?.linaje, elegida)}</p>
             <button class="ol-parar ol-llevar ol-llevar-ancho" type="button" data-encender>Llevar la insignia de ${esc(elegida ?? "")}</button>
             <p class="ol-nota ol-centrado">Al atardecer irás a la casa del dios cuya insignia hayas elegido para reunirte con sus hijos. Tú decides si juegas justo y ayudas a tus hermanos o si sirves a otro dios y les engañas. La insignia que enciendas es la que llevas toda la partida.</p>`
          : `<p class="ol-llevas" style="color:${privada?.insigniaFalsa ? BRONCE_TRAIDOR : colorDe(privada?.linaje)}">${fraseInsignia(privada?.linaje, privada?.insignia)}</p>
             <div class="ol-notas-5">
               ${privada?.farolDesde ? `<p class="ol-nota ol-centrado">La llevas desde el día ${privada.farolDesde}.</p>` : ""}
               <p class="ol-nota ol-centrado">Una vez al día, al comienzo de tu turno, puedes cambiarla.</p>
             </div>`}
        ${soloEspera
          ? `<div class="ol-espera">
          <h3 class="ol-h3">Esperando para entrar en el Olimpo</h3>
          <ul class="ol-espera-lista">${ordenEspera(semidioses)
            .map((j) => `<li class="ol-espera-fila${j.insignia ? "" : " falta"}${j.id === tu ? " yo" : ""}">
              <span class="ol-espera-chapa">${j.insignia ? `<img src="${insigniaDe(j.insignia)}" alt="" width="294" height="293" loading="lazy" />` : ""}</span>
              <span class="ol-espera-nombre">${esc(j.nombre ?? "")}</span>
              <span class="ol-espera-marca">${j.insignia ? "listo" : "aún no"}</span>
            </li>`)
            .join("")}</ul>
        </div>`
          : ""}
      </section></div>

      <div class="ol-vista" data-vista="estancia"><section class="ol-bloque ol-pagina-estancia">
        ${sandbox ? `<button class="ol-parar ol-pruebas-volver" type="button" data-pruebas-volver>← Pruebas</button>` : ""}
        ${estancia
          ? `<figure class="ol-escena">
          <figcaption class="ol-escena-titulo">${esc(estancia?.nombre ?? "")}</figcaption>
          ${prueba ? `<span class="ol-escena-prueba-tag">${esc(prueba.titulo)}</span>` : ""}
          ${sandbox?.tipo === "hilo" ? `<span class="ol-escena-prueba-tag">Hilo de Ariadna</span>` : ""}
          ${prueba ? `<button class="ol-prueba-info" type="button" data-prueba-info aria-label="Cómo realizar la prueba">?</button>` : ""}
          ${escena
            ? `<img class="ol-escena-img" src="/app/juegos/olimpo/img/estancias/${escena}.webp?v=2" alt="${esc(estancia?.nombre ?? "La estancia")}" width="887" height="887" />`
            : `<div class="ol-escena-sin-img" role="img" aria-label="${esc(estancia?.nombre ?? "La estancia")}"><span>${esc((estancia?.nombre ?? "?").slice(0, 1))}</span></div>`}
          ${saqueo
            ? `<div class="ol-escena-capa">${Array.from({ length: saqueo.huecos ?? 0 }, (_, i) => `<button class="ol-escena-hueco" type="button" data-hueco="${i}" aria-pressed="false" style="left:${ARCOS[i] ?? 50}%" aria-label="Escondite ${romano(i)}"><img src="/app/juegos/olimpo/img/bolsas/bolsa-${String(bolsas[i] + 1).padStart(2, "0")}.webp?v=1" alt="" width="256" height="256" /></button>`).join("")}</div>`
            : ""}
          ${balanza
            ? `<div class="ol-escena-capa">${(balanza.montones ?? []).map((m, i) => `<button class="ol-escena-mesa" type="button" data-monton="${i}" style="left:${MESAS[i]?.x ?? 50}%;width:${MESAS[i]?.w ?? 28}%" aria-label="Montón ${i === 0 ? "A" : "B"}, ${esc(textoMonton(m))}"><img src="/app/juegos/olimpo/img/bolsas/${i === 0 ? "bag1.png" : "bag-2.png"}" alt="" width="256" height="256" /></button>`).join("")}</div>`
            : ""}
          ${reto ? `<div class="ol-escena-capa">${pulsoHTML}</div>` : ""}
          ${peso
            ? `<div class="ol-escena-capa">
            <div class="ol-peso-capa" data-peso>
              <div class="ol-peso-vasija">
                <p class="ol-nota ol-peso-reloj" data-peso-reloj></p>
                <b data-peso-meta>${peso.rondas?.[0]?.meta ?? ""}</b>
              </div>
              <div class="ol-peso-bandeja">
                ${(peso.rondas?.[0]?.piezas ?? []).map((v, i) => `<button class="ol-peso-ficha" type="button" data-peso-ficha="${i}" style="left:${PIEZAS_X[i] ?? 50}%" aria-pressed="false" aria-label="Pieza de ${v}">${v}</button>`).join("\n                ")}
              </div>
            </div>
            <div class="ol-eco-cuenta" data-peso-cuenta-atras hidden></div>
            <div class="ol-escena-velo" aria-hidden="true"></div>
            <button class="ol-eco-empezar ol-parar" type="button" data-peso-empezar>Empezar</button>
            <section class="ol-pulso">
              <div class="ol-pulso-pie ol-peso-pie">
                <p class="ol-nota ol-peso-ronda" data-peso-ronda>Tirada 1 de ${peso.rondas?.length ?? 1}</p>
                <button class="ol-parar" type="button" data-pesar disabled>Pesar</button>
                <p class="ol-nota ol-pulso-aciertos" data-peso-aciertos>${Array.from({ length: peso.rondas?.length ?? 1 }, () => `<span class="ol-acierto"></span>`).join("")}</p>
              </div>
            </section>
          </div>`
            : ""}
          ${eco
            ? `<div class="ol-escena-capa">
            <div class="ol-eco" data-eco>
              ${DISCOS_ECO.map((d, i) => `<button class="ol-eco-punto" type="button" data-eco-punto="${i}" style="left:${d.x}%;top:${d.y}%" aria-label="Disco ${i + 1}"></button>`).join("\n              ")}
            </div>
            <div class="ol-eco-cuenta" data-eco-cuenta hidden></div>
            <div class="ol-escena-velo" aria-hidden="true"></div>
            <button class="ol-eco-empezar ol-parar" type="button" data-eco-empezar>Empezar</button>
            <section class="ol-pulso">
              <div class="ol-eco-pie">
                <p class="ol-nota" data-eco-paso>Escucha el eco…</p>
                <p class="ol-nota" data-eco-reloj></p>
                <p class="ol-nota ol-pulso-aciertos" data-eco-aciertos>${Array.from({ length: ECOS }, () => `<span class="ol-acierto"></span>`).join("")}</p>
              </div>
            </section>
          </div>`
            : ""}
        </figure>`
          : ""}

        ${diosActivo?.tipo === "ayuda"
          ? `<section class="ol-prueba">
          <h3 class="ol-prueba-recompensas-titulo">Ayuda del rezagado</h3>
          <p class="ol-nota ol-centrado">Tu padre te ayuda desde lo alto para que triunfes en el Olimpo.</p>
          <div class="ol-prueba-recompensas">
            <h3 class="ol-prueba-recompensas-titulo">Regalos de tu padre</h3>
            <div class="ol-prueba-slots" style="flex-direction:column;gap:8px">
              ${(diosActivo.augurios ?? []).map((a) => `<div class="ol-prueba-slot" style="display:flex;flex-direction:column;align-items:flex-start;padding:8px 12px;text-align:left;min-height:auto">
                <span style="font-weight:700">Augurio ${esc(a.numero)}</span>
                <span style="font-size:12px;opacity:.8">${esc(a.texto ?? "")}</span>
              </div>`).join("")}
            </div>
          </div>
          <button class="ol-parar ol-llevar ol-llevar-ancho" type="button" data-dios-agradecer>Gracias, padre</button>
        </section>`
          : ""}

        ${prueba
          ? `<section class="ol-prueba">
          ${prueba.texto ? `<p>${esc(prueba.texto)}</p>` : ""}
          ${(tieneHilo && !sandbox?.hilo && !(salas.find((s) => s.id === estancia?.sala)?.hilo) && !hiloBloqueado) || tieneAntorcha ? `<div class="ol-acciones-libres" style="margin-bottom:10px;">
            <h4 class="ol-acciones-titulo">Objetos</h4>
            <div class="ol-acciones-botones">
              ${tieneHilo && !sandbox?.hilo && !(salas.find((s) => s.id === estancia?.sala)?.hilo) && !hiloBloqueado ? `<button class="ol-accion-objeto" type="button" data-usar-hilo style="width:100%;">
                <img src="/app/juegos/olimpo/img/objetos/hilo.webp" alt="" width="64" height="64" loading="lazy" onerror="this.style.display='none'" />
                <span>Usar ${esc(OBJETO_DICHO.hilo ?? "Hilo de Ariadna")}</span>
              </button>` : ""}
              ${tieneAntorcha ? `<button class="ol-accion-objeto" type="button" data-usar-antorcha style="width:100%;">
                <img src="/app/juegos/olimpo/img/objetos/antorcha.webp" alt="" width="64" height="64" loading="lazy" onerror="this.style.display='none'" />
                <span>Usar ${esc(OBJETO_DICHO.antorcha ?? "Antorcha de Hestia")}</span>
              </button>` : ""}
            </div>
          </div>` : ""}
          <div class="ol-prueba-recompensas">
            <h3 class="ol-prueba-recompensas-titulo">Posibles recompensas</h3>
            ${(sandbox?.hilo || salas.find((s) => s.id === estancia?.sala)?.hilo) ? `<p class="ol-nota ol-centrado" style="color:#f2d878">Hilo de Ariadna: quien entre no obtiene recompensas.</p>` : ""}
            <div class="ol-prueba-slots">
              ${piezas.map(p => `<div class="ol-prueba-slot">${p.replace(/onerror="this\.remove\(\)"/g, 'onerror="this.closest(\'.ol-prueba-slot\')?.remove()"')}</div>`).join("")}
            </div>
          </div>
        </section>`
          : ""}

        ${sandbox?.tipo === "hilo" || hiloBloqueado
          ? `<section class="ol-prueba">
          <div class="ol-prueba-recompensas">
            <h3 class="ol-prueba-recompensas-titulo">Posibles recompensas</h3>
            <div class="ol-prueba-slots"><span style="flex:0 0 100%;text-align:center;color:#f2d878">Alguien ha encantado esta estancia con el hilo de Ariadna y no hay recompensas para ti.</span></div>
          </div>
        </section>
        <section class="ol-saqueo">
          <button class="ol-parar ol-llevar" type="button" data-hilo-finalizar>Finalizar prueba</button>
        </section>`
          : ""}

        ${saqueo
          ? `<section class="ol-saqueo">
          <button class="ol-parar ol-llevar" type="button" data-saquear disabled>Finalizar prueba</button>
        </section>`
          : ""}

        ${balanza
          ? `<section class="ol-saqueo">
          <button class="ol-parar ol-llevar" type="button" data-elegir-monton disabled>Finalizar prueba</button>
        </section>`
          : ""}



        ${escapada
          ? `<section class="ol-pulso">
          <b>${esc(escapada.nombre)} · el laberinto</b>
          <p class="ol-nota">La prueba todavía no está montada: de momento solo se ve la lámina, a vista de pájaro.</p>
        </section>`
          : ""}


      </section></div>

      <div class="ol-rec" ${resultado ? "" : "hidden"}>${recompensa}</div>

      ${prueba ? `<div class="ol-prueba-mini" hidden data-prueba-mini>
        <div class="ol-prueba-mini-caja">
          <p>${esc(prueba.ayuda)}</p>
          <button class="ol-prueba-mini-cerrar" type="button" data-prueba-mini-cerrar>Cerrar</button>
        </div>
      </div>` : ""}


      ${reto || saqueo || balanza || enFarol || (enEscondite && CAMPAMENTO_VISIBLE)
        ? ""
        : `<div class="ol-vista" data-vista="olimpo"><section class="ol-bloque">
        ${todosAugurios ? "" : guia}
        <figure class="ol-estancias${todosAugurios ? " solo-insignias" : ""}">
          <img src="/app/juegos/olimpo/img/estancias/olimpo-mapa.webp?v=1" alt="El Olimpo: las doce salas repartidas en tres plantas" width="887" height="887" />
          <figcaption class="ol-escena-titulo ol-mapa-titulo">Las doce pruebas del Olimpo</figcaption>
          ${salas
            .map((s, i) => {
              const pos = PUERTAS_MAPA[i] ?? { x: 50, y: 50 };
              /* Solo las visitas de hoy: los huecos se vacían al empezar cada
                 jornada, aunque la crónica guarde todas. */
              const vistas = cronica
                .filter((c) => c.sala === s.id && Number(c.dia) === Number(p.dia ?? 1))
                .slice(-3);
              const llenas = vistas
                .map((v) => {
                  const quien = v.nombre ?? "alguien";
                  const titulo = v.insignia ? `${quien} · insignia de ${v.insignia}` : quien;
                  return v.insignia
                    ? `<i class="tiene" title="${esc(titulo)}"><img src="${insigniaDe(v.insignia)}" alt="" width="64" height="64" /></i>`
                    : `<i class="letra" title="${esc(titulo)}">${esc(quien.slice(0, 1))}</i>`;
                })
                .join("");
              /* Solo los círculos con visita: sin huecos vacíos y como mucho tres. */
              const circulos = llenas ? `<span class="ol-mapa-visitas ol-estancia-visitas" style="left:${pos.x}%;top:${pos.y}%">${llenas}</span>` : "";
              const tick = salasVisitadas.has(s.id) ? ` <span class="ol-mapa-tick" title="Ya has entrado">✓</span>` : "";
              return `${circulos}<span class="ol-mapa-etiqueta" style="left:${pos.x}%;top:${pos.y}%">${esc(s.nombre)}${tick}</span>`;
            })
            .join("\n          ")}
          <button class="ol-prueba-info" type="button" data-mapa-info aria-label="Qué guardan las doce puertas">?</button>
          ${salas
            .map((s, i) => {
              const p = PUERTAS_MAPA[i] ?? { x: 50, by: 50 };
              const accion = accionSala(s.id);
              const llave = accionLlave(s.id);
              const coste = s.premium && s.coste > 0
                ? `<span class="ol-mapa-coste"><img src="/app/juegos/olimpo/img/iconos/dracma.png" alt="" width="64" height="64" /><span class="ol-mapa-coste-num">${s.coste}</span></span>`
                : "";
              return `<button class="ol-mapa-sala" type="button" data-sala="${esc(s.id)}" aria-label="${esc(s.nombre)}" style="left:${p.x}%;bottom:${p.by}%" ${accion || llave ? "" : "disabled"}>${coste}</button>`;
            })
            .join("\n          ")}
          <div class="ol-mapa-fichas" aria-label="Fichas en el Olimpo">
            ${(() => {
              const ordenTurno = Array.isArray(p.ordenHoy) && p.ordenHoy.length
                ? p.ordenHoy.map((id) => semidioses.find((j) => j.id === id)).filter(Boolean)
                : semidioses;
              return ordenTurno.map((j) => {
                const dios = j.id === tu ? privada?.insignia ?? privada?.linaje ?? j.insignia : j.insignia;
                const visitas = visitasHoyPorJugador.get(j.id) ?? [];
                const total = visitas.reduce((a, v) => a + contarBotin(v.botin), 0);
                const jugado = total > 0;
                const clases = `ol-mapa-ficha${j.id === tu ? " tuya" : ""}${jugado ? " tiene-botin" : " sin-jugar"}`;
                const attrs = jugado ? ` role="button" tabindex="0" data-num="${total}"` : "";
                return `<span class="${clases}" data-jugador="${esc(j.id)}" title="${esc(j.nombre ?? "")}"${attrs}>${
                  dios ? `<img src="${insigniaDe(dios)}" alt="${esc(j.nombre ?? "")}" width="64" height="64" />` : esc((j.nombre ?? "?").slice(0, 1))
                }</span>`;
              }).join("\n            ");
            })()}
          </div>
        </figure>
        <div class="ol-prueba-mini" hidden data-mapa-modal>
          <div class="ol-prueba-mini-caja">
            <p><b>Las doce puertas.</b><br />Detrás de cada una hay cofres, llaves, dracmas y objetos: lo que no se coja se queda dentro para el siguiente que entre. Cada día puedes abrir dos o más, elige tus salas y se juegan seguidas. Las que llevan precio piden una llave de sala.</p>
            <button class="ol-prueba-mini-cerrar" type="button" data-mapa-cerrar>Cerrar</button>
          </div>
        </div>
        ${papiroHTML}
        ${p.turno === tu && !todosAugurios && !privada?.entroHoy ? (() => {
          const cupo = Math.max(1, Number(privada?.topeSalas ?? 2) - Number(privada?.entradas ?? 0));
          const ids = (estanciasElegidas.quien === tu ? estanciasElegidas.salas : []).filter((id) => accionSala(id) || accionLlave(id));
          const texto = ids.length === 0 ? `Pruebas seleccionadas 0 de ${cupo}` : (ids.length > 1 ? `Realizar pruebas · ${ids.length}` : "Realizar pruebas");
          return `<button class="ol-parar ol-llevar" type="button" data-comenzar${ids.length ? "" : " disabled"}>${texto}</button>`;
        })() : ""}
        ${todosAugurios || rectaFinalActiva
          ? `<div class="ol-salida">
              <p class="ol-nota">${esc(rectaFinalActiva ? "La partida está detenida. Abre la pestaña Altares: ahí empiezas tu cuenta atrás y presentas la tabla." : "Todos los augurios son tuyos. Abre la pestaña Altares para presentar la tabla.")}</p>
            </div>`
          : ""}
        <section class="ol-cronica">
          <h3 class="ol-h3 ol-centrado ol-h3-pistas">Aprendizaje del Olimpo</h3>
          ${diasCronica.length
            ? `<div class="ol-cronica-tabs" role="tablist">${[...diasCronica]
                .map(({ dia }) => `<button class="ol-cronica-tab${dia === diaCronica ? " on" : ""}" type="button" role="tab" aria-selected="${dia === diaCronica}" data-cronica-dia="${dia}">Día ${dia}</button>`)
                .join("")}</div>` +
              diasCronica
                .map(({ dia, lista }) => `<div class="ol-cronica-dia" data-cronica-panel="${dia}"${dia === diaCronica ? "" : " hidden"}>
                  <ul class="ol-cronica-lista">${lista
                    .map((c) => `<li>
                      ${c.insignia ? `<span class="ol-cronica-ins"><img src="${insigniaDe(c.insignia)}" alt="" width="64" height="64" /></span>` : ""}
                      ${c.jugadorId === tu && c.salaNombre ? `<span class="ol-cronica-sala">${esc(c.salaNombre)}</span>` : ""}
                      <span class="ol-cronica-texto">${c.jugadorId === tu ? "" : `<b class="${c.jugadorId === tu ? "ol-cronica-tu" : ""}">${esc(c.jugadorId === tu ? "tú" : (c.nombre ?? "alguien"))}</b> `}${esc(textoVisita(c))}</span>
                      ${(() => {
                        const r = c.recompensas;
                        if (!r) return "";
                        const hay = (r.cofres?.length ?? 0) || (r.llaves?.length ?? 0) || (r.objetos?.length ?? 0) || (r.dracmas ?? 0) > 0;
                        if (!hay) return "";
                        const cofresTomados = new Set(c.botin?.cofres ?? []);
                        const llavesTomadas = new Set(c.botin?.llaves ?? []);
                        const objetosTomados = new Set(c.botin?.objetos ?? []);
                        const cuadrados = [
                          ...(r.cofres ?? []).map((n) => ({ tipo: "cofre", n, tomado: cofresTomados.has(n) })),
                          ...(r.llaves ?? []).map((n) => ({ tipo: "llave", n, tomado: llavesTomadas.has(n) })),
                          ...(r.objetos ?? []).map((o) => ({ tipo: "objeto", n: o, tomado: objetosTomados.has(o) })),
                        ];
                        if ((r.dracmas ?? 0) > 0) cuadrados.push({ tipo: "dracma", n: r.dracmas, tomado: (c.botin?.dracmas ?? 0) > 0 });
                        if (!cuadrados.length) return "";
                        return `<div class="ol-cronica-recompensas ol-cronica-recompensas-grande">${cuadrados
                          .map(({ tipo, n, tomado }) => {
                            const src = tipo === "objeto"
                              ? `/app/juegos/olimpo/img/objetos/${esc(n)}.webp`
                              : tipo === "dracma"
                                ? `/app/juegos/olimpo/img/iconos/dracma.png`
                                : `/app/juegos/olimpo/img/cofres-y-llaves/${tipo}-${file(n)}.webp`;
                            const alt = tipo === "objeto" ? esc(n) : tipo === "dracma" ? "dracma" : `${tipo} ${n}`;
                            const num = tipo === "objeto" ? "" : `<span class="ol-inv-slot-num ol-inv-slot-num-esq">${n}</span>`;
                            return `<div class="ol-rec-slot${tomado ? " conseguido" : ""}" style="width:67px;max-width:67px;"><span class="ol-rec-contenido con-fichas"><img class="ol-escena-ficha" src="${src}" alt="${alt}" /></span>${tomado ? `<span class="ol-conseguido-etiq">conseguido</span>` : ""}${num}</div>`;
                          })
                          .join("")}</div>`;
                      })()}
                    </li>`)
                    .join("")}</ul>
                </div>`)
                .join("")
            : `<p class="ol-vacio ol-centrado">Todavía no has entrado en ninguna sala.</p>`}
        </section>
      </section></div>`}

      <div class="ol-vista" data-vista="sala"><section class="ol-bloque">
        ${guia}
        <figure class="ol-sala-figura">
          ${salaDeInsignia
            ? `<img class="ol-sala-fondo" src="/app/juegos/olimpo/img/salas/${salaDeInsignia}.webp" alt="Panteón de los hijos de ${esc(insigniaActual)}" width="887" height="887" />
               <img class="ol-sala-llama" src="/app/juegos/olimpo/img/salas/llamas/${LLAMA_SALA}.png" alt="" width="84" height="234" />`
            : ""}
          <figcaption class="ol-escena-titulo">${insigniaActual ? `Panteón de los hijos de ${esc(insigniaActual)}` : "Panteón"}</figcaption>
          <span class="ol-escena-prueba-tag" style="${LLAMA_SALA === 'llama-verde' ? 'color:#e6c169;' : ''}">${esc(FOGATA_ETIQUETA_SALA[LLAMA_SALA] ?? "fogata")}</span>
          ${enLaSala.length
            ? `<div class="ol-sala-slots">${enLaSala
                .map((j, i) => {
                  const robarAccion = puedeRobarAhora ? robos.find((a) => a.victima === j.id) : undefined;
                  const marcado = yaRobo.includes(j.id);
                  const robarAttr = robarAccion ? ` data-robar="${esc(j.id)}"` : "";
                  const acusable = acusarDisponible && j.id !== tu && !acusadosHoy.has(j.id);
                  const acusarAttr = acusable ? ` data-acusar="${esc(j.id)}"` : "";
                  const slotAccionAttr = j.id !== tu ? ` data-slot-accion="${esc(j.id)}"` : "";
                  const hecho = (j.id === tu) ? true : j.hecho;
                  const objetoArmado = (j.id === tu)
                    ? (privada?.mascaraArmada ? "mascara" : privada?.espejoArmado ? "espejo" : null)
                    : null;
                  const ladoObjeto = (i % 2) ? "left:-53px" : "right:-53px";
                  return `<div class="ol-sala-slot ${i % 2 ? "der" : "izq"}${hecho ? "" : " pendiente"}${robarAccion ? " ol-sala-slot-robar" : ""}${marcado ? " ol-sala-slot-robar-on" : ""}${acusable ? " ol-sala-slot-acusar" : ""}"${robarAttr}${acusarAttr}${slotAccionAttr} style="bottom:${58 + Math.floor(i / 2) * 96}px">
              ${j.id === tu ? `<span class="ol-sala-slot-tu">tú</span>` : ""}
              <span class="ol-sala-slot-avatar"><img src="${insigniaDe(insigniaActual)}" alt="${esc(insigniaActual ?? "")}" width="80" height="80" /></span>
              ${objetoArmado ? `<img src="/app/juegos/olimpo/img/objetos/${objetoArmado}.webp" alt="" style="position:absolute;bottom:0;${ladoObjeto};width:48px;height:48px;object-fit:contain;border-radius:8px;background:rgba(0,0,0,.75);border:1px solid rgba(230,193,105,.6);z-index:1;" />` : ""}
              <span class="ol-sala-slot-info">
                <span class="ol-sala-slot-nombre">${esc(j.nombre ?? "—")}</span>
                ${hecho ? "" : `<span class="ol-sala-slot-espera">en el Olimpo</span>`}
                ${robarAccion ? `<span class="ol-sala-slot-robar-marca">${marcado ? "✓ robas" : "robar"}</span>` : `<span class="ol-sala-slot-robar-marca ol-sala-slot-robar-marca-vacio" aria-hidden="true">&nbsp;</span>`}
              </span>
            </div>`;
                })
                .join("")}</div>`
            : ""}
        ${guiaAcciones ? `<div style="position:absolute;left:12px;right:12px;bottom:12px;z-index:4;padding:5px;border:1px solid rgba(230,193,105,.35);border-radius:10px;background:rgba(0,0,0,.55);backdrop-filter:blur(4px);${guiaAccionesApagada ? "opacity:.6;" : ""}">${guiaAcciones}</div>` : ""}
        </figure>
        ${!privada?.entroHoy ? `<p class="ol-nota ol-centrado" style="margin:10px 0;padding:8px;border:1px solid rgba(230,193,105,.3);border-radius:8px;background:rgba(230,193,105,.06);color:#e6c169;">Para realizar acciones en el panteón primero debes realizar las pruebas en tu turno.</p>` : ""}
        ${(privada?.acusadoPor ?? []).length ? `<div style="margin:10px 0;padding:10px;border:1px solid rgba(231,122,90,.6);border-radius:8px;background:rgba(231,122,90,.14);text-align:center;">${privada.acusadoPor.map((ac) => `<p style="margin:0;font:600 13px/1.45 -apple-system,system-ui,sans-serif;color:#f0a08a;">Te acusa <b>${esc(ac.acusadorNombre)}</b> de traición.</p><p style="margin:2px 0 0;font:400 11.5px/1.4 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.72);">La mesa vota. Espera el resultado.</p>`).join("")}</div>` : ""}
        ${avisosRecientes.length ? `<div style="margin:10px 0;padding:10px;border:1px solid rgba(230,193,105,.3);border-radius:8px;background:rgba(230,193,105,.06);text-align:center;">
          <p style="margin:0 0 6px;font:700 11px/1 -apple-system,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#e6c169;text-align:center;">Tus avisos</p>
          <ul style="margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px;font:400 11.5px/1.4 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.82);text-align:center;">
            ${avisosRecientes.map((a) => {
              const mIns = /^Mañana llevarás la insignia de ([^.]+)\./.exec(a.texto ?? "");
              return mIns
                ? `<li style="position:relative;padding:0 26px;">${esc(a.texto)}<img src="${insigniaDe(mIns[1])}" alt="Insignia de ${esc(mIns[1])}" style="position:absolute;right:0;top:50%;transform:translateY(-50%);width:22px;height:22px;object-fit:contain;" /></li>`
                : `<li>${esc(a.texto)}</li>`;
            }).join("")}
          </ul>
        </div>` : ""}
        ${puedeRobarAhora && (pasoActivo === "A quién robo" || pasoActivo === null) ? `<div class="ol-robar" style="margin:10px 0;">
            <h4>Robar · elige a quién</h4>
            <div class="ol-robar-fila">${robos
              .map((a) => {
                const v = semidioses.find((j) => j.id === a.victima);
                const marcado = yaRobo.includes(a.victima);
                return `<button class="ol-robar-btn${marcado ? " on" : ""}" type="button" data-robar-btn="${esc(a.victima)}">${marcado ? "✓ " : ""}${esc(v?.nombre ?? a.victima)}</button>`;
              })
              .join("")}</div>
            <p class="ol-nota ol-centrado" style="margin:6px 0 0;">${yaRobo.length ? `Marcados ${yaRobo.length}.` : "Toca a quién quieres robar. De cada uno te llevas una cosa, la primera de su bolsa."}</p>
          </div>` : ""}
        ${privada?.entroHoy && (!privada?.fogataRojaObligado || !!privada?.cambioInsigniaPendiente) && !roboEnCurso && (pasoActivo === null || pasoActivo === "Acciones libres") ? `<section class="ol-acciones-libres">
          <h4 class="ol-acciones-titulo">2 · Acciones libres</h4>
          <div class="ol-acciones-sub">
            <h5>Acusar</h5>
            ${acusarMesa || acusarDirecta
              ? `<div class="ol-acciones-botones">
                  ${acusarMesa ? `<button class="ol-parar" type="button" data-abrir-acusar data-acusar-tipo="mesa" style="width:100%;height:42px;font-size:12px;position:relative;">Acusación de mesa<span style="position:absolute;top:50%;transform:translateY(-50%);right:8px;display:inline-flex;align-items:center;gap:2.4px;padding:3px 6px;border-radius:10.8px;background:rgba(0,0,0,.6);color:#fff;font:700 11px/1 ui-sans-serif,system-ui,sans-serif;"><img src="/app/juegos/olimpo/img/ui/dracma.png" alt="" style="width:14.4px;height:14.4px;object-fit:contain;" />2</span></button>` : ""}
                  ${acusarDirecta ? `<button class="ol-parar" type="button" data-abrir-acusar data-acusar-tipo="directa" style="width:100%;height:42px;font-size:12px;position:relative;">Acusación directa${gratisDirecta ? `<span style="position:absolute;top:50%;transform:translateY(-50%);right:8px;font:700 9px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:rgba(230,193,105,.85);">Gratis</span>` : `<span style="position:absolute;top:50%;transform:translateY(-50%);right:8px;display:inline-flex;align-items:center;gap:2.4px;padding:3px 6px;border-radius:10.8px;background:rgba(0,0,0,.6);color:#fff;font:700 11px/1 ui-sans-serif,system-ui,sans-serif;"><img src="/app/juegos/olimpo/img/ui/dracma.png" alt="" style="width:14.4px;height:14.4px;object-fit:contain;" />4</span>`}</button>` : ""}
                </div>`
              : `<p class="ol-nota ol-centrado" style="margin:0;">${privada?.acusacionHoy ? "Ya has acusado hoy." : (privada?.insigniaFalsa ? "No puedes acusar si llevas una insignia falsa: solo puedes acusar si llevas la insignia de tu padre." : (hayGenteAcusable ? "Necesitas 2 dracmas para acusar de mesa." : "No puedes acusar ahora."))}</p>`}
          </div>
          <div class="ol-acciones-sub">
            <h5>Objetos</h5>
            ${objetosUsables.length
              ? `<div class="ol-acciones-botones">${objetosUsables
                  .map((clave) => `<button class="ol-accion-objeto" type="button" data-usar-obj="${esc(clave)}"><img src="/app/juegos/olimpo/img/objetos/${esc(clave)}.webp" alt="" width="64" height="64" loading="lazy" onerror="this.style.display='none'" /><span>Usar ${esc(OBJETO_DICHO[clave] ?? clave)}</span></button>`)
                  .join("")}</div>`
              : `<p class="ol-nota ol-centrado" style="margin:0;">No tienes objetos que usar ahora.</p>`}
          ${privada?.mascaraArmada || privada?.espejoArmado ? `<p class="ol-nota ol-centrado" style="margin:6px 0 0;font-size:11px;">Preparado: ${[privada?.mascaraArmada ? "Máscara de Proteo" : "", privada?.espejoArmado ? "Espejo de Hécate" : ""].filter(Boolean).join(", ")}</p>` : ""}
          </div>
          ${retoDisponible ? `<div class="ol-acciones-sub">
            <h5>Retar</h5>
            <div class="ol-acciones-botones">
              ${retos.map((a) => {
                const otro = semidioses.find((j) => j.id === a.victima);
                const sinDracmaReto = (privada?.dracmas ?? 0) < 1;
                return `<button class="ol-parar" type="button" data-retar="${esc(a.victima)}"${sinDracmaReto ? ' disabled style="opacity:.7;width:100%;height:42px;font-size:12px;position:relative;padding-right:26px;"' : ' style="width:100%;height:42px;font-size:12px;position:relative;padding-right:26px;"'}>${esc(otro?.nombre ?? a.victima)}<span style="position:absolute;top:50%;transform:translateY(-50%);right:8px;display:inline-flex;align-items:center;gap:2.4px;padding:3px 6px;border-radius:10.8px;background:rgba(0,0,0,.6);color:#fff;font:700 11px/1 ui-sans-serif,system-ui,sans-serif;"><img src="/app/juegos/olimpo/img/ui/dracma.png" alt="" style="width:14.4px;height:14.4px;object-fit:contain;" />1</span></button>`;
              }).join("")}
            </div>
          </div>` : ""}
          ${acciones.some((a) => a.tipo === "preguntar_ubicacion") ? `<div class="ol-acciones-sub">
            <h5>Preguntar dónde está en el Olimpo</h5>
            <div style="display:grid;grid-template-columns:1fr 1fr 2fr;gap:8px;width:100%;">
              <select data-preguntar-clase style="padding:8px 24px 8px 10px;border-radius:8px;border:1px solid rgba(242,234,221,.2);background:rgba(255,255,255,.04);color:rgba(242,234,221,.9);font-size:13px;">
                <option value="cofre">Cofre</option>
                <option value="llave">Llave</option>
              </select>
              <select data-preguntar-numero style="padding:8px 24px 8px 10px;border-radius:8px;border:1px solid rgba(242,234,221,.2);background:rgba(255,255,255,.04);color:rgba(242,234,221,.9);font-size:13px;">
                ${Array.from({ length: 15 }, (_, i) => i + 1).map((n) => `<option value="${n}">${n}</option>`).join("")}
              </select>
              <button class="ol-parar" type="button" data-preguntar-btn style="width:100%;height:42px;font-size:12px;position:relative;padding:0 13px;text-align:left;">Preguntar<span style="position:absolute;top:50%;transform:translateY(-50%);right:13px;display:inline-flex;align-items:center;gap:2.4px;padding:3px 6px;border-radius:10.8px;background:rgba(0,0,0,.6);color:#fff;font:700 11px/1 ui-sans-serif,system-ui,sans-serif;"><img src="/app/juegos/olimpo/img/ui/dracma.png" alt="" style="width:14.4px;height:14.4px;object-fit:contain;" />1</span></button>
            </div>
          </div>` : ""}
          ${!privada?.fogataRojaObligado && (privada?.dracmas ?? 0) >= 5 && acciones.some((a) => a.tipo === "cambiar_farol")
            ? `<div class="ol-acciones-sub">
                <h5>Cambiar insignia</h5>
                <button class="ol-parar" type="button" data-abrir-insignia style="width:100%;height:42px;font-size:12px;position:relative;padding-right:13px;">Cambiar insignia<span style="position:absolute;top:50%;transform:translateY(-50%);right:13px;display:inline-flex;align-items:center;gap:2.4px;padding:3px 6px;border-radius:10.8px;background:rgba(0,0,0,.6);color:#fff;font:700 11px/1 ui-sans-serif,system-ui,sans-serif;"><img src="/app/juegos/olimpo/img/ui/dracma.png" alt="" style="width:14.4px;height:14.4px;object-fit:contain;" />5</span></button>
              </div>`
            : ""}
        </section>` : ""}
        ${enLaSala.length ? "" : `<p class="ol-vacio">No hay nadie más con este farol.</p>`}
                 ${(privada?.acusacionesPendientes ?? []).length && (pasoActivo === null || pasoActivo === "Votar acusación") ? `<section class="ol-acciones-libres">
          <h4 class="ol-acciones-titulo">Votar acusación</h4>
          <div data-acusaciones>${(privada?.acusacionesPendientes ?? []).map((ac) => `
            <div class="ol-nota ol-centrado" style="margin-top:8px">
              <p><b>${esc(ac.acusadorNombre)}</b> acusa a <b>${esc(ac.victimaNombre)}</b> de traición.</p>
              <p style="margin:4px 0 0;font:400 11px/1.4 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.6);">El acusador cuenta como voto a favor. Las abstenciones no cuentan.</p>
              <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:6px">
                <button class="ol-parar" type="button" data-votar-acusacion="${esc(ac.id)}" data-voto="si">A favor</button>
                <button class="ol-parar" type="button" data-votar-acusacion="${esc(ac.id)}" data-voto="no">En contra</button>
                <button class="ol-parar" type="button" data-votar-acusacion="${esc(ac.id)}" data-voto="abstencion">Abstenerse</button>
              </div>
            </div>`).join("")}</div>
        </section>` : `<div data-acusaciones hidden></div>`}
        ${enEscondite && puedeElegirNoche && (pasoActivo === null || pasoActivo === "Acciones libres" || pasoActivo === "Elegir caseta (noche)") ? `<section class="ol-acciones-libres">
          <h4 class="ol-acciones-titulo">3 · Noche</h4>
          <button class="ol-parar ol-llevar" type="button" data-noche-abrir style="width:100%"${bloqueoNoche ? " disabled" : ""}>Elegir dónde pasar la noche</button>
          <p class="ol-nota ol-centrado" style="margin:0;">${esc(bloqueoNoche || "Cuando termines en el Panteón, elige dónde duermes.")}</p>
        </section>` : ""}
        ${(privada?.entroHoy && ((privada?.fogataRoja && !(privada?.fogataRojaObligado && privada?.cambioInsigniaPendiente)) || (privada?.fogataAzul && (esHijoAzul ? !!privada?.regaloAzul : !roboPasado)) || (esHijoVerde && !cambioRojoPendiente && (privada?.regaloVerde || !privada?.ultimoRegaloRecogidoDia))))
          ? `<div class="ol-fogatas-bloque" style="margin:10px 0;padding:12px;border:1px solid rgba(230,193,105,.3);border-radius:10px;background:rgba(230,193,105,.05);display:flex;flex-direction:column;gap:10px;text-align:center;">
              ${privada?.fogataRoja && !(privada?.fogataRojaObligado && privada?.cambioInsigniaPendiente)
                ? `<h4 style="margin:0;font-size:14px;color:#e77a5a;">FOGATA ROJA, TRAICIÓN</h4>${privada?.fogataRojaObligado
                      ? `<p class="ol-nota" style="color:#e77a5a;margin:0 0 8px;">Debes cambiar tu insignia, efectivo mañana</p>
                         <button class="ol-parar ol-llevar" type="button" data-abrir-insignia>Cambiar insignia</button>`
                      : `<p class="ol-nota" style="margin:0;color:rgba(242,234,221,.7);">No has sido elegido para el cambio de insignia.</p>`}
                ` : ""}
              ${esHijoVerde && !cambioRojoPendiente && (privada?.regaloVerde || !privada?.ultimoRegaloRecogidoDia)
                ? `<div style="padding:8px;border:1px solid rgba(64,201,162,.4);border-radius:8px;background:rgba(64,201,162,.08);">
                    <h4 style="margin:0 0 6px;font-size:14px;color:#40c9a2;text-transform:uppercase;">FOGATA VERDE</h4>
                    ${privada?.regaloVerde
                      ? `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
                          <span style="display:block;font:600 10px/1.2 -apple-system,system-ui,sans-serif;color:rgba(64,201,162,.9);text-transform:uppercase;">${privada.regaloVerde.dios ? `regalo de ${esc(privada.regaloVerde.dios)}` : "regalo"}. tócalo para recogerlo.</span>
                          <button class="ol-inv-slot" type="button" data-recoger-regalo style="width:84px;height:84px;"><img class="ol-inv-slot-img" src="/app/juegos/olimpo/img/cofres-y-llaves/${privada.regaloVerde.clase === "llave" ? "llave" : "cofre"}-${String(privada.regaloVerde.numero).padStart(2, "0")}.webp" alt="${privada.regaloVerde.clase} ${privada.regaloVerde.numero}" width="256" height="256" loading="lazy" onerror="this.style.display='none'" /><span class="ol-inv-slot-num ol-inv-slot-num-esq">${privada.regaloVerde.numero}</span></button>
                        </div>`
                      : `<p class="ol-nota" style="margin:0;color:rgba(242,234,221,.7);">Fogata verde en la sala de ${esc(insigniaActual ?? "")}: sus hijos reciben un regalo. ${privada?.ultimoRegaloRecogidoDia ? "Ya has recogido el tuyo." : ""}</p>`}
                  </div>`
                : ""}
              ${privada?.fogataAzul && !cambioRojoPendiente && !regaloVerdePendiente && (esHijoAzul ? !!privada?.regaloAzul : !roboPasado)
                ? `<div style="padding:8px;border:1px solid rgba(108,170,255,.4);border-radius:8px;background:rgba(108,170,255,.08);">
                    <h4 style="margin:0 0 6px;font-size:14px;color:#6cf;text-transform:uppercase;">FOGATA AZUL</h4>
                    ${esHijoAzul
                      ? `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
                          <span style="display:block;font:600 10px/1.2 -apple-system,system-ui,sans-serif;color:rgba(108,170,255,.9);text-transform:uppercase;">regalo de una sala más al día siguiente. tócalo para recogerlo.</span>
                          <button class="ol-inv-slot" type="button" data-recoger-regalo-azul style="width:84px;height:84px;">
                            <img class="ol-inv-slot-img" src="/app/juegos/olimpo/img/estancias/puertas/puerta-1.webp?v=2" alt="sala extra" width="256" height="256" loading="lazy" onerror="this.style.display='none'" />
                            <span class="ol-inv-slot-cuenta" style="pointer-events:none;">+1</span>
                          </button>
                        </div>`
                      : `<p class="ol-nota" style="margin:0;color:rgba(242,234,221,.7);">Fogata azul en la sala de ${esc(privada?.fogataAzulDios ?? "")}: sus hijos ganan una sala extra mañana.</p>`}
                  </div>`
                : ""}
            </div>`
          : ""}
        <div class="ol-prueba-mini" hidden data-acusar-modal>
          <div class="ol-prueba-mini-caja">
            <p><b>Acusar de impostor.</b><br /><span data-acusar-info>Elige a quién acusas de llevar una insignia falsa.</span></p>
            <div data-acusar-lista style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:8px 0;"></div>
            <button class="ol-prueba-mini-cerrar" type="button" data-acusar-cerrar>Cerrar</button>
          </div>
        </div>
        <div class="ol-prueba-mini" hidden data-acusar-confirm>
          <div class="ol-prueba-mini-caja" style="position:relative">
            <button type="button" data-acusar-confirm-cerrar aria-label="Cerrar" style="position:absolute;top:5px;right:6px;border:0;background:none;font:700 16px/1 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.6);cursor:pointer;padding:2px 6px">✕</button>
            <p style="margin:0"><b>Confirmar acusación.</b><br />¿Cómo acusas a <span data-acusar-nombre></span> de traición?</p>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">
              <button class="ol-parar" type="button" data-acusar-confirmar="mesa" style="width:100%">Acusación de mesa ${badgeDracma(2)}</button>
              <button class="ol-parar" type="button" data-acusar-confirmar="directa" style="width:100%">Acusación directa ${badgeDracma(4)}</button>
            </div>
          </div>
        </div>
        <div class="ol-prueba-mini" hidden data-slot-accion-modal>
          <div class="ol-prueba-mini-caja" style="position:relative">
            <button type="button" data-slot-accion-cerrar aria-label="Cerrar" style="position:absolute;top:2px;right:6px;border:0;background:none;font:700 16px/1 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.6);cursor:pointer;padding:2px 6px">✕</button>
            <p><b style="display:block;margin-bottom:10px"><span data-slot-accion-nombre></span></b></p>
            <div data-slot-accion-lista style="display:flex;flex-direction:column;gap:6px;align-items:stretch"></div>
          </div>
        </div>

      </section></div>

      <div class="ol-vista" data-vista="reglas"><section class="ol-bloque">
        <h3 class="ol-h3 ol-centrado ol-h3-pistas">Reglas</h3>
        <div class="ol-carta"><div><b>Objetivo</b><p>Cuando alguien consigue todos los augurios, la partida se para y todos los reciben. Cada uno empieza su cuenta atrás y resuelve la tabla entera de los altares (cinco altares y cinco categorías: dios, objeto, criatura, vigilia y poder). Gana quien consigue la mejor puntuación: velocidad (60 %) más augurios (40 %). Cada fallo suma 2 minutos.</p></div></div>
        <div class="ol-carta"><div><b>Dios e insignia</b><p>Cada jugador desciende de un dios y su linaje es secreto. Al empezar eliges la insignia que llevas: la de tu dios o la de otro. La insignia solo engaña: tu casa es la de tu linaje. Llevar tu insignia te deja entrar en dos salas al día; con una ajena, en una. Si ya has entrado en sala, puedes cambiar tu insignia por 5 dracmas (una vez al día) en «Acciones libres». Si la fogata roja te obliga a cambiarla, el cambio es gratis.</p></div></div>
        <div class="ol-carta"><div><b>El día y las salas</b><p>Los turnos rotan cada amanecer. En tu turno eliges una sala: las abiertas son gratis y las de pago piden su llave, que se compra con dracmas. Al entrar haces la prueba y te llevas lo que hay: cofres, llaves, dracmas y objetos. En una búsqueda eliges 3 de los 5 escondites; en un pulso tienes que acertar 3 paradas. Al amanecer, todo el juego vuelve a las salas para todos, pero lo que ya has cogido no se te vuelve a ofrecer.</p></div></div>
        <div class="ol-carta"><div><b>Bolsa y arcón</b><p>Lo que coges va a tu bolsa y es lo único que te pueden robar de noche. Si amanece contigo, pasa al arcón de tu cabaña, que es seguro. En la bolsa y en el arcón tienes los objetos, los cofres y las llaves.</p></div></div>
        <div class="ol-carta"><div><b>Cofres, llaves y augurios</b><p>Cada cofre se abre con la llave del mismo número y te da una pista verdadera (un augurio), que se copia en tu cuaderno. Hay tantos cofres como pistas. Un cofre abierto ya no vale nada, pero cofre y llave usados sirven para forjar. Con dos piezas iguales o tres distintas forjas una pieza que te falte, por 2 dracmas.</p></div></div>
        <div class="ol-carta"><div><b>Acusaciones</b><p>Puedes acusar a otro de traición si llevas tu insignia de verdad y estáis en la misma sala. La acusación de mesa cuesta 2 dracmas y la votan los que están en la sala: gana si hay más votos a favor que en contra. La acusación directa cuesta 4 dracmas y se resuelve sin votación. Si quien acusa acierta y el acusado lleva insignia falsa, queda desenmascarado y vuelve a su insignia de verdad. La Máscara y el Espejo pueden anular una acusación.</p></div></div>
        <div class="ol-carta"><div><b>La noche</b><p>Al acabar tu turno eliges una caseta del campamento. El monstruo entra en varias casetas: si duermes en la suya, pierdes una cosa de la bolsa. Con las Manos de ladrón puedes robar a alguien esa noche. Quien lleva insignia falsa (el farsante) puede robar hasta a dos personas de su sala, y su caseta se elige a la vista. El Escudo, la Daga y el Velo de Nix te protegen esa noche.</p></div></div>
        <div class="ol-carta"><div><b>Las fogatas</b><p>Cada día arde una fogata en la sala de tu dios. Verde: sus hijos reciben un cofre o una llave del altar. Azul: sus hijos reciben una sala más para el día siguiente. Roja: los elegidos tienen que cambiar de insignia antes de dormir.</p></div></div>
        <div class="ol-carta"><div><b>Salir del Olimpo</b><p>En la recta final, en la pestaña Altares, empieza tu cuenta atrás y, debajo de los altares, aparece «Salir del Olimpo». Puedes fallar las veces que quieras: cada fallo suma 2 minutos a tu tiempo. Solo cuenta el acierto.</p></div></div>
        ${guiaObjetosHTML(new Set([...(bolsa?.objetos ?? []), ...(estante?.objetos ?? [])].map((o) => o?.clave ?? o)))}
      </section></div>

      <div class="ol-vista" data-vista="cabana"><section class="ol-bloque">
        <nav class="ol-cabana-subnav"${enRecta ? " hidden" : ""}>
          <button class="ol-cabana-tab${cabanaPanelActivo === "sospechas" ? " on" : ""}" type="button" data-cabana-tab="sospechas">Semidioses</button>
          <button class="ol-cabana-tab${cabanaPanelActivo === "inventario" ? " on" : ""}" type="button" data-cabana-tab="inventario">Arcón${abribles.length ? `<span class="ol-cabana-tab-cuenta">${abribles.length}</span>` : ""}</button>
          <span class="ol-cabana-subnav-centro" aria-hidden="true"></span>
                     <button class="ol-cabana-tab${cabanaPanelActivo === "pistas" ? " on" : ""}" type="button" data-cabana-tab="pistas">Augurios</button>
          <button class="ol-cabana-tab${cabanaPanelActivo === "matriz" ? " on" : ""}" type="button" data-cabana-tab="matriz">Altares</button>
        </nav>

        <div class="ol-cabana-panel"${cabanaPanelActivo !== "sospechas" ? ' hidden' : ''} data-cabana-panel="sospechas">
          <h3 class="ol-h3 ol-centrado ol-h3-pistas">Semidioses</h3>
          ${totalSospechas > 0 ? `<div style="margin:0 0 12px;padding:10px;border:1px solid rgba(230,193,105,.25);border-radius:10px;background:rgba(230,193,105,.06);">
            <div style="position:relative;text-align:center;margin:0 0 6px;">
              <p style="margin:0;font:700 10px/1 -apple-system,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:rgba(230,193,105,.8);">Aciertos de semidioses</p>
              <p style="position:absolute;right:0;top:0;margin:0;font:400 11px/1.2 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.6);white-space:nowrap;">${aciertosSospechas} de ${totalSospechas} bien</p>
            </div>
            <div style="display:flex;justify-content:center;gap:6px;margin:0 0 8px;">
              ${Array.from({ length: totalSospechas }, (_, i) => {
                const num = i + 1;
                const premio = premiosSospechas.find((f) => f.umbral === num);
                const ganado = !!premio && premio.dia > 0;
                const lleno = i < aciertosSospechas || ganado;
                return `<span style="width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font:700 10px/1 -apple-system,system-ui,sans-serif;border:1px solid ${lleno ? "rgba(230,193,105,.8)" : "rgba(242,234,221,.18)"};background:${lleno ? "rgba(230,193,105,.25)" : "transparent"};color:${lleno ? "#f2eadd" : "rgba(242,234,221,.35)"};">${ganado ? "✓" : num}</span>`;
              }).join("")}
            </div>
            <div class="ol-guia ol-guia-semidioses" role="group" aria-label="Fases de aciertos" style="margin-top:8px;">
              ${premiosSospechas.map((f, i) => {
                const hecho = f.dia > 0;
                const ahora = !hecho && aciertosSospechas >= f.umbral;
                const sub = hecho
                  ? (f.dia === Number(p.dia ?? 1) ? `Recompensa el día ${f.dia + 1}` : `Recibido el día ${f.dia + 1}`)
                  : `${f.umbral} de ${totalSospechas}`;
                return `<div class="ol-guia-paso${hecho ? " hecho" : ahora ? " ahora" : ""}">
                  <i>${hecho ? "✓" : f.n}</i>
                  <span class="ol-guia-paso-txt"><span>${f.titulo}</span><span class="ol-guia-paso-sub">${sub}</span></span>
                </div>`;
              }).join("")}
            </div>
          </div>` : ""}
          ${semidioses.filter((j) => j.id !== tu).length
            ? semidioses.filter((j) => j.id !== tu).map((j) => {
                const enMesa = jugadores?.find((x) => x.id === j.id);
                const sospechado = sospechas[j.id] ?? null;
                const miente = sospechado && j.insignia && sospechado !== j.insignia;
                const verdad = sospechado && j.insignia && sospechado === j.insignia;
                return `<div class="ol-sospecha${miente ? " miente" : verdad ? " verdad" : ""}" data-sospecha-slot="${esc(j.id)}">
                  <div class="ol-sospecha-izq">
                    <span class="ol-sospecha-nombre">${esc(j.nombre ?? "—")}</span>
                    <span class="ol-sospecha-farol-chapa${j.insignia ? "" : " vacio"}">
                      ${j.insignia ? `<img src="${insigniaDe(j.insignia)}" alt="${esc(j.insignia)}" width="80" height="80" />` : ""}
                    </span>
                    <span class="ol-sospecha-veredicto">${miente ? "Traición" : verdad ? "Verdad" : ""}</span>
                  </div>
                  <div class="ol-sospecha-insignias">
                    <div style="grid-column:1/-1;position:relative;display:flex;justify-content:center;">
                      <span class="ol-sospecha-titulo">Oráculo</span>
                      ${hechaHoy(j.id) && cambiosSospechasHoy < limiteSospechasDia ? `<span class="ol-sospecha-hecha">Hecho por hoy</span>` : ""}
                      ${cambiosSospechasHoy >= limiteSospechasDia ? `<span class="ol-sospecha-hecha">4 cambios por día</span>` : ""}
                    </div>
                    ${["Zeus","Atenea","Ares","Afrodita","Hades"].map((dios) =>
                      `<button class="ol-sospecha-ins${sospechado === dios ? " on" : ""}" type="button"${hechaHoy(j.id) || cambiosSospechasHoy >= limiteSospechasDia ? " disabled" : ""} data-sospecha="${esc(j.id)}" data-sospecha-dios="${esc(dios)}">
                        <span class="ol-sospecha-ins-chapa"><img src="${insigniaDe(dios)}" alt="${esc(dios)}" width="80" height="80" /></span>
                        <span class="ol-sospecha-ins-nom">${esc(dios)}</span>
                      </button>`
                    ).join("")}
                  </div>
                </div>`;
              }).join("")
            : `<p class="ol-vacio">Aún no hay otros semidioses en la partida.</p>`}
          ${otrosSospechas.length ? `<p class="ol-nota ol-centrado" style="margin:12px 0 0;">Toca una insignia por semidiós y día: se guarda sola. Puedes cambiar hasta 4 al día.</p>` : ""}
        </div>

        <div class="ol-cabana-panel"${cabanaPanelActivo !== "inventario" ? ' hidden' : ''} data-cabana-panel="inventario">
          <h3 class="ol-h3 ol-centrado ol-h3-pistas">Arcón</h3>
          <div class="ol-inv-secciones${modoApertura ? " modo-apertura" : ""}">${[
            { label: "Para abrir", items: abribles.map((n) => ({ numero: n, nombre: n })).sort((a, b) => a.numero - b.numero), ico: "📦", tipo: "cofre", attr: "data-abrir-directo", sinVacios: true },
            { label: "Cofres", items: cofresEstante, ico: "📦", tipo: "cofre", attr: "data-inv-cofre", forja: "cofre", offset: 0 },
            { label: "Llaves", items: llavesEstante, ico: "🗝️", tipo: "llave", attr: "data-inv-llave", forja: "llave", offset: 0 },
          ].filter((s) => s.label !== "Para abrir" || s.items.length > 0).map(({ label, items, ico, tipo, attr, sinVacios, forja, offset = 0, usado: esUsado }) => {
            const minSlots = sinVacios ? Math.max(items.length, 1) : Math.max(4, Math.ceil(items.length / 4) * 4);
            const dupSet = tipo === "cofre" ? cofresDups : tipo === "llave" ? llavesDups : new Set();
            const fraguaTipoSec = forja ?? null;
            const canon = fraguaTipoSec === "cofre" ? fraguaItemsCofres : fraguaTipoSec === "llave" ? fraguaItemsLlaves : [];
            const enModoForja = !!fraguaTipoSec && modoFragua === fraguaTipoSec;
            const puedeForjar = fraguaTipoSec === "cofre" ? fraguaCofre : fraguaTipoSec === "llave" ? fraguaLlave : false;
            const faltaForja = fraguaTipoSec === "cofre" ? fraguaCofreEstado.falta : fraguaTipoSec === "llave" ? fraguaLlaveEstado.falta : false;
            const faltaPago = fraguaTipoSec === "cofre" ? !fraguaCofreEstado.pago : fraguaTipoSec === "llave" ? !fraguaLlaveEstado.pago : false;
            const selArr = (fraguaTipoSec && enModoForja) ? fraguaSelArr(fraguaTipoSec) : [];
            const selSet = new Set(selArr);
            const selNums = selArr.map((i) => canon[i]?.numero).filter((n) => Number.isFinite(n));
            const allSame = selNums.length >= 2 && selNums.every((n) => n === selNums[0]);
            const minSel = allSame ? 2 : 3;
            const listo = selNums.length >= minSel && selNums.length > 0;
            const slots = items.map((item, i) => {
              const idxForja = offset + i;
              const isSel = selSet.has(idxForja);
              const selAttr = (fraguaTipoSec && item.numero) ? ` data-fragua-slot-idx="${idxForja}" data-fragua-tipo="${fraguaTipoSec}" data-fragua-num="${item.numero}"` : "";
              const titulo = `${item.nombre ?? item.clave ?? item.numero ?? ""}${esUsado ? " · usado (no se abre; sirve para forjar)" : ""}`;
              return `<div class="ol-inv-slot${modoApertura && !esUsado && attr && cofreElegido?.numero === item.numero ? " elegido" : ""}${esUsado ? " usado" : ""}${dupSet.has(item.numero) ? " dup" : ""}${isSel ? " sel" : ""}"${attr ? ` ${attr}="${item.numero}"` : ""}${selAttr} title="${esc(titulo)}">${tipo && item.numero ? piezaImg(tipo, item.numero) : `<span class="ol-inv-slot-ico">${ico}</span>`}${(item?.numero != null || item?.nombre) ? `<span class="ol-inv-slot-num ol-inv-slot-num-esq">${esc(item.nombre ?? item.numero ?? item.clave ?? "")}</span>` : ""}</div>`;
            });
            const empties = Array(Math.max(0, minSlots - items.length)).fill(`<div class="ol-inv-slot vacio"></div>`);
            const instruccion = fraguaTipoSec === "cofre" ? `Selecciona dos cofres iguales o tres de diferente tipo. Cuesta ${COSTE_FORJA} dracmas.` : `Selecciona dos llaves iguales o tres de diferente tipo. Cuesta ${COSTE_FORJA} dracmas.`;
            return `<div class="ol-inv-seccion">
              <div class="ol-inv-seccion-cab" style="position:relative;margin-bottom:4px;margin-top:20px">
                <span class="ol-inv-label">${label}</span>
                ${fraguaTipoSec ? `<button class="ol-parar${enModoForja ? " on" : ""}" type="button" data-fragua-modo="${fraguaTipoSec}" style="position:absolute;right:0;bottom:5px;padding:8px 16px;font-size:13px;font-weight:700;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;min-width:110px;justify-content:center"${!enModoForja && !puedeForjar ? " disabled" : ""}>${enModoForja ? "Cancelar" : "Forjar"}</button>` : ""}
              </div>
              <div class="ol-inv-grid">${slots.join("")}${empties.join("")}</div>
              ${fraguaTipoSec ? (enModoForja ? `<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <button class="ol-parar ol-llevar" type="button" data-fragua-confirm="${fraguaTipoSec}" style="flex:1" ${listo && !faltaPago ? "" : "disabled"}>Forjar ${badgeDracma(COSTE_FORJA, 10)}${selNums.length ? ` (${selNums.length})` : ""}</button>
              </div>
              <p class="ol-nota ol-centrado ol-fragua-nota" style="margin-top:4px;font-size:11px">${instruccion}${selNums.length ? ` (${selNums.length} seleccionados)` : ""}</p>` : `<p class="ol-nota ol-centrado ol-fragua-nota" style="margin-top:4px;font-size:11px">Pulsa «Forjar» para seleccionar piezas. Cuesta ${COSTE_FORJA} dracmas.</p>`) : ""}
            </div>`;
          }).join("")}</div>

          ${estante.objetos.length ? `<div class="ol-inv-seccion" style="margin-top:8px">
            <div class="ol-inv-seccion-cab" style="position:relative;margin-bottom:4px;margin-top:20px">
              <span class="ol-inv-label">Objetos</span>
            </div>
            <div class="ol-inv-grid">${estante.objetos.map((o) => o?.clave ?? o).filter((clave, i, arr) => arr.indexOf(clave) === i).map((clave) => { const cuenta = estante.objetos.filter((o) => (o?.clave ?? o) === clave).length; return `<div class="ol-inv-slot" data-inv-objeto="${clave}" title="${esc(OBJETO_DICHO[clave] ?? clave)}"><img class="ol-inv-slot-img" src="/app/juegos/olimpo/img/objetos/${clave}.webp" alt="${OBJETO_DICHO[clave] ?? clave}" width="256" height="256" loading="lazy" onerror="this.style.display='none'" />${cuenta > 1 ? `<span class="ol-inv-slot-cuenta">${cuenta}</span>` : ""}<span class="ol-inv-slot-num ol-inv-slot-num-esq">${esc(OBJETO_DICHO[clave] ?? clave)}</span></div>`; }).join("")}</div>
          </div>` : ""}

          ${cofresUsados.length ? `<div class="ol-inv-seccion" style="margin-top:8px">
            <div class="ol-inv-seccion-cab" style="position:relative;margin-bottom:4px;margin-top:20px">
              <span class="ol-inv-label">Cofres usados</span>
            </div>
            <div class="ol-inv-grid">${cofresUsados.map((item) => `<div class="ol-inv-slot" style="opacity:.8;pointer-events:none" title="Cofre ${esc(item.numero)} · ya abierto">${piezaImg("cofre", item.numero)}<span class="ol-inv-slot-num ol-inv-slot-num-esq">${esc(item.nombre ?? item.numero)}</span></div>`).join("")}</div>
          </div>` : ""}

          ${(() => {
            const objetosMios = new Set([...(bolsa?.objetos ?? []), ...(estante?.objetos ?? [])].map((o) => o?.clave ?? o));
            if (privada?.mascaraArmada) objetosMios.add("mascara");
            if (privada?.espejoArmado) objetosMios.add("espejo");
            if (privada?.acusacionDirectaGratis) objetosMios.add("balanza");
            return guiaObjetosHTML(objetosMios);
          })()}

          <div class="ol-fragua-modal" hidden data-fragua-modal>
            <div class="ol-fragua-modal-caja">
              <button class="ol-bolsa-cerrar" type="button" data-fragua-modal-cerrar>✕</button>
              <h3 class="ol-h3 ol-centrado ol-h3-pistas">Forja</h3>
              <div class="ol-fragua-modal-cuerpo" data-fragua-modal-cuerpo></div>
              <div class="ol-bolsa-flecha-bot"></div>
              <div class="ol-bolsa-btns" style="margin-top:8px">
                <button class="ol-parar ol-llevar" type="button" data-fragua-modal-guardar style="flex:1;min-height:52px;font-size:13px">Guardar · ${COSTE_FORJA} dracmas</button>
              </div>
            </div>
          </div>
          ${(() => {
            const n = cofreAugurioPendiente;
            const pistaCofre = n == null ? null : (privada?.pistas ?? []).find((c) => c.numero === n);
            if (n != null && pistaCofre) cofreAugurioPendiente = null;
            else if (n != null && (privada?.abiertos ?? []).includes(n)) cofreAugurioPendiente = null;
            return pistaCofre
              ? `<div class="ol-arcon-modal" data-arcon-modal>
            <div class="ol-arcon-modal-caja">
              <p class="ol-arcon-modal-titulo" data-arcon-modal-titulo>Augurio ${n}</p>
              <p class="ol-arcon-modal-cuerpo" data-arcon-modal-cuerpo>${esc(pistaCofre.texto)}</p>
              <button class="ol-arcon-modal-cerrar" type="button" data-arcon-modal-cerrar>Guardar</button>
            </div>
          </div>`
              : `<div class="ol-arcon-modal" hidden data-arcon-modal>
            <div class="ol-arcon-modal-caja">
              <p class="ol-arcon-modal-titulo" data-arcon-modal-titulo></p>
              <p class="ol-arcon-modal-cuerpo" data-arcon-modal-cuerpo></p>
              <button class="ol-arcon-modal-cerrar" type="button" data-arcon-modal-cerrar>Guardar</button>
            </div>
          </div>`;
          })()}
          ${privada?.llavesSala?.length ? `<p class="ol-nota" style="margin-top:4px">Llaves de sala: ${privada.llavesSala.map((l) => esc(l.nombre)).join(", ")}.</p>` : ""}
        </div>

        <div class="ol-cabana-panel"${cabanaPanelActivo !== "pistas" ? ' hidden' : ''} data-cabana-panel="pistas">
          <h3 class="ol-h3 ol-centrado ol-h3-pistas">Augurios</h3>
          ${(() => {
            const total = p.pistasTotales ?? 0;
            if (!total) return `<p class="ol-vacio">Todavía no hay pistas en esta partida.</p>`;
            const mapaNumero = Object.fromEntries(pistas.map((x) => [x.numero, x]));
            return Array.from({ length: total }, (_, i) => {
              const n = i + 1;
              const x = mapaNumero[n];
              const tachada = pistasTachadas.has(n);
              return x
                ? `<div class="ol-pista-fila tiene${tachada ? " tachada" : ""}" data-pista-n="${n}">
                    <span class="ol-pista-num">${n}</span>
                    <span class="ol-pista-cuerpo">
                      <span class="ol-pista-origen ${x.origen === "sala" ? "sala" : x.origen === "cofre" ? "cofre" : x.origen === "recompensas" ? "recompensas" : "padre"}">${x.origen === "sala" ? "sala" : x.origen === "cofre" ? "cofre" : x.origen === "recompensas" ? "recompensas" : esc(x.origen ?? "padre")}</span>
                      <span class="ol-pista-texto">${esc(x.texto)}</span>
                    </span>
                    <button class="ol-pista-tachar" type="button" data-tachar-pista="${n}" title="Tachar">✕</button>
                  </div>`
                : `<div class="ol-pista-fila vacia">
                    <span class="ol-pista-num">${n}</span>
                    <span class="ol-pista-texto">—</span>
                  </div>`;
            }).join("");
          })()}
        </div>

        <div class="ol-cabana-panel"${cabanaPanelActivo !== "matriz" ? ' hidden' : ''} data-cabana-panel="matriz">
          <h3 class="ol-h3 ol-centrado ol-h3-pistas">Altares</h3>
          ${(() => {
            const semilla = p.semilla;
            if (!semilla) return `<p class="ol-vacio">La partida aún no tiene semilla.</p>`;
            const m = generarMatriz(semilla);
            const nombres = { dios: "Dios", objeto: "Objeto", criatura: "Criatura", vigilia: "Vigilia", poder: "Poder" };
            return `<table class="ol-matriz">
              <thead><tr>
                <th></th>
                ${m.altares.map((a, i) => `<th class="ol-matriz-th-altar"><img class="ol-matriz-th-altar-img" src="/app/juegos/olimpo/img/altares/altar-${i + 1}.webp" alt="Altar ${esc(a)}" title="Altar ${esc(a)}" loading="lazy" /></th>`).join("")}
              </tr></thead>
              <tbody>
                ${m.categorias.map(({ clave, valores }) => `
                  <tr>
                    <td><span class="ol-matriz-td-rot">${esc(nombres[clave] ?? clave)}</span></td>
                    ${m.altares.map((_, i) => {
                      const key = `${i}:${clave}`;
                      const val = matrizDeduccion[key] ?? null;
                      return `<td><button class="ol-matriz-celda${val ? " on" : ""}" type="button" data-mat-key="${esc(key)}" data-mat-valores="${esc(valores.join("|"))}">${val ? esc(val) : ""}</button></td>`;
                    }).join("")}
                  </tr>`).join("")}
              </tbody>
            </table>
            <p class="ol-nota" style="margin-top:14px;text-align:center">Toca una celda para anotar tu deducción. Las marcas son solo tuyas.</p>
            ${(() => {
              const plural = { dios: "Dioses", objeto: "Objetos", criatura: "Criaturas", vigilia: "Vigilias", poder: "Poderes" };
              return `<div class="ol-catalogo">
                <p class="ol-nota">En cada altar, uno de cada.</p>
                ${m.categorias.map(({ clave, valores }) => `
                  <div class="ol-cat-grupo">
                    <h4 class="ol-cat-tit">${esc(plural[clave] ?? clave)} <small>${valores.length}</small></h4>
                    <div class="ol-cat-lista">${[...valores].sort((a, b) => a.localeCompare(b, "es")).map((v) => `<span class="ol-cat-valor">${esc(v)}</span>`).join("")}</div>
                  </div>`).join("")}
              </div>`;
            })()}`;
          })()}
          ${(() => {
            const rf = privada?.rectaFinal;
            if (!rf) return "";
            const lista = (p.rectaFinal?.lista ?? []).filter((f) => f.terminado);
            const ganador = p.rectaFinal?.ganador ?? null;
            const accion = rf.terminado
              ? `<div class="ol-recta-cron">Has salido del Olimpo. Tu tiempo final es de ${esc(tiempoCron(rf.tiempoMs ?? 0))}${rf.fallos ? ` (${rf.fallos} ${rf.fallos === 1 ? "fallo" : "fallos"})` : ""}.</div>`
              : rf.empezado
                ? `<div class="ol-recta-cron">Tiempo: <span data-cronometro data-cronometro-desde="${esc(String(rf.empezadoEn ?? ""))}">0 s</span>${rf.fallos ? ` · ${rf.fallos} ${rf.fallos === 1 ? "fallo" : "fallos"} (+${rf.fallos * 2} min)` : ""}</div>
                   <button class="ol-parar" type="button" data-salir-olimpo>Salir del Olimpo</button>
                   <p class="ol-nota">Cada fallo suma 2 minutos a tu tiempo. Solo cuenta el acierto.</p>`
                : `<p class="ol-nota">Empieza tu cuenta atrás para resolver los altares.</p>`;
            const resultados = lista.length
              ? `<div class="ol-recta-lista">
                  <h4 class="ol-h3 ol-centrado">Resultados</h4>
                  <table class="ol-matriz ol-recta-tabla">
                    <thead><tr><th>#</th><th>Jugador</th><th>Tiempo</th><th>Velocidad</th><th>Augurios</th><th>Total</th></tr></thead>
                    <tbody>
                      ${lista.map((f) => `<tr${ganador === f.jugadorId ? ' class="ganador"' : ""}><td>${f.puesto}</td><td>${esc(f.nombre)}${ganador === f.jugadorId ? " · ganador" : ""}</td><td>${esc(tiempoCron(f.tiempoMs ?? 0))}</td><td>${esc(String(f.velocidad))}%</td><td>${esc(String(f.augurios))}%</td><td>${esc(String(f.total))}%</td></tr>`).join("")}
                    </tbody>
                  </table>
                </div>`
              : "";
            return `<div class="ol-recta-final">
              ${rf.terminado ? "" : `<h4 class="ol-h3 ol-centrado">Recta final</h4>`}
              ${accion}
              ${resultados}
            </div>`;
          })()}
        </div>
      </section></div>

      <div class="ol-vista" data-vista="pruebas"><section class="ol-bloque ol-pagina-pruebas">
        <h3 class="ol-h3">Pruebas · salas cerradas</h3>
        <p class="ol-nota">Banco de pruebas: entra en cualquier sala con cualquiera de sus tipos. No toca la partida.</p>
        <div class="ol-pruebas-grid">
          ${PRUEBAS_ESTANCIAS.flatMap((r) => r.tipos.map((t) => `<button class="ol-prueba-card" type="button" data-pruebas-sala="${esc(r.sala)}" data-pruebas-nombre="${esc(r.nombre)}" data-pruebas-tipo="${esc(t.tipo)}">
            ${t.img
              ? `<img class="ol-prueba-card-img" src="/app/juegos/olimpo/img/estancias/${esc(t.img)}.webp?v=2" alt="" width="887" height="887" loading="lazy" />`
              : `<span class="ol-prueba-card-sin-img" aria-hidden="true">${esc(r.nombre.slice(0, 1))}</span>`}
            <span class="ol-prueba-card-nombre">${esc(r.nombre)}</span>
            <span class="ol-prueba-card-tipo">${esc(t.etiqueta)}</span>
          </button>`)).join("")}
        </div>
      </section></div>

      ${privada?.rectaFinal?.bloqueado ? `<div class="ol-noche-modal ol-recta-modal" data-recta-modal>
        <div class="ol-recta-caja">
          <h2 class="ol-noche-titulo ol-centrado">Recta final del Olimpo</h2>
          <p class="ol-nota">${privada.rectaFinal.autor
            ? "Has conseguido todos los augurios. Resuelve lo antes posible los altares y sal del Olimpo. Esto es una cuenta atrás, comiénzalo cuando tú quieras y sé el mejor semidiós del Olimpo."
            : "Alguien ya ha conseguido todos los augurios, de manera que tú también los tienes. Resuelve lo antes posible los altares y sal del Olimpo. Esto es una cuenta atrás, comiénzalo cuando tú quieras y sé el mejor semidiós del Olimpo."}</p>
          <div class="ol-salida">
            <button class="ol-parar" type="button" data-empezar-recta>Empezar ya</button>
          </div>
        </div>
      </div>` : ""}
      <div class="ol-noche-modal" hidden data-noche-modal>
        <div class="ol-noche-caja">
          <h2 class="ol-noche-titulo ol-centrado">¿Qué pasó anoche? Día ${Math.max(1, (p.dia ?? 1) - 1)}</h2>
          <figure class="ol-noche-figura">
            <img src="/app/juegos/olimpo/img/estancias/campamento.webp?v=2" alt="El campamento, visto desde arriba" width="887" height="887" />
            <div class="ol-noche-mapa">
            ${(plano?.casetas ?? [])
              .map((c) => {
                const [x, y] = CASETAS_MAPA[c.id] ?? [50, 50];
                const escondites = noche?.escondites ?? {};
                const insigniaPorJugador = {
                  ...Object.fromEntries((p.jugadores ?? []).map((j) => [j.id, j.insignia])),
                  ...(noche?.insignias ?? {}),
                };
                if (!noche?.insignias?.[tu] && (privada?.insignia ?? privada?.linaje)) insigniaPorJugador[tu] = privada?.insignia ?? privada?.linaje;
                const durmientes = Object.entries(escondites)
                  .filter(([, cas]) => cas === c.id)
                  .map(([id]) => id);
                let conos = "";
                if (durmientes.length === 1) {
                  const dios = insigniaPorJugador[durmientes[0]];
                  if (dios) conos = `<span class="ol-noche-cono-wrap ol-noche-cono-solo"><img class="ol-noche-cono ol-noche-cono-grande" src="${insigniaDe(dios)}" alt="" /></span>`;
                } else if (durmientes.length > 1) {
                  const n = durmientes.length;
                  conos = `<div class="ol-noche-conos-grupo">${durmientes
                    .map((id, i) => {
                      const dios = insigniaPorJugador[id];
                      if (!dios) return "";
                      const offset = Math.round((i - (n - 1) / 2) * 11);
                      return `<span class="ol-noche-cono-wrap" style="transform:translate(calc(-50% + ${offset}px),-50%)"><img class="ol-noche-cono ol-noche-cono-pequeno" src="${insigniaDe(dios)}" alt="" /></span>`;
                    })
                    .join("")}</div>`;
                }
                const tuAqui = enEscondite
                  ? casetaNoche === c.id
                  : Object.entries(escondites).some(([id, cas]) => id === tu && cas === c.id);
                const bloqueadoNoche = !!(privada?.fogataRojaObligado && !privada?.cambioInsigniaPendiente);
                return `<button class="ol-noche-sitio" type="button" data-noche-sitio="${esc(c.id)}" aria-label="${esc(c.nombre)}" style="left:${x}%;top:${y}%" ${bloqueadoNoche ? "disabled" : ""}>${tuAqui ? `<span class="ol-noche-tu">Tú</span>` : ""}<span class="ol-noche-conos">${conos}</span></button>`;
              })
              .join("\n            ")}
            <i class="ol-noche-punto" data-noche-punto hidden></i>
            </div>
          </figure>
          <p class="ol-noche-pie" hidden data-noche-pie></p>
          <div class="ol-noche-resumen" hidden data-noche-resumen>${resumenNoche}</div>
          <button class="ol-parar" type="button" data-noche-pasar disabled>Pasar la noche</button>
          <button class="ol-parar" type="button" data-noche-cerrar hidden>${quedaTrasNoche ? "Guardar en el arcón" : "Cerrar"}</button>
        </div>
      </div>

      <div class="ol-ficha-modal" hidden data-ficha-modal>
        <div class="ol-ficha-caja">
          <h3 class="ol-ficha-titulo ol-centrado" data-ficha-titulo></h3>
          <div class="ol-bolsa-grid ol-ficha-grid" data-ficha-grid></div>
          <button class="ol-parar" type="button" data-ficha-cerrar>Cerrar</button>
        </div>
      </div>

      <div class="ol-hojas">

      <section class="ol-hoja ol-hoja-bolsa" data-hoja="dioses" hidden>
        <button class="ol-bolsa-cerrar" type="button" data-hoja-btn="dioses">✕</button>
        <h3 class="ol-h3 ol-centrado ol-h3-pistas">Tu bolsa</h3>
        <div class="ol-bolsa-grid">${(() => {
          const todos = [
            ...bolsa.cofres.map((c) => { const n = c?.numero ?? c; return { img: piezaImg("cofre", n), num: n, attr: `data-inv-cofre="${n}"` }; }),
                         ...bolsa.llaves.map((c) => { const n = c?.numero ?? c; return { img: piezaImg("llave", n), num: n, attr: `data-inv-llave="${n}"` }; }),
             ...[...bolsa.objetos, ...estante.objetos].map((o) => o?.clave ?? o).filter((clave, i, arr) => arr.indexOf(clave) === i).map((clave) => {
               const cuenta = [...bolsa.objetos, ...estante.objetos].filter((o) => (o?.clave ?? o) === clave).length;
               return { img: `<img class="ol-inv-slot-img" src="/app/juegos/olimpo/img/objetos/${clave}.webp" alt="${OBJETO_DICHO[clave] ?? clave}" width="256" height="256" loading="lazy" onerror="this.style.display='none'" />`, num: OBJETO_DICHO[clave] ?? clave, attr: `data-inv-objeto="${clave}"`, cuenta };
             }),


          ];
          const slots = todos.map((i) => `<div class="ol-inv-slot"${i.attr ? ` ${i.attr}` : ""}>${i.img ?? `<span class="ol-inv-slot-ico">${i.ico}</span>`}${i.cuenta > 1 ? `<span class="ol-inv-slot-cuenta">${i.cuenta}</span>` : ""}<span class="ol-inv-slot-num">${i.num}</span></div>`);
          const empties = Array(Math.max(0, 8 - todos.length)).fill(`<div class="ol-inv-slot vacio"></div>`);
          return slots.join("") + empties.join("");
        })()}</div>
        <div class="ol-bolsa-flecha-bot"></div>
                  <div class="ol-bolsa-btns ol-bolsa-usar">
          <button class="ol-parar ol-llevar" type="button" data-usar-objeto hidden>Usar</button>
        </div>
      </section>

      <section class="ol-hoja" data-hoja="ciclo" hidden>
        <h3 class="ol-h3">Ciclo de partida</h3>
        <ul class="ol-mapa">
          ${secciones
            .map(
              (s) => `
            <li class="ol-mapa-item ${s.estado === "listo" ? "listo" : ""}">
              <b>${esc(s.titulo)}</b>
              <small>${s.estado === "listo" ? "en pie" : "por definir"}</small>
            </li>`
            )
            .join("")}
        </ul>
      </section>
      </div>

      ${enFarol || enRecta ? "" : `<button class="ol-bolsa-fija" type="button" data-bolsa-abrir aria-label="Abrir la bolsa" title="Bolsa"><img src="/app/juegos/olimpo/img/ui/bolsa.webp" alt="Bolsa" width="256" height="256" /></button>`}
      ${enRecta ? `<nav class="ol-menu ol-menu-recta" aria-label="Recta final">
        <button class="ol-menu-btn${cabanaPanelActivo === "pistas" ? " abierta" : ""}" type="button" data-recta-tab="pistas">Augurios</button>
        <button class="ol-menu-centro" type="button" aria-label="Tu insignia" disabled>
          ${insigniaActual
            ? `<span class="ol-menu-insignia"><img src="${insigniaDe(insigniaActual)}" alt="Insignia de ${esc(insigniaActual)}" width="294" height="293" /></span>`
            : `<span class="ol-menu-insignia"></span>`}
        </button>
        <button class="ol-menu-btn${cabanaPanelActivo === "matriz" ? " abierta" : ""}" type="button" data-recta-tab="matriz">Altares</button>
      </nav>` : `<nav class="ol-menu" aria-label="Tu mesa">
        <button class="ol-menu-btn" type="button" data-vista-btn="olimpo" ${enSala || enFarol ? "disabled" : ""}>Olimpo</button>
        <button class="ol-menu-btn" type="button" data-vista-btn="sala" ${enSala || enFarol ? "disabled" : ""}>Panteón</button>
        <button class="ol-menu-centro" type="button" data-vista-btn="insignia" aria-label="Tu insignia" ${enSala ? "disabled" : ""}>
          ${insigniaActual
            ? `<span class="ol-menu-insignia" style="position:relative;overflow:hidden;">${privada?.cambioInsigniaPendiente
                ? `<img src="${insigniaDe(insigniaActual)}" alt="Insignia de ${esc(insigniaActual)}" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:contain;clip-path:inset(0 0 0 50%);" /><img src="${insigniaDe(privada.cambioInsigniaPendiente)}" alt="Insignia de ${esc(privada.cambioInsigniaPendiente)}" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:contain;clip-path:inset(0 50% 0 0);" />`
                : `<img src="${insigniaDe(insigniaActual)}" alt="Insignia de ${esc(insigniaActual)}" width="294" height="293" />`}</span>`
            : `<span class="ol-menu-insignia"></span>`}
        </button>
                 <button class="ol-menu-btn" type="button" data-vista-btn="cabana" ${enSala || enFarol ? "disabled" : ""}>Cabaña${abribles.length ? `<span class="ol-cabana-tab-cuenta">${abribles.length}</span>` : ""}</button>
                   ${PRUEBAS_VISIBLE ? `<button class="ol-menu-btn" type="button" data-vista-btn="pruebas" ${enSala || enFarol ? "disabled" : ""}>Pruebas</button>` : ""}
        <button class="ol-menu-btn" type="button" data-vista-btn="reglas" ${enSala || enFarol ? "disabled" : ""}>Reglas</button>
      </nav>`}
    </div>`;

  const esperando = () => {
    for (const b of contenedor.querySelectorAll("button")) b.disabled = true;
    const linea = contenedor.querySelector(".ol-turno");
    if (linea) linea.textContent = "Enviando tu elección…";
  };

  for (const boton of contenedor.querySelectorAll("[data-voto-expulsion]")) {
    boton.addEventListener("click", () => {
      const accion = acciones.find((a) => a.tipo === "votar_expulsion" && a.victima === boton.dataset.votoExpulsion);
      if (!accion) return;
      esperando();
      alAccion(accion);
    });
  }
  for (const boton of contenedor.querySelectorAll("[data-recoger-regalo]")) {
    boton.addEventListener("click", () => {
      const accion = acciones.find((a) => a.tipo === "recoger_regalo");
      if (!accion) return;
      esperando();
      alAccion(accion);
    });
  }
  for (const boton of contenedor.querySelectorAll("[data-recoger-regalo-azul]")) {
    boton.addEventListener("click", () => {
      const accion = acciones.find((a) => a.tipo === "recoger_regalo_azul");
      if (!accion) return;
      esperando();
      alAccion(accion);
    });
  }
  for (const boton of contenedor.querySelectorAll("[data-votar-acusacion]")) {
    boton.addEventListener("click", () => {
      const accion = { tipo: "votar_acusacion", acusacion: boton.dataset.votarAcusacion, voto: boton.dataset.voto };
      esperando();
      alAccion(accion);
    });
  }
  /* Tipo de acusación elegido en «Acciones libres» (mesa o directa). */
  let acusarTipoSel = null;
  /* Abrir la confirmación de acusación y marcar qué tipos puede pagar. */
  const abrirConfirmAcusar = () => {
    const mc = contenedor.querySelector("[data-acusar-confirm]");
    if (!mc) return;
    const misDracmas = (p.jugadores ?? []).find((j) => j.id === tu)?.dracmas ?? 0;
    const gratisDirecta = !!privada?.acusacionDirectaGratis;
    const bm = mc.querySelector('[data-acusar-confirmar="mesa"]');
    const bd = mc.querySelector('[data-acusar-confirmar="directa"]');
    if (bm) bm.disabled = misDracmas < 2;
    if (bd) {
      bd.disabled = misDracmas < 4 && !gratisDirecta;
      bd.innerHTML = gratisDirecta ? "Acusación directa · gratis" : `Acusación directa ${badgeDracma(4)}`;
    }
    mc.hidden = false;
  };
  /* Abrir modal de acusación desde el panel de acciones. */
  for (const boton of contenedor.querySelectorAll("[data-abrir-acusar]")) {
    boton.addEventListener("click", () => {
      acusarTipoSel = boton.dataset.acusarTipo || null;
      const modal = contenedor.querySelector("[data-acusar-modal]");
      const info = contenedor.querySelector("[data-acusar-info]");
      if (info) {
        info.textContent = acusarTipoSel === "directa"
          ? "Acusación directa · 4 dracmas: se resuelve al momento. Elige a quién acusas."
          : acusarTipoSel === "mesa"
            ? "Acusación de mesa · 2 dracmas: la mesa vota. Elige a quién acusas."
            : "Elige a quién acusas de llevar una insignia falsa.";
      }
      const lista = contenedor.querySelector("[data-acusar-lista]");
      if (lista) {
        lista.innerHTML = "";
        for (const j of enLaSala) {
          if (j.id === tu || acusadosHoy.has(j.id)) continue;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 4px;border-radius:10px;border:.5px solid rgba(230,193,105,.4);background:rgba(12,9,7,.62);cursor:pointer;color:rgba(242,234,221,.9);font:600 9px/1.1 -apple-system,system-ui,sans-serif;";
          btn.innerHTML = `<span style="display:block;width:40px;height:40px;border-radius:50%;overflow:hidden;background:#0e0b09;"><img src="${insigniaDe(j.insignia)}" alt="${esc(j.insignia ?? "")}" style="display:block;width:100%;height:100%;object-fit:contain;" /></span><span style="display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(j.nombre ?? j.id)}</span>`;
          btn.addEventListener("click", () => {
            const tipoSel = acusarTipoSel;
            if (tipoSel) {
              if (modal) modal.hidden = true;
              acusarTipoSel = null;
              esperando();
              alAccion({ tipo: tipoSel === "directa" ? "acusar_directo" : "acusar_impostor", victima: j.id });
              return;
            }
            acusarVictimaSel = j.id;
            const ns = contenedor.querySelector("[data-acusar-nombre]");
            if (ns) ns.textContent = j.nombre ?? j.id;
            if (modal) modal.hidden = true;
            abrirConfirmAcusar();
          });
          lista.appendChild(btn);
        }
      }
      if (modal) modal.hidden = false;
    });
  }
  /* Abrir modal de votación desde el panel de acciones. */
  for (const boton of contenedor.querySelectorAll("[data-abrir-votar]")) {
    boton.addEventListener("click", () => {
      const seccion = contenedor.querySelector("[data-acusaciones]");
      if (seccion) seccion.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }
  let acusarVictimaSel = null;
  /* Tocar un slot de otro jugador abre un menú de acciones para ese jugador. */
  for (const slot of contenedor.querySelectorAll("[data-slot-accion]")) {
    slot.addEventListener("click", () => {
      const victimaId = slot.dataset.slotAccion;
      const j = enLaSala.find((x) => x.id === victimaId);
      const nombre = j?.nombre ?? victimaId;
      const modal = contenedor.querySelector("[data-slot-accion-modal]");
      const nombreSpan = contenedor.querySelector("[data-slot-accion-nombre]");
      if (nombreSpan) nombreSpan.textContent = nombre;
      const lista = contenedor.querySelector("[data-slot-accion-lista]");
      if (lista) {
        lista.innerHTML = "";
        /* Acusar de traición. */
        if (acusarDisponible && victimaId !== tu && !acusadosHoy.has(victimaId)) {
          const btn = document.createElement("button");
          btn.className = "ol-parar ol-llevar";
          btn.type = "button";
          btn.textContent = "Acusar de traición";
          btn.addEventListener("click", () => {
            acusarVictimaSel = victimaId;
            const ns = contenedor.querySelector("[data-acusar-nombre]");
            if (ns) ns.textContent = nombre;
            if (modal) modal.hidden = true;
            abrirConfirmAcusar();
          });
          lista.appendChild(btn);
        }
        /* Robar (farsante): marcar/desmarcar. Solo mientras se está robando;
           una vez pasado a Acciones libres, ya no se puede desclicar. */
        const robarAccion = acciones.find((a) => a.tipo === "robar" && a.victima === victimaId);
        if (robarAccion && puedeRobarAhora) {
          const btn = document.createElement("button");
          btn.className = "ol-parar ol-llevar";
          btn.type = "button";
          const marcado = (privada?.robo ?? []).includes(victimaId);
          btn.textContent = marcado ? "✓ Marcado para robo" : "Marcar para robo";
          btn.addEventListener("click", () => {
            if (modal) modal.hidden = true;
            esperando();
            alAccion(robarAccion);
          });
          lista.appendChild(btn);
        }
        /* Usar Cristal Revelador si lo tienes. */
        const tieneCristal = [...(bolsa?.objetos ?? []), ...(estante?.objetos ?? [])].some((o) => (o?.clave ?? o) === "cristal");
        if (tieneCristal) {
          const btn = document.createElement("button");
          btn.className = "ol-parar ol-llevar";
          btn.type = "button";
          btn.textContent = "Usar Cristal Revelador";
          btn.addEventListener("click", () => {
            if (modal) modal.hidden = true;
            const miSalaId = (p.jugadores ?? []).find((x) => x.id === tu)?.sala ?? null;
            const accion = { tipo: "usar_objeto", objeto: "cristal" };
            accion.jugador = victimaId;
            if (miSalaId) accion.sala = miSalaId;
            esperando();
            alAccion?.(accion);
          });
          lista.appendChild(btn);
        }
        if (!lista.children.length) {
          const p2 = document.createElement("p");
          p2.className = "ol-nota ol-centrado";
          p2.textContent = "Sin acciones disponibles.";
          lista.appendChild(p2);
        }
      }
      if (modal) modal.hidden = false;
    });
  }
  const cerrarSlotAccion = contenedor.querySelector("[data-slot-accion-cerrar]");
  if (cerrarSlotAccion) cerrarSlotAccion.addEventListener("click", () => {
    const modal = contenedor.querySelector("[data-slot-accion-modal]");
    if (modal) modal.hidden = true;
  });
  for (const confirmarAcusar of contenedor.querySelectorAll("[data-acusar-confirmar]")) {
    confirmarAcusar.addEventListener("click", () => {
      if (!acusarVictimaSel) return;
      const tipo = confirmarAcusar.dataset.acusarConfirmar === "directa" ? "acusar_directo" : "acusar_impostor";
      const accion = { tipo, victima: acusarVictimaSel };
      const modalConf = contenedor.querySelector("[data-acusar-confirm]");
      if (modalConf) modalConf.hidden = true;
      esperando();
      alAccion(accion);
      acusarVictimaSel = null;
    });
  }
  const cancelarAcusar = contenedor.querySelector("[data-acusar-confirm-cerrar]");
  if (cancelarAcusar) cancelarAcusar.addEventListener("click", () => {
    const modalConf = contenedor.querySelector("[data-acusar-confirm]");
    if (modalConf) modalConf.hidden = true;
    acusarVictimaSel = null;
  });
  const cerrarAcusar = contenedor.querySelector("[data-acusar-cerrar]");
  if (cerrarAcusar) cerrarAcusar.addEventListener("click", () => {
    acusarTipoSel = null;
    const modal = contenedor.querySelector("[data-acusar-modal]");
    if (modal) modal.hidden = true;
  });
  /* Robo: marcar o desmarcar a la persona tocada en «Acciones libres». */
  for (const b of contenedor.querySelectorAll("[data-robar-btn]")) {
    b.addEventListener("click", () => {
      const id = b.dataset.robarBtn;
      const accion = acciones.find((a) => a.tipo === "robar" && a.victima === id);
      if (!accion) return;
      esperando();
      alAccion(accion);
    });
  }
  /* R57–R61: presentar los altares y salir del Olimpo. Se manda la tabla
     entera; el motor decide si cuadra y cierra la partida. */
  for (const boton of contenedor.querySelectorAll("[data-salir-olimpo]")) {
    boton.addEventListener("click", () => {
      const salida = privadaViva?.salidaOlimpo ?? null;
      if (salida && !salida.puede) {
        alert(salida.motivo ?? "Ahora no puedes salir del Olimpo.");
        return;
      }
      if (!p.semilla) return;
      const m = generarMatriz(p.semilla);
      const claves = m.categorias.map((c) => c.clave);
      const altares = m.altares.map((_, i) => {
        const altar = {};
        for (const clave of claves) altar[clave] = matrizDeduccion[`${i}:${clave}`] ?? null;
        return altar;
      });
      if (altares.some((a) => claves.some((c) => !a[c]))) {
        alert("Faltan casillas en tus altares: rellena las 25 para salir del Olimpo.");
        return;
      }
      boton.disabled = true;
      esperando();
      alAccion({ tipo: "salir_olimpo", altares });
    });
  }
  /* R124: empezar la cuenta atrás (el modal sigue bloqueando hasta pulsar). */
  for (const b of contenedor.querySelectorAll("[data-empezar-recta]")) {
    b.addEventListener("click", () => {
      b.disabled = true;
      cabanaPanelActivo = "matriz";
      esperando();
      alAccion({ tipo: "empezar_recta" });
    });
  }

  /* Tocar una caseta en el plano solo la marca y abre la confirmación: la
     noche se cierra con «Pasar la noche», nunca con un toque suelto. */
  for (const boton of contenedor.querySelectorAll("[data-caseta]")) {
    boton.addEventListener("click", () => {
      if (!enEscondite) return;
      if (privadaViva?.fogataRojaObligado && !privadaViva?.cambioInsigniaPendiente) {
        alert("Debes cambiar de insignia antes de elegir caseta.");
        return;
      }
      if ((privadaViva?.acusacionesPendientes ?? []).length) {
        alert("Debes votar la acusación abierta antes de elegir caseta.");
        return;
      }
      casetaNoche = boton.dataset.caseta;
      for (const x of nocheSitios) x.classList.toggle("on", x.dataset.nocheSitio === casetaNoche);
      if (nochePasar) nochePasar.disabled = false;
      abrirNoche(false);
    });
  }

  /* Las estancias se eligen primero y se confirman con el botón grande: entrar
     cuesta dracmas y no puede ser un toque accidental. */
  const estancias = [...contenedor.querySelectorAll("[data-sala]")];
  const comienzoEl = contenedor.querySelector("[data-comenzar]");
  const actualizarBotonComienzo = () => {
    if (!comienzoEl) return;
    const ids = (estanciasElegidas.quien === tu ? estanciasElegidas.salas : [])
      .filter((id) => accionSala(id) || accionLlave(id));
    const cupo = Math.max(1, Number(privada?.topeSalas ?? 2) - Number(privada?.entradas ?? 0));
    comienzoEl.textContent = ids.length === 0 ? `Pruebas seleccionadas 0 de ${cupo}` : (ids.length > 1 ? `Realizar pruebas · ${ids.length}` : "Realizar pruebas");
    comienzoEl.disabled = !ids.length;
  };

  const elegirEstancia = (id) => {
    /* R116: no se apuntan más salas de las que te quedan hoy —dos con la
       insignia de tu padre, una de farol, y menos si ya gastaste alguna—. */
    const cupo = Math.max(1, Number(privada?.topeSalas ?? 2) - Number(privada?.entradas ?? 0));
    if (estanciasElegidas.quien !== tu) estanciasElegidas = { quien: tu, salas: [] };
    const idx = estanciasElegidas.salas.indexOf(id);
    if (idx >= 0) {
      estanciasElegidas.salas.splice(idx, 1);
    } else if (estanciasElegidas.salas.length < cupo) {
      estanciasElegidas.salas.push(id);
    } else {
      estanciasElegidas.salas = [...estanciasElegidas.salas.slice(estanciasElegidas.salas.length - cupo + 1), id];
    }
    for (const b of estancias) b.classList.toggle("on", estanciasElegidas.salas.includes(b.dataset.sala));
    actualizarBotonComienzo();
  };

  for (const boton of estancias) {
    boton.addEventListener("click", () => elegirEstancia(boton.dataset.sala));
  }

  /* La noche: se elige caseta sobre el campamento y se confirma con el botón. */
  /* Si el modal de la noche ya está fijado en el body (animación en curso),
     se descarta el duplicado que acaba de pintarse en el contenedor. */
  const modalHoisted = document.querySelector("body > [data-noche-modal]");
  const modalEnContenedor = contenedor.querySelector("[data-noche-modal]");
  if (modalHoisted && modalEnContenedor && modalHoisted !== modalEnContenedor) modalEnContenedor.remove();
  const nocheModal = contenedor.querySelector("[data-noche-modal]") ?? document.querySelector("[data-noche-modal]");
  const nocheSitios = [...document.querySelectorAll("[data-noche-sitio]")];
  const nochePasar = document.querySelector("[data-noche-pasar]");
  const nochePunto = document.querySelector("[data-noche-punto]");
  const nocheMapa = document.querySelector(".ol-noche-mapa");
  const nochePie = document.querySelector("[data-noche-pie]");
  const nocheCerrar = document.querySelector("[data-noche-cerrar]");
  const nocheResumen = document.querySelector("[data-noche-resumen]");
  const nocheFigura = document.querySelector(".ol-noche-figura");
  let timersNoche = [];

  /* Modal de ficha: al pulsar sobre un jugador que ya ha hecho cosas en el
     Olimpo, se muestran los objetos que se ha llevado, como en la bolsa. */
  const fichaModal = document.querySelector("[data-ficha-modal]");
  const fichaGrid = document.querySelector("[data-ficha-grid]");
  const fichaTitulo = document.querySelector("[data-ficha-titulo]");
  const fichaCerrar = document.querySelector("[data-ficha-cerrar]");
  const abrirFicha = (id) => {
    if (!fichaModal) return;
    fichaAbiertaId = id;
    const jugador = (p.jugadores ?? []).find((j) => j.id === id) ?? {};
    const visitas = visitasHoyPorJugador.get(id) ?? [];
    const items = visitas.flatMap((v) => itemsDeBolsa(v.botin ?? {}));
    if (fichaTitulo) fichaTitulo.textContent = jugador.nombre ?? id;
    if (fichaGrid) fichaGrid.innerHTML = items.length
      ? items.map((i) => slotNoche(i)).join("")
      : "<p class=\"ol-nota\">No se ha llevado nada.</p>";
    fichaModal.hidden = false;
  };
  for (const el of contenedor.querySelectorAll(".ol-mapa-ficha.tiene-botin")) {
    const id = el.getAttribute("data-jugador");
    el.addEventListener("click", () => abrirFicha(id));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrirFicha(id); }
    });
  }
  if (fichaCerrar && !fichaCerrar._olWired) {
    fichaCerrar._olWired = true;
    fichaCerrar.addEventListener("click", () => { fichaAbiertaId = null; if (fichaModal) fichaModal.hidden = true; });
  }
  /* Reabrir el modal de ficha tras un repintado si estaba abierto. */
  if (fichaAbiertaId) abrirFicha(fichaAbiertaId);
  let ladronesDots = [];
  const pararNoche = () => {
    for (const t of timersNoche) clearTimeout(t);
    timersNoche = [];
    for (const d of ladronesDots) d.remove();
    ladronesDots = [];
    /* No resetear amanecerAnimado: si ya se animó, no reanimar. */
  };
  const nombreDeCaseta = (id) => plano?.casetas?.find((c) => c.id === id)?.nombre ?? "una caseta";

  const abrirNoche = (verMonstruo, animar = true) => {
    if (!nocheModal) return;
    /* Se fija el modal en el body para que los repintados no destruyan la
       animación en curso. */
    if (nocheModal.parentNode !== document.body) document.body.appendChild(nocheModal);
    nocheAbierta = true;
    /* El fondo llega hasta arriba, y el contenido arranca por debajo de la
       cabecera; abajo se para antes del menú. */
    const zona = contenedor.querySelector(".ol") ?? contenedor;
    const menu = document.querySelector(".ol-menu");
    const r = zona.getBoundingClientRect();
    nocheModal.style.setProperty("--noche-arriba", `${Math.max(0, Math.round(r.top + window.scrollY))}px`);
    nocheModal.style.setProperty("--noche-abajo", menu ? `${Math.max(0, Math.round(window.innerHeight - menu.getBoundingClientRect().top))}px` : "0px");
    nocheModal.hidden = false;
    nocheFigura?.classList.toggle("viendo", verMonstruo);
    const nocheTitulo = document.querySelector(".ol-noche-titulo");
    if (nocheTitulo) nocheTitulo.textContent = verMonstruo
      ? `¿Qué pasó anoche? Día ${Math.max(1, (p.dia ?? 1) - 1)}`
      : "Elige dónde pasar la noche";
    if (nochePasar) nochePasar.hidden = verMonstruo;
    if (nocheCerrar) nocheCerrar.hidden = !verMonstruo;
    if (nocheCerrar) nocheCerrar.disabled = !!(animar && amanecerAnimado === false && verMonstruo);
    pararNoche();
    /* Al elegir caseta (no resumen), no mostrar insignias del turno anterior ni
       la etiqueta «Tú» hasta que haya una caseta seleccionada. */
    if (!verMonstruo) {
      for (const b of nocheSitios) {
        const conos = b.querySelector(".ol-noche-conos");
        if (conos) conos.innerHTML = "";
        b.querySelector(".ol-noche-tu")?.remove();
      }
      if (casetaNoche) {
        const b = nocheSitios.find((x) => x.dataset.nocheSitio === casetaNoche);
        if (b && !b.querySelector(".ol-noche-tu")) {
          const span = document.createElement("span");
          span.className = "ol-noche-tu";
          span.textContent = "Tú";
          b.insertBefore(span, b.firstChild);
        }
      }
    }

    if (nocheResumen) nocheResumen.hidden = !(verMonstruo && resumenNoche);
    if (!verMonstruo) {
      if (nochePunto) nochePunto.hidden = true;
      if (nochePie) nochePie.hidden = true;
      return;
    }

    /* La visita: el punto sale por la puerta de abajo y se para en cada caseta
       visitada, en el orden en que el motor las sorteó. Solo se anima la
       primera vez; al reabrir tras un repintado se muestra el resultado final. */
    if (animar && amanecerAnimado === false) {
      amanecerAnimado = true;
      if (nochePunto) {
        if (visitaNoche.length && noche?.monstruo) {
          nochePunto.hidden = false;
          nochePunto.style.left = "50%";
          nochePunto.style.top = "96%";
        } else {
          nochePunto.hidden = true;
        }
      }
      /* Ladrones (farsantes o con Manos): una insignia por cada uno que roba.
         Solo los que de verdad roban: una noche tranquila no pinta a nadie. */
      const nLadrones = Math.max(0, Number(noche?.ladrones) || 0);
      const linajes = noche?.ladronLinajes ?? [];
      const detalleLadrones = Array.isArray(noche?.ladronesDetalle) ? noche.ladronesDetalle : [];
      const t = (ms) => ms * 15 / 7.2; /* escala de 7.2s a 15s */
      let finAnim = 800 + visitaNoche.length * 2000 + 2000;
      for (let k = 0; k < nLadrones; k++) {
        const detalle = detalleLadrones[k] ?? null;
        const linaje = detalle?.linaje ?? linajes[k] ?? null;
        /* Casetas reales donde roba: las de las personas que ha marcado. */
        const casetas = (detalle?.casetas?.length ? detalle.casetas : (k === 0 ? visitaNoche : []))
          .filter((id) => CASETAS_MAPA[id]);
        const casa = (linaje && CASAS_MAPA[linaje]) ? CASAS_MAPA[linaje] : [50.6, 72.8];
        const dot = document.createElement("span");
        dot.className = "ol-noche-punto ol-noche-ladron";
        dot.style.left = `${casa[0]}%`;
        dot.style.top = `${casa[1]}%`;
        dot.style.width = "28px";
        dot.style.height = "28px";
        dot.style.margin = "-14px 0 0 -14px";
        dot.style.zIndex = "999";
        dot.style.opacity = "1";
        dot.style.borderRadius = "50%";
        dot.style.background = "rgba(0,0,0,.3)";
        dot.style.boxShadow = "0 0 0 4px rgba(255,60,60,.4), 0 0 16px 6px rgba(255,60,60,.6)";
        /* Insignia dentro. */
        const img = document.createElement("img");
        img.src = linaje ? insigniaDe(linaje) : "";
        img.alt = linaje ?? "";
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.borderRadius = "50%";
        img.style.objectFit = "cover";
        img.onerror = () => { img.style.display = "none"; dot.style.background = "rgba(140,110,220,.95)"; dot.textContent = ""; };
        dot.appendChild(img);
        const contenedorDot = nocheMapa ?? contenedor;
        contenedorDot.appendChild(dot);
        ladronesDots.push(dot);
        const hx = HOGUERA[0], hy = HOGUERA[1];
        const r30 = 60 / 8.87; /* 60px en % de 887px */
        /* Desfase por ladrón para que no se solapen. */
        const base = k * 4000;
        /* Movimiento en L desde la casa: primero sube verticalmente hasta la
           altura del punto de aproximación, luego se desplaza horizontal-
           mente. La casa del medio solo sube. */
        const esCasaDelMedio = Math.abs(casa[0] - hx) < 2;
        timersNoche.push(setTimeout(() => {
          dot.style.left = `${casa[0]}%`;
          dot.style.top = `${hy + r30 * 3 + 70 / 8.87}%`;
        }, t(400) + base));
        if (!esCasaDelMedio) {
          timersNoche.push(setTimeout(() => {
            dot.style.left = `${hx}%`;
            dot.style.top = `${hy + r30 * 3 + 70 / 8.87}%`;
          }, t(800) + base));
        }
        /* Círculo de 30px detrás de la hoguera (4 puntos). Empieza vertical
           con el punto de aproximación (abajo). */
        timersNoche.push(setTimeout(() => { dot.style.left = `${hx}%`; dot.style.top = `${hy + r30}%`; }, t(1800) + base));
        timersNoche.push(setTimeout(() => { dot.style.left = `${hx + r30}%`; dot.style.top = `${hy}%`; }, t(2400) + base));
        timersNoche.push(setTimeout(() => { dot.style.left = `${hx}%`; dot.style.top = `${hy - r30}%`; }, t(3000) + base));
        timersNoche.push(setTimeout(() => { dot.style.left = `${hx - r30}%`; dot.style.top = `${hy}%`; }, t(3600) + base));
        /* Va a cada caseta robada, en orden. Si es la caseta del jugador,
           marca los slots robados en ese momento. */
        casetas.forEach((id, idx) => {
          const [ax, ay] = CASETAS_MAPA[id];
          const ms = 3600 + (idx + 1) * 1600;
          timersNoche.push(setTimeout(() => {
            dot.style.left = `${ax}%`;
            dot.style.top = `${ay}%`;
            document.querySelector(`[data-noche-sitio="${id}"]`)?.classList.add("visitada");
            const casetaCoords = miCaseta ? CASETAS_MAPA[miCaseta] : null;
            if (casetaCoords && ax === casetaCoords[0] && ay === casetaCoords[1]) {
              for (const s of document.querySelectorAll(".ol-noche-resumen .ol-inv-slot[data-robado='1']")) s.classList.add("robado");
            }
          }, t(ms) + base));
        });
        const fin = t(3600 + Math.max(1, casetas.length) * 1600 + 600) + base;
        timersNoche.push(setTimeout(() => { dot.style.opacity = "0"; }, fin));
        finAnim = Math.max(finAnim, fin + 400);
      }
      for (const b of nocheSitios) b.classList.remove("visitada");
      if (nochePie) nochePie.hidden = true;
      if (visitaNoche.length && noche?.monstruo) {
        timersNoche.push(setTimeout(() => {
          if (nochePunto) {
            nochePunto.style.left = "50%";
            nochePunto.style.top = "50%";
          }
        }, 400));
      }
      if (!nLadrones) {
        visitaNoche.forEach((id, i) => {
          const [x, y] = CASETAS_MAPA[id] ?? [50, 50];
          timersNoche.push(
            setTimeout(() => {
              if (nochePunto) {
                nochePunto.style.left = `${x}%`;
                nochePunto.style.top = `${y}%`;
              }
            }, 800 + i * 2000)
          );
          timersNoche.push(
            setTimeout(() => {
              document.querySelector(`[data-noche-sitio="${id}"]`)?.classList.add("visitada");
              if (nochePie) nochePie.hidden = true;
            }, 800 + i * 2000 + 1600)
          );
        });
      }
      /* El botón de guardar en el arcón se habilita cuando acaba la animación. */
      const duracionAnim = nLadrones > 0 ? finAnim : (800 + (visitaNoche?.length ?? 0) * 2000 + 2000);
      timersNoche.push(setTimeout(() => { if (nocheCerrar) nocheCerrar.disabled = false; }, duracionAnim));
    } else {
      /* Resultado final sin animación: todas las casetas visitadas. */
      if (nocheCerrar) nocheCerrar.disabled = false;
      if (nochePunto) nochePunto.hidden = true;
      for (const b of nocheSitios) b.classList.add("visitada");
      if (nochePie) nochePie.hidden = true;
    }

  };
  /* De noche se elige caseta; la animación del monstruo es solo al amanecer,
     cuando la noche ya se ha resuelto. Antes, la visita de la noche anterior
     tapaba el selector y no dejaba dormir. */
  contenedor.querySelector("[data-noche-abrir]")?.addEventListener("click", () => abrirNoche(!enEscondite && visitaNoche.length > 0));
  if (nocheCerrar && !nocheCerrar._olWired) {
    nocheCerrar._olWired = true;
    nocheCerrar.addEventListener("click", () => {
    nocheAbierta = false;
    amanecerAbierto = false;
    pararNoche();
    /* Asegura que los slots robados queden marcados aunque ningún ladrón
       animado haya entrado en la caseta del jugador. */
    for (const s of document.querySelectorAll(".ol-noche-resumen .ol-inv-slot[data-robado='1']")) s.classList.add("robado");
    if (nocheModal) nocheModal.hidden = true;
    /* Se retira el modal fijado para no dejarlo flotando. */
    document.querySelectorAll("body > [data-noche-modal]").forEach((n) => n.remove());
    /* Visto lo de la noche, el día empieza en el Olimpo y se repinta para
       que salga el aviso de turno. */
    if ((p.fase ?? "dia") === "dia") verVista("olimpo");
    repintar();
  });
  }
  for (const b of nocheSitios) {
    b.classList.toggle("on", b.dataset.nocheSitio === casetaNoche);
    if (enEscondite) {
      b.querySelector(".ol-noche-tu")?.remove();
      if (b.dataset.nocheSitio === casetaNoche && !b.querySelector(".ol-noche-tu")) {
        const span = document.createElement("span");
        span.className = "ol-noche-tu";
        span.textContent = "Tú";
        b.insertBefore(span, b.firstChild);
      }
    }
    if (!b._olWired) {
      b._olWired = true;
      b.addEventListener("click", () => {
        if (privadaViva?.fogataRojaObligado && !privadaViva?.cambioInsigniaPendiente) {
          alert("Debes cambiar de insignia antes de elegir caseta.");
          return;
        }
        if ((privadaViva?.acusacionesPendientes ?? []).length) {
          alert("Debes votar la acusación abierta antes de elegir caseta.");
          return;
        }
        casetaNoche = casetaNoche === b.dataset.nocheSitio ? null : b.dataset.nocheSitio;
        for (const x of nocheSitios) {
          x.classList.toggle("on", x.dataset.nocheSitio === casetaNoche);
          x.querySelector(".ol-noche-tu")?.remove();
          if (enEscondite && x.dataset.nocheSitio === casetaNoche) {
            const span = document.createElement("span");
            span.className = "ol-noche-tu";
            span.textContent = "Tú";
            x.insertBefore(span, x.firstChild);
          }
        }
        if (nochePasar) nochePasar.disabled = !casetaNoche || !!(privadaViva?.fogataRojaObligado && !privadaViva?.cambioInsigniaPendiente);
      });
    }
  }
  /* Si ya había una caseta marcada antes del repintado, el botón sigue vivo. */
  if (nochePasar) nochePasar.disabled = !casetaNoche || !!(privadaViva?.fogataRojaObligado && !privadaViva?.cambioInsigniaPendiente);
  if (nochePasar && !nochePasar._olWired) {
    nochePasar._olWired = true;
    nochePasar.addEventListener("click", () => {
    if (privadaViva?.fogataRojaObligado && !privadaViva?.cambioInsigniaPendiente) {
      alert("Debes cambiar de insignia antes de pasar la noche.");
      return;
    }
    if ((privadaViva?.acusacionesPendientes ?? []).length) {
      alert("Debes votar la acusación abierta antes de pasar la noche.");
      return;
    }
    /* La caseta elegida cierra el turno (R33). La jugada se manda aunque la
       lista local venga de antes y no traiga `esconderse`: el servidor es el
       que decide, y así el botón no se queda cerrando el mapa sin hacer nada. */
    const accion = casetaNoche
      ? accionCaseta(casetaNoche) ?? (sandbox || !enEscondite ? null : { tipo: "esconderse", caseta: casetaNoche })
      : null;
    if (!accion) return;
    nocheAbierta = false;
    if (nocheModal) nocheModal.hidden = true;
    esperando();
    alAccion?.(accion);
  });
  }

  /* Si hay una recompensa en pantalla, la noche no se abre encima: se cierra
     cualquier modal de noche fijado y se limpia el estado, para que la
     recompensa sea la única modal visible. */
  if (resultado) {
    nocheAbierta = false;
    amanecerAbierto = false;
    document.querySelectorAll("body > [data-noche-modal]").forEach((n) => n.remove());
  }

  /* Una mesa con bots repinta a menudo: si el mapa estaba abierto para elegir
     caseta o el amanecer sigue abierto, se vuelve a abrir en vez de
     desaparecer. */
  if (nocheAbierta && !resultado) {
    /* Si el modal ya está fijado en el body (animación en curso), no se
       reabre: así no se corta ni se reinicia. */
    const yaFijado = !!document.querySelector("body > [data-noche-modal]");
    if (enEscondite && !yaFijado) abrirNoche(false);
    else if (amanecerAbierto && !yaFijado && amanecerAnimado) abrirNoche(true, false);
  }



  comienzoEl?.addEventListener("click", () => {
    const ids = (estanciasElegidas.quien === tu ? estanciasElegidas.salas : [])
      .filter((id) => accionSala(id) || accionLlave(id));
    if (!ids.length) return;
    const [primera, ...resto] = ids;
    /* Las salas restantes quedan apuntadas: se entra en ellas una detrás de
       otra al cerrar cada una. */
    const restoValido = resto.filter((id) => accionSala(id) || accionLlave(id));
    pruebaPendiente = restoValido.length ? restoValido : null;
    pruebaAbierta = false;
    estanciasElegidas = { quien: tu, salas: [] };
    for (const b of estancias) b.classList.remove("on");
    actualizarBotonComienzo();
    esperando();
    const entrar = accionSala(primera);
    if (entrar) {
      alAccion?.(entrar);
      return;
    }
    /* Estaba cerrada: se compra la llave y, en cuanto llega, la sala se abre
       sola (ver `compraPendiente` al pintar). */
    compraPendiente = primera;
    alAccion?.(accionLlave(primera));
  });

  if (estanciasElegidas.quien === tu) {
    const validas = estanciasElegidas.salas.filter((id) => { const s = salas.find((x) => x.id === id); return s && (accionSala(s.id) || accionLlave(s.id)); });
    estanciasElegidas.salas = validas;
    for (const b of estancias) b.classList.toggle("on", validas.includes(b.dataset.sala));
    actualizarBotonComienzo();
  }

  /* La sala del dios solo enseña quién está y deja elegir dónde dormir: ni
     pista que compartir ni confirmación que esperar. */

  for (const boton of contenedor.querySelectorAll("[data-abrir]")) {
    boton.addEventListener("click", () => {
      const accion = accionAbrir(Number(boton.dataset.abrir));
      if (!accion) return;
      esperando();
      alAccion?.(accion);
    });
  }

  /* R124: en la recta final, el menú de abajo cambia entre Augurios y Altares. */
  for (const b of contenedor.querySelectorAll("[data-recta-tab]")) {
    b.addEventListener("click", () => {
      cabanaPanelActivo = b.dataset.rectaTab;
      for (const tab of contenedor.querySelectorAll("[data-cabana-tab]"))
        tab.classList.toggle("on", tab.dataset.cabanaTab === cabanaPanelActivo);
      for (const btn of contenedor.querySelectorAll("[data-recta-tab]"))
        btn.classList.toggle("abierta", btn.dataset.rectaTab === cabanaPanelActivo);
      for (const panel of contenedor.querySelectorAll("[data-cabana-panel]"))
        panel.hidden = panel.dataset.cabanaPanel !== cabanaPanelActivo;
    });
  }

  /* Tabs internos de la vista Cabaña */
  for (const b of contenedor.querySelectorAll("[data-cabana-tab]")) {
    b.addEventListener("click", () => {
      cabanaPanelActivo = b.dataset.cabanaTab;
      for (const tab of contenedor.querySelectorAll("[data-cabana-tab]"))
        tab.classList.toggle("on", tab.dataset.cabanaTab === cabanaPanelActivo);
      for (const panel of contenedor.querySelectorAll("[data-cabana-panel]"))
        panel.hidden = panel.dataset.cabanaPanel !== cabanaPanelActivo;
    });
  }

  /* Filtros de pistas */
  for (const b of contenedor.querySelectorAll("[data-pista-filtro]")) {
    b.addEventListener("click", () => {
      pistaFiltro = b.dataset.pistaFiltro;
      for (const f of contenedor.querySelectorAll("[data-pista-filtro]"))
        f.classList.toggle("on", f.dataset.pistaFiltro === pistaFiltro);
      for (const p of contenedor.querySelectorAll("[data-pista-origen]"))
        p.hidden = pistaFiltro !== "todos" && p.dataset.pistaOrigen !== pistaFiltro;
    });
  }

  /* Celdas de la matriz: ciclan por los valores disponibles */
  for (const b of contenedor.querySelectorAll("[data-mat-key]")) {
    b.addEventListener("click", () => {
      const key = b.dataset.matKey;
      const valores = b.dataset.matValores.split("|");
      const actual = matrizDeduccion[key] ?? null;
      const idx = actual ? valores.indexOf(actual) : -1;
      matrizDeduccion[key] = idx < valores.length - 1 ? valores[idx + 1] : null;
      b.textContent = matrizDeduccion[key] ?? "";
      b.classList.toggle("on", !!matrizDeduccion[key]);
      guardarMatriz();
    });
  }

  /* Sospechas: un toque guarda la insignia de ese semidiós al momento. Después
     el slot queda cerrado hasta mañana. */
  for (const b of contenedor.querySelectorAll("[data-sospecha]")) {
    b.addEventListener("click", () => {
      const jugadorId = b.dataset.sospecha;
      const cambiosHoy = Object.keys(sospechasHechas).filter((k) => sospechasHechas[k] === p.dia).length;
      if (hechaHoy(jugadorId) || cambiosHoy >= 4) return;
      const dios = b.getAttribute("data-sospecha-dios");
      sospechas[jugadorId] = dios;
      for (const x of contenedor.querySelectorAll(`[data-sospecha="${jugadorId}"]`))
        x.classList.toggle("on", x.getAttribute("data-sospecha-dios") === sospechas[jugadorId]);
      const slot = contenedor.querySelector(`[data-sospecha-slot="${jugadorId}"]`);
      if (slot) {
        const j = semidioses.find((s) => s.id === jugadorId);
        const sel = sospechas[jugadorId];
        const miente = sel && j?.insignia && sel !== j.insignia;
        const verdad = sel && j?.insignia && sel === j.insignia;
        slot.classList.toggle("miente", !!miente);
        slot.classList.toggle("verdad", !!verdad);
        const lbl = slot.querySelector(".ol-sospecha-veredicto");
        if (lbl) lbl.textContent = miente ? "Traición" : verdad ? "Verdad" : "";
      }
      esperando();
      alAccion({ tipo: "marcar_sospechas", sospechas: { [jugadorId]: dios } });
    });
  }

  /* Apertura de cofres */
  const btnAbrir = contenedor.querySelector("[data-arcon-abrir]");
  const seccionesArcon = contenedor.querySelector(".ol-inv-secciones");
  const modalArcon = contenedor.querySelector("[data-arcon-modal]");

  const intentarApertura = (n) => {
    if (!abribles.includes(n)) return;
    if ("vibrate" in navigator) navigator.vibrate([40, 30, 80]);
    cofreAugurioPendiente = n;
    cofreElegido = null;
    llaveElegida = null;
    esperando();
    alAccion?.(accionAbrir(n) ?? { tipo: "abrir_cofre", numero: n });
  };

  const noCoincide = (slot) => {
    if ("vibrate" in navigator) navigator.vibrate(120);
    slot.classList.add("ol-inv-slot-nope");
    setTimeout(() => slot.classList.remove("ol-inv-slot-nope"), 400);
  };

  const salirModoApertura = () => {
    modoApertura = false;
    cofreElegido = null;
    llaveElegida = null;
    seccionesArcon?.classList.remove("modo-apertura");
    if (btnAbrir) { btnAbrir.textContent = "Abrir un cofre"; btnAbrir.classList.remove("on"); }
  };

  for (const btn of contenedor.querySelectorAll("[data-fragua-modo]")) {
    btn.addEventListener("click", () => {
      const tipo = btn.dataset.fraguaModo;
      const scr = document.getElementById("pantalla")?.scrollTop;
      if (modoFragua === tipo) {
        modoFragua = null;
        if (tipo === "cofre") fraguaSelCofres = [];
        else fraguaSelLlaves = [];
      } else {
        modoFragua = tipo;
        if (tipo === "cofre") fraguaSelCofres = [];
        else fraguaSelLlaves = [];
      }
      repintar();
      const ps = document.getElementById("pantalla");
      if (ps && scr != null) ps.scrollTop = scr;
    });
  }

  for (const slot of contenedor.querySelectorAll("[data-fragua-slot-idx]")) {
    slot.addEventListener("click", () => {
      const tipo = slot.dataset.fraguaTipo;
      if (modoFragua !== tipo) return;
      const idx = Number(slot.dataset.fraguaSlotIdx);
      const arr = tipo === "cofre" ? fraguaSelCofres : fraguaSelLlaves;
      const items = tipo === "cofre" ? fraguaItemsCofres : fraguaItemsLlaves;
      const i = arr.indexOf(idx);
      if (i >= 0) {
        arr.splice(i, 1);
      } else {
        const cand = items[idx]?.numero;
        const curNums = arr.map((x) => items[x]?.numero).filter((n) => Number.isFinite(n));
        const newNums = [...curNums, cand].filter((n) => Number.isFinite(n));
        const allSameNew = newNums.length > 0 && newNums.every((n) => n === newNums[0]);
        const allDistinctNew = new Set(newNums).size === newNums.length;
        const ok = (allSameNew && newNums.length <= 2) || (allDistinctNew && newNums.length <= 3);
        if (!ok) return;
        arr.push(idx);
      }
      slot.classList.toggle("sel", arr.includes(idx));
      const selNums = arr.map((x) => items[x]?.numero).filter((n) => Number.isFinite(n));
      const allSame = selNums.length >= 2 && selNums.every((n) => n === selNums[0]);
      const min = allSame ? 2 : 3;
      const ready = selNums.length >= min && selNums.length > 0;
      const sec = slot.closest(".ol-inv-seccion");
      const btn = sec?.querySelector("[data-fragua-confirm]");
      if (btn) { btn.disabled = !ready; btn.innerHTML = `Forjar ${badgeDracma(COSTE_FORJA, 10)}${selNums.length ? ` (${selNums.length})` : ""}`; }
      const nota = sec?.querySelector(".ol-fragua-nota");
      if (nota) { const t = tipo === "cofre" ? "cofres" : "llaves"; nota.textContent = `Selecciona dos ${t} iguales o tres de diferente tipo. Cuesta ${COSTE_FORJA} dracmas.${selNums.length ? ` (${selNums.length} seleccionados)` : ""}`; }
    });
  }

  const modalFragua = contenedor.querySelector("[data-fragua-modal]");
  for (const btn of contenedor.querySelectorAll("[data-fragua-confirm]")) {
    btn.addEventListener("click", () => {
      const clase = btn.dataset.fraguaConfirm;
      const idxArr = clase === "cofre" ? fraguaSelCofres : fraguaSelLlaves;
      const items = clase === "cofre" ? fraguaItemsCofres : fraguaItemsLlaves;
      const arr = idxArr.map((i) => items[i]?.numero).filter((n) => Number.isFinite(n));
      if (!arr.length) return;
      if ("vibrate" in navigator) navigator.vibrate([40, 30, 80]);
      const campo = clase === "llave" ? "llaves" : "cofres";
      const otherCampo = campo === "cofres" ? "llaves" : "cofres";
      const lista = fraguaLista(campo);
      const otherLista = fraguaLista(otherCampo);
      const enInv = new Set(lista);
      const total = p.pistasTotales ?? 0;
      const faltan = [];
      for (let n = 1; n <= total; n++) if (!enInv.has(n)) faltan.push(n);
      let target =
        faltan.find((n) => !auguriosTengo.has(n) && !otherLista.includes(n)) ??
        faltan.find((n) => !auguriosTengo.has(n)) ??
        faltan[0] ??
        null;
      if (target === null) target = arr[0];
      const cuerpo = modalFragua.querySelector("[data-fragua-modal-cuerpo]");
      const tipoImg = clase === "llave" ? "llave" : "cofre";
      const slotHtml = `<div class="ol-inv-slot" style="width:84px;height:84px"><img class="ol-inv-slot-img" src="/app/juegos/olimpo/img/cofres-y-llaves/${tipoImg}-${String(target).padStart(2, "0")}.webp" alt="${tipoImg} ${target}" width="256" height="256" loading="lazy" onerror="this.style.display='none'" /><span class="ol-inv-slot-num ol-inv-slot-num-esq">${target}</span></div>`;
      if (cuerpo) cuerpo.innerHTML = `<div style="display:flex;justify-content:center">${slotHtml}</div><p class="ol-nota ol-centrado" style="margin:8px 0 0;font-size:12px">Cuesta ${COSTE_FORJA} dracmas.</p>`;
      modalFragua.hidden = false;
      modalFragua.dataset.clase = clase;
      modalFragua.dataset.numeros = JSON.stringify(arr);
      modalFragua.dataset.target = String(target);
    });
  }

  const btnGuardarFragua = contenedor.querySelector("[data-fragua-modal-guardar]");
  btnGuardarFragua?.addEventListener("click", () => {
    const clase = modalFragua.dataset.clase;
    const numeros = JSON.parse(modalFragua.dataset.numeros || "[]");
    if ("vibrate" in navigator) navigator.vibrate([40, 30, 80]);
    if (btnGuardarFragua) btnGuardarFragua.disabled = true;
    esperando();
    alAccion?.({ tipo: "fraguar", clase, numeros });
    if (clase === "cofre") fraguaSelCofres = [];
    else fraguaSelLlaves = [];
    // modoFragua se mantiene activo para seguir forjando
    cabanaPanelActivo = "inventario";
    modalFragua.hidden = true;
  });

  const btnCerrarFragua = contenedor.querySelector("[data-fragua-modal-cerrar]");
  btnCerrarFragua?.addEventListener("click", () => { modalFragua.hidden = true; });

  for (const btn of contenedor.querySelectorAll("[data-fraguar]")) {
    btn.addEventListener("click", () => {
      const clase = btn.dataset.fraguar;
      if ("vibrate" in navigator) navigator.vibrate([40, 30, 80]);
      esperando();
      alAccion?.({ tipo: "fraguar", clase });
      cabanaPanelActivo = "inventario";
    });
  }

  for (const slot of contenedor.querySelectorAll("[data-abrir-directo]")) {
    slot.addEventListener("click", () => {
      const n = Number(slot.dataset.abrirDirecto);
      if ("vibrate" in navigator) navigator.vibrate([40, 30, 80]);
      cofreAugurioPendiente = n;
      esperando();
      alAccion?.(accionAbrir(n) ?? { tipo: "abrir_cofre", numero: n });
    });
  }

  btnAbrir?.addEventListener("click", () => {
    modoApertura = !modoApertura;
    cofreElegido = null;
    llaveElegida = null;
    seccionesArcon?.classList.toggle("modo-apertura", modoApertura);
    btnAbrir.classList.toggle("on", modoApertura);
    btnAbrir.textContent = modoApertura ? "✕ Cancelar apertura" : "Abrir un cofre";
    for (const s of contenedor.querySelectorAll("[data-inv-cofre],[data-inv-llave]")) s.classList.remove("elegido");
  });

  for (const slot of contenedor.querySelectorAll("[data-inv-cofre]")) {
    slot.addEventListener("click", () => {
      if (!modoApertura) return;
      const n = Number(slot.dataset.invCofre);
      if (abiertos.includes(n)) return;
      if (llaveElegida) {
        if (n === llaveElegida.numero) intentarApertura(n); else noCoincide(slot);
      } else {
        cofreElegido = cofreElegido?.numero === n ? null : { numero: n };
        for (const s of contenedor.querySelectorAll("[data-inv-cofre]"))
          s.classList.toggle("elegido", Number(s.dataset.invCofre) === cofreElegido?.numero);
      }
    });
  }

  for (const slot of contenedor.querySelectorAll("[data-inv-llave]")) {
    slot.addEventListener("click", () => {
      if (!modoApertura) return;
      const n = Number(slot.dataset.invLlave);
      if (abiertos.includes(n)) return;
      if (cofreElegido) {
        if (n === cofreElegido.numero) intentarApertura(n); else noCoincide(slot);
      } else {
        llaveElegida = llaveElegida?.numero === n ? null : { numero: n };
        for (const s of contenedor.querySelectorAll("[data-inv-llave]"))
          s.classList.toggle("elegido", Number(s.dataset.invLlave) === llaveElegida?.numero);
      }
    });
  }

  modalArcon?.querySelector("[data-arcon-modal-cerrar]")?.addEventListener("click", () => {
    modalArcon.hidden = true;
    /* Tras visita del padre: entrar en la sala pendiente, si la hay. */
    if (pruebaPendiente && (Array.isArray(pruebaPendiente) ? pruebaPendiente.length : true)) {
      const cola = Array.isArray(pruebaPendiente) ? pruebaPendiente : [pruebaPendiente];
      const id = cola.shift();
      pruebaPendiente = cola.length ? cola : null;
      const entrar = accionSala(id);
      if (entrar) {
        setTimeout(() => alAccion?.(entrar), 0);
      } else {
        const llave = accionLlave(id);
        if (llave) {
          compraPendiente = id;
          setTimeout(() => alAccion?.(llave), 0);
        }
      }
    }
  });

  /* Objetos: un toque en la bolsa o en el arcón los usa al momento. */
  const usarObjeto = (objeto, extra = {}) => {
    const miSalaId = sandbox?.sala ?? (p.jugadores ?? []).find((j) => j.id === tu)?.sala ?? estancia?.sala ?? null;
    if (objeto === "hilo" && !miSalaId) { alert("Debes estar en una sala para usar el Hilo."); return; }
    if (objeto === "antorcha" && !miSalaId) { alert("Debes estar en una sala para usar la Antorcha de Hestia."); return; }
    const veloActivo = !!(privadaViva?.veloArmado ?? privada?.veloArmado) || !!(privadaViva?.casetaFalsa ?? privada?.casetaFalsa);
    if (objeto === "enmascarar" && veloActivo) { alert("Ya tienes el Velo de Nix listo para esta noche."); return; }
    if (objeto === "balanza" && (privadaViva?.acusacionDirectaGratis ?? privada?.acusacionDirectaGratis)) { alert("Ya tienes la Balanza de Temis preparada."); return; }
    if ((objeto === "escudo" || objeto === "daga") && privada?.escondite) { alert("Usa este objeto antes de elegir tu caseta."); return; }
    if (objeto === "escudo" && privada?.dagaNoche) { alert("Ya usaste la Daga de Célix esta noche."); return; }
    if (objeto === "daga" && privada?.escudoNoche) { alert("Ya usaste el Escudo de la Égida esta noche."); return; }
    if (objeto === "mascara" && (privada?.espejoArmado || privada?.mascaraArmada)) { alert("Ya tienes preparado el Espejo de Hécate."); return; }
    if (objeto === "espejo" && (privada?.mascaraArmada || privada?.espejoArmado)) { alert("Ya tienes preparada la Máscara de Proteo."); return; }

    const accion = { tipo: "usar_objeto", objeto, ...extra };
    if (objeto === "hilo" || objeto === "antorcha") accion.sala = miSalaId;
    if ("vibrate" in navigator) navigator.vibrate([40, 30, 80]);
    console.log("[OLIMPO-CLIENTE] usarObjeto", objeto, JSON.stringify(accion));
    esperando();
    alAccion?.(accion);
  };

  /* Cristal Revelador: primero se elige a quién mirar. */
  const abrirCristal = () => {
    const otros = (semidioses ?? []).filter((j) => j.id !== tu && enLaSala.some((x) => x.id === j.id));
    if (!otros.length) { alert("No hay otro semidiós al que mirar."); return; }
    const ov = document.createElement("div");
    ov.className = "ol-fragua-modal";
    ov.innerHTML = `<div class="ol-fragua-modal-caja" style="position:relative">
      <button type="button" data-cristal-cerrar class="ol-bolsa-cerrar" aria-label="Cerrar">✕</button>
      <h3 class="ol-h3 ol-centrado ol-h3-pistas">Cristal Revelador</h3>
      <p class="ol-nota ol-centrado" style="margin:0 0 4px;">Mira el linaje real de un semidiós.</p>
      <div data-cristal-lista style="display:flex;flex-direction:column;gap:6px;align-items:stretch"></div>
    </div>`;
    const lista = ov.querySelector("[data-cristal-lista]");
    for (const j of otros) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ol-parar ol-llevar";
      btn.textContent = j.nombre ?? j.id;
      btn.addEventListener("click", () => { ov.remove(); usarObjeto("cristal", { jugador: j.id }); });
      lista.appendChild(btn);
    }
    ov.querySelector("[data-cristal-cerrar]").addEventListener("click", () => ov.remove());
    contenedor.appendChild(ov);
  };

  for (const slot of contenedor.querySelectorAll("[data-inv-objeto]")) {
    slot.addEventListener("click", () => {
      const objeto = slot.dataset.invObjeto;
      if (objeto === "cristal") { abrirCristal(); return; }
      usarObjeto(objeto);
    });
  }
  /* Objetos usables del Panteón: un botón por objeto. */
  for (const b of contenedor.querySelectorAll("[data-usar-obj]")) {
    b.addEventListener("click", () => {
      const objeto = b.dataset.usarObj;
      if (!objeto) return;
      if (objeto === "cristal") { abrirCristal(); return; }
      usarObjeto(objeto);
    });
  }

  /* El botón «Usar objeto» del panteón abre la bolsa. */
  for (const b of contenedor.querySelectorAll("[data-usar-objeto]")) {
    b.addEventListener("click", () => {
      if (b.hidden) return;
      for (const h of contenedor.querySelectorAll("[data-hoja]")) h.hidden = h.dataset.hoja !== "bolsa";
      hojaElegida = "bolsa";
    });
  }

  /* Aviso del Cristal: el linaje real que acaba de ver. */
  if (privada?.cristalVisto?.jugadorId && !contenedor.querySelector("[data-cristal-ok]")) {
    const cv = privada.cristalVisto;
    const quien = (semidioses ?? []).find((j) => j.id === cv.jugadorId)?.nombre ?? cv.jugadorId;
    const ov = document.createElement("div");
    ov.className = "ol-fragua-modal";
    ov.innerHTML = `<div class="ol-fragua-modal-caja" style="position:relative">
      <button type="button" data-cristal-ok class="ol-bolsa-cerrar" aria-label="Cerrar">✕</button>
      <h3 class="ol-h3 ol-centrado ol-h3-pistas">Cristal Revelador</h3>
      ${cv.linaje ? `<div style="display:flex;justify-content:center;margin:4px 0"><span style="display:block;width:48px;height:48px;border-radius:50%;overflow:hidden;background:#0e0b09"><img src="${insigniaDe(cv.linaje)}" alt="${esc(cv.linaje)}" style="width:100%;height:100%;object-fit:contain" /></span></div>` : ""}
      <p class="ol-centrado" style="margin:0;font:400 13px/1.4 -apple-system,system-ui,sans-serif;color:rgba(242,234,221,.9);">${esc(quien)} es hijo de <b style="color:#e6c169">${esc(cv.linaje ?? "—")}</b>.</p>
    </div>`;
    ov.querySelector("[data-cristal-ok]").addEventListener("click", () => {
      ov.remove();
      alAccion?.({ tipo: "ver_cristal" });
    });
    contenedor.appendChild(ov);
  }

  /* Tachar pistas */
  for (const b of contenedor.querySelectorAll("[data-tachar-pista]")) {
    b.addEventListener("click", () => {
      const n = Number(b.dataset.tacharPista);
             if (pistasTachadas.has(n)) pistasTachadas.delete(n); else pistasTachadas.add(n);
      b.closest(".ol-pista-fila").classList.toggle("tachada", pistasTachadas.has(n));
      guardarMatriz();
    });
  }

  /* La crónica: un tab por jornada. El día ya pintado no se repinta; se
     esconden y enseñan los paneles que ya están en la página. */
  for (const b of contenedor.querySelectorAll("[data-cronica-dia]")) {
    b.addEventListener("click", () => {
      cronicaElegida = Number(b.dataset.cronicaDia);
      for (const o of contenedor.querySelectorAll("[data-cronica-dia]")) {
        const on = o === b;
        o.classList.toggle("on", on);
        o.setAttribute("aria-selected", on ? "true" : "false");
      }
      for (const panel of contenedor.querySelectorAll("[data-cronica-panel]")) {
        panel.hidden = Number(panel.dataset.cronicaPanel) !== cronicaElegida;
      }
    });
  }

  const botonesHoja = [...contenedor.querySelectorAll("[data-hoja-btn]")];
  const vistas = [...contenedor.querySelectorAll("[data-vista]")];
  const botonesVista = [...contenedor.querySelectorAll("[data-vista-btn]")];
  const cerrarHojas = (salvo) => {
    for (const hoja of contenedor.querySelectorAll("[data-hoja]")) hoja.hidden = hoja.dataset.hoja !== salvo;
    for (const b of botonesHoja) b.classList.toggle("abierta", b.dataset.hojaBtn === salvo);
    hojaElegida = salvo;
  };
  /* Dos vistas de pleno derecho: la insignia (centro) y el Olimpo (estancias).
     Las hojas de la barra se cierran al cambiar de vista. */
  const verVista = (nombre) => {
    if (!vistas.some((v) => v.dataset.vista === nombre)) return;
    for (const v of vistas) v.hidden = v.dataset.vista !== nombre;
    for (const b of botonesVista) b.classList.toggle("abierta", b.dataset.vistaBtn === nombre);
    cerrarHojas(null);
  };
  for (const b of botonesVista) b.addEventListener("click", () => {
    pruebasAbierto = b.dataset.vistaBtn === "pruebas";
    vistaElegida = b.dataset.vistaBtn;
    verVista(b.dataset.vistaBtn);
  });
  /* Dentro de una sala solo hay una vista posible: la estancia. */
  /* Dentro de una sala solo hay una vista posible: la estancia. Al cerrarla
     manda la pantalla del botín, y sin botín pendiente, el Olimpo. */
  /* La pestaña que has tocado manda entre repintados: mientras se pueda seguir
     mirando, la jugada de otro no te saca de ella. Solo manda la estancia
     cuando estás dentro de una sala. */
  const hayVista = (nombre) => vistas.some((v) => v.dataset.vista === nombre);
  /* Al cerrar tu día y al abrirse la noche, la pantalla te deja en la sala de
     tu dios: allí está la guía y el botón para elegir caseta. Solo al cambiar
     de momento, para no sacarte de la vista que estás mirando. */
  const momento = [p.dia ?? 1, p.fase ?? "dia", privada?.entroHoy ? 1 : 0].join(":");
  if (momento !== momentoVista) {
    momentoVista = momento;
    const irALaSala =
      ((p.fase ?? "dia") === "escondite" && !privada?.escondite) ||
      ((p.fase ?? "dia") !== "escondite" && !!privada?.entroHoy);
    if (irALaSala && !enSala && !resultado) vistaElegida = null;
  }
  const vistaPorDefecto =
    /* De noche manda la sala de tu dios hasta que has elegido caseta: allí
       están los pasos y el botón de dormir. Gastadas las dos salas del día,
       también es el sitio aunque aún sea de día. */
    p.fase === "escondite"
      ? privada?.escondite
        ? "insignia"
        : "sala"
      : privada?.entroHoy
        ? "sala"
        : pruebasAbierto && hayVista("pruebas")
        ? "pruebas"
        : hayVista("olimpo")
          ? "olimpo"
          : "insignia";
  const hojaPrevia = hojaElegida;
  verVista(
    enRecta
      ? "cabana"
      : enSala || resultado
      ? "estancia"
      : vistaElegida && vistaElegida !== "estancia" && hayVista(vistaElegida)
        ? vistaElegida
        : vistaPorDefecto
  );
  /* La hoja que tenías abierta sigue abierta tras el repintado. */
  if (hojaPrevia && contenedor.querySelector(`[data-hoja="${hojaPrevia}"]`)) cerrarHojas(hojaPrevia);
  /* Entra en una sala apuntada; si sigue cerrada, compra su llave y deja que
     `compraPendiente` la abra en cuanto la compra llegue. */
  const entrarEnPendiente = (id, ms = 0) => {
    const entrar = accionSala(id);
    if (entrar) {
      setTimeout(() => alAccion?.(entrar), ms);
      return true;
    }
    const llave = accionLlave(id);
    if (llave) {
      compraPendiente = id;
      setTimeout(() => alAccion?.(llave), ms);
      return true;
    }
    return false;
  };

  /* La llave comprada: en cuanto está, se entra sin pedir otro toque. Si la
     compra aún no ha llegado, se espera al siguiente pintado. */
  if (compraPendiente) {
    const id = compraPendiente;
    const entrar = accionSala(id);
    if (entrar) {
      compraPendiente = null;
      setTimeout(() => alAccion?.(entrar), 0);
    } else if (!accionLlave(id)) {
      compraPendiente = null;
    }
  }

  /* Guardada la recompensa, se entra en la segunda sala elegida. La espera a
     que la recompensa esté cerrada (`resultado` nulo) y a que su acción sea
     legal: los avisos de los bots repintan mientras el modal está abierto y
     antes se la jugaban sin entrar. */
  if (segundaTrasRecompensa && !resultado && !enSala) {
    const cola = Array.isArray(segundaTrasRecompensa) ? segundaTrasRecompensa : [segundaTrasRecompensa];
    const id = cola[0];
    if (id && entrarEnPendiente(id, 0)) {
      cola.shift();
      segundaTrasRecompensa = cola.length ? cola : null;
    }
  }

  /* La visita del padre cierra la sala sin prueba ni recompensa: en cuanto el
     motor ha gastado la entrada, la segunda sala apuntada entra sola. */
  if (pruebaPendiente && !enSala && !resultado && (privada?.entradas ?? 0) > 0) {
    const cola = Array.isArray(pruebaPendiente) ? pruebaPendiente : [pruebaPendiente];
    const id = cola[0];
    if (id && entrarEnPendiente(id, 300)) {
      cola.shift();
      pruebaPendiente = cola.length ? cola : null;
    }
  }

  for (const b of botonesHoja) {
    b.addEventListener("click", () => {
      const hoja = contenedor.querySelector(`[data-hoja="${b.dataset.hojaBtn}"]`);
      cerrarHojas(hoja && hoja.hidden ? b.dataset.hojaBtn : null);
    });
  }
  /* El círculo fijo de arriba a la derecha abre la bolsa (el modal de siempre). */
  for (const b of contenedor.querySelectorAll("[data-bolsa-abrir]")) {
    b.addEventListener("click", () => {
      const hoja = contenedor.querySelector('[data-hoja="dioses"]');
      cerrarHojas(hoja && hoja.hidden ? "dioses" : null);
    });
  }

  const fraseEl = contenedor.querySelector("[data-frase]");
  const encenderEl = contenedor.querySelector("[data-encender]");
  const elegir = (dios) => {
    eleccionFarol = { quien: tu, dios };
    for (const b of contenedor.querySelectorAll("[data-farol]")) {
      const on = b.dataset.farol === dios;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
      const marca = b.querySelector(".ol-traitor");
      if (marca) marca.hidden = !(on && esTraidor(privada?.linaje, dios));
      b.classList.toggle("traidor", on && esTraidor(privada?.linaje, dios));
      const nombre = b.querySelector(".ol-nombre");
      if (nombre) nombre.style.color = on ? colorDe(dios) : "";
    }
    if (fraseEl) {
      fraseEl.innerHTML = fraseInsignia(privada?.linaje, dios);
      fraseEl.style.color = esTraidor(privada?.linaje, dios) ? BRONCE_TRAIDOR : "var(--oro)";
    }
    if (encenderEl) encenderEl.textContent = `Llevar la insignia de ${dios}`;
  };

  for (const boton of contenedor.querySelectorAll("[data-farol]")) {
    boton.addEventListener("click", () => elegir(boton.dataset.farol));
  }

  encenderEl?.addEventListener("click", () => {
    const elegida = elegidaActual();
    const accion = acciones.find((a) => a.tipo === "cambiar_farol" && a.dios === elegida) ?? acciones.find((a) => a.tipo === "farol" && a.dios === elegida) ?? null;
    if (!accion) return;
    esperando();
    alAccion?.(accion);
  });

  for (const boton of contenedor.querySelectorAll("[data-cambio]")) {
    boton.addEventListener("click", () => {
      const accion = acciones.find((a) => a.tipo === "cambiar_farol" && a.dios === boton.dataset.cambio);
      if (!accion) return;
      esperando();
      alAccion?.(accion);
    });
  }

  for (const boton of contenedor.querySelectorAll("[data-retar]")) {
    boton.addEventListener("click", () => {
      const accion = acciones.find((a) => a.tipo === "retar" && a.victima === boton.dataset.retar);
      if (!accion) return;
      esperando();
      alAccion?.(accion);
    });
  }

  const selClase = contenedor.querySelector("[data-preguntar-clase]");
  const selNumero = contenedor.querySelector("[data-preguntar-numero]");
  const btnPreguntar = contenedor.querySelector("[data-preguntar-btn]");
  btnPreguntar?.addEventListener("click", () => {
    const clase = selClase?.value === "llave" ? "llave" : "cofre";
    const numero = Number(selNumero?.value);
    const accionBase = acciones.find((a) => a.tipo === "preguntar_ubicacion");
    if (!accionBase) return;
    esperando();
    alAccion?.({ ...accionBase, clase, numero });
  });

  for (const boton of contenedor.querySelectorAll("[data-abrir-insignia]")) {
    boton.addEventListener("click", () => verVista("insignia"));
  }

  /* El nombre griego se manda en cuanto se elige, sin botón de confirmar. */
  contenedor.querySelector("[data-apodo]")?.addEventListener("change", (e) => {
    const nombre = e.target.value;
    const accion = acciones.find((a) => a.tipo === "apodo" && a.nombre === nombre);
    if (!accion) {
      /* Se lo ha llevado otro mientras mirabas: vuelve al nombre que llevas. */
      e.target.value = apodo ?? "";
      return;
    }
    esperando();
    alAccion?.(accion);
  });

  contenedor.querySelector("[data-ahorrar]")?.addEventListener("click", () => {
    if (!accionAhorro) return;
    esperando();
    alAccion?.(accionAhorro);
  });

  if (reto) montarPulso(contenedor, reto, alAccion);
  if (eco) montarEco(contenedor, eco, alAccion);
  if (peso) montarPeso(contenedor, peso, alAccion);
  if (saqueo) montarSaqueo(contenedor, saqueo, alAccion);
  /* Firma de la prueba recién montada: mientras siga igual, los repintados
     por jugadas de otros no la reinician. */
  pruebaMontada = sandbox ? null : clavePrueba(privada);
  contenedor.querySelector("[data-dios-agradecer]")?.addEventListener("click", () => {
    alAccion?.({ tipo: "continuar" });
  });

  /* Balanza: un montón de los dos, y el otro se queda en la sala. */
  /* Guardar la recompensa: cierra la pantalla; luego, la segunda sala o el
     Olimpo. La recompensa no saca de la sala por sí sola. */
  contenedor.querySelector("[data-guardar]")?.addEventListener("click", () => {
    if (autoContinuarTimer) { clearTimeout(autoContinuarTimer); autoContinuarTimer = null; }
    segundaTrasRecompensa = pruebaPendiente;
    pruebaPendiente = null;
    /* Cerrada la recompensa, manda la sala de tu dios: si ya has gastado el
       día, allí se elige la caseta. */
    vistaElegida = null;
    esperando();
    alAccion?.({ tipo: "continuar" });
  });

  /* Si aún quedan salas por hacer, se avanza solo tras unos segundos, para no
     tener que pulsar «Continuar» entre sala y sala. */
  if (resultado && !privada?.entroHoy) {
    if (autoContinuarTimer) clearTimeout(autoContinuarTimer);
    const intentar = () => {
      const btn = contenedor.querySelector("[data-guardar]");
      if (!btn) return;
      /* Si el botón sigue deshabilitado (la animación de la noche no ha
         acabado), se espera y se vuelve a intentar: así la segunda sala
         arranca sola en cuanto se puede guardar. */
      if (btn.disabled) {
        autoContinuarTimer = setTimeout(intentar, 1000);
        return;
      }
      btn.click();
      autoContinuarTimer = null;
    };
    autoContinuarTimer = setTimeout(intentar, 5000);
  }

  if (balanza) montarBalanza(contenedor, balanza, alAccion);

  const miniModal = contenedor.querySelector("[data-prueba-mini]");
  contenedor.querySelector("[data-prueba-info]")?.addEventListener("click", () => {
    if (miniModal) miniModal.hidden = false;
  });
  contenedor.querySelector("[data-prueba-mini-cerrar]")?.addEventListener("click", () => {
    if (miniModal) miniModal.hidden = true;
  });
  miniModal?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) miniModal.hidden = true;
  });

  /* La «?» del mapa: qué guardan las doce puertas y cuántas se abren al día. */
  const mapaModal = contenedor.querySelector("[data-mapa-modal]");
  contenedor.querySelector("[data-mapa-info]")?.addEventListener("click", () => {
    if (mapaModal) mapaModal.hidden = false;
  });
  contenedor.querySelector("[data-mapa-cerrar]")?.addEventListener("click", () => {
    if (mapaModal) mapaModal.hidden = true;
  });
  mapaModal?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) mapaModal.hidden = true;
  });

  contenedor.querySelectorAll(".ol-prueba-slot img").forEach((img) => {
    const rm = () => img.closest(".ol-prueba-slot")?.remove();
    if (img.complete) { if (img.naturalWidth === 0) rm(); }
    else { img.addEventListener("error", rm, { once: true }); }
  });

  /* Al amanecer, lo primero es la noche: el campamento se abre solo para ver
     al monstruo, una vez por jornada. Al cerrarlo se vuelve al Olimpo. */
  /* El amanecer es obligatorio y sale a todo el que se sienta ese día, tenga
     el turno o no: primero se ve la noche, después se juega. */
  /* La noche se marca como vista solo cuando el modal llega a abrirse: si se
     marca antes y un repintado o una recarga la cancelan, se perdía la noche
     y también el aviso de turno. */
  let nocheYaVista = false;
  try {
    nocheYaVista = !!noche && sessionStorage.getItem(`olimpo-noche2-${noche.dia}`) === "1";
  } catch {
    nocheYaVista = false;
  }
  /* Solo un pintado que ya está en la página abre la noche: un pintado sobre
     un contenedor suelto (por ejemplo, una carga que otra ha sustituido) no
     debe marcar la noche ni cancelar el aviso de turno. */
  const tocaAmanecer =
    !!noche &&
    (p.fase ?? "dia") === "dia" &&
    nocheAnimada !== `dia-${noche.dia}` &&
    !nocheYaVista &&
    !resultado &&
    !!nocheModal &&
    nocheModal.isConnected;
  if (tocaAmanecer) {
    nocheAnimada = `dia-${noche.dia}`;
    amanecerAbierto = true;
    nocheAbierta = true;
    setTimeout(() => {
      if (privada?.ultimoBotin) return;
      verVista("olimpo");
      abrirNoche(true);
      try {
        sessionStorage.setItem(`olimpo-noche2-${noche.dia}`, "1");
      } catch {
        /* sin sessionStorage el aviso se repite; no rompe nada */
      }
    }, 500);
  }

  for (const b of contenedor.querySelectorAll("[data-pruebas-sala]")) {
    b.addEventListener("click", () => {
             sandbox = { sala: b.dataset.pruebasSala, nombre: b.dataset.pruebasNombre, tipo: b.dataset.pruebasTipo, resultado: null, usados: new Set() };
      if (sandbox.tipo === "hilo") sandbox.hilo = true;
      /* El peso saca sus dos tiradas aquí, una sola vez, para que no cambien
         a mitad de la prueba ni al repintar. */
      if (sandbox.tipo === "peso") sandbox.rondas = rondasPeso(sandbox.sala);
      repintar();
    });
  }
  contenedor.querySelector("[data-pruebas-volver]")?.addEventListener("click", () => {
    sandbox = null;
    vistaElegida = "olimpo";
    repintar();
  });
  contenedor.querySelector("[data-hilo-finalizar]")?.addEventListener("click", () => {
    if (sandbox) {
      sandbox = null;
      vistaElegida = "olimpo";
      repintar();
      return;
    }
    if (hiloBloqueado) {
      esperando();
      alAccion?.({ tipo: "cerrar_sala", sala: hiloBloqueado.sala });
    }
  });
  contenedor.querySelector("[data-usar-hilo]")?.addEventListener("click", () => {
    usarObjeto("hilo");
  });
  contenedor.querySelector("[data-usar-antorcha]")?.addEventListener("click", () => {
    usarObjeto("antorcha");
  });

  /* La tira del turno, pegada bajo la cabecera: quién juega y cómo va el día.
     Vive dentro del contenedor para irse con la vista al salir del juego. */
  if (!sandbox) {
    let tira = contenedor.querySelector("#ol-tira");
    if (!tira) {
      tira = document.createElement("div");
      tira.id = "ol-tira";
      contenedor.appendChild(tira);
    }
    const enDia = (p.fase ?? "dia") === "dia";
    /* Los huecos se ven siempre: quien ya ha hecho su parte va relleno y quien
       no, solo con el borde. De noche «hecho» es haber elegido caseta. */
    const ordenHoy = Array.isArray(p.ordenHoy) && p.ordenHoy.length
      ? p.ordenHoy
      : semidioses.map((j) => j.id);
    const enOrden = ordenHoy.map((id) => semidioses.find((j) => j.id === id)).filter(Boolean);
    const esNoche = (p.fase ?? "dia") === "escondite";
    /* Quién está en su puesto ahora: de día, el turno del día. De noche no hay
       turno: eligen todos a la vez, así que nombrar al primero que aún no ha
       elegido hacía desfilar a los demás como si tu noche ya hubiera pasado. */
    const enCurso = esNoche ? null : enOrden.find((j) => j.id === p.turno);
    /* Cuando te toca —de día o al elegir caseta—, la franja solo dice «Es tu
       turno», en el centro: los huecos son para mirar el avance mientras
       esperas, no para que te nombren a ti. */
    const esMiTurno = esNoche ? !privada?.escondite : enCurso?.id === tu;
    tira.classList.toggle("mi-turno", esMiTurno);
    tira.classList.toggle("seleccion", enFarol);
    const slotsHTML = `<span class="ol-tira-slots">${enOrden
      .map((j) => {
        const turno = j.id === enCurso?.id;
        const esTu = j.id === tu;
        const cumplido = esNoche ? !!j.enNoche : !!j.hecho;
        const textoTurno = turno && esMiTurno && esTu ? "Es tu turno" : (j.nombre ?? "");
        return `<i class="ol-tira-slot${turno ? " turno" : cumplido ? " hecho" : ""}${esTu ? " yo" : ""}${turno && esMiTurno && esTu ? " es-tu-turno" : ""}" title="${esc(j.nombre ?? "")}">${turno ? `<span>${esc(textoTurno)}</span>` : ""}</i>`;
      })
      .join("")}</span>`;
    if (enFarol) {
      /* Sin farol toca elegir; con él, la mesa espera a que todos lo enciendan. */
      tira.innerHTML = `<span class="ol-tira-esturno">${
        privada?.insignia ? "Esperando para entrar en el Olimpo" : "Selecciona tu nombre e insignia"
      }</span>`;
    } else {
      tira.innerHTML = slotsHTML;
    }

    /* Aviso al empezar el día y al llegar tu turno, una vez cada uno. */
    let caja = contenedor.querySelector("#ol-tira-aviso");
    if (!caja) {
      caja = document.createElement("div");
      caja.id = "ol-tira-aviso";
      contenedor.appendChild(caja);
    }
    const avisoDia = tiraDia !== p.dia;
    const avisoTurno = !esNoche && esMiTurno && tiraTurno !== p.dia;
    tiraDia = p.dia;
    if (!esNoche && esMiTurno) tiraTurno = p.dia;
    if (avisoDia || avisoTurno) {
      tiraAviso =
        avisoDia && avisoTurno
          ? `Día ${p.dia ?? 1} · es tu turno`
          : avisoDia
            ? `Empieza el día ${p.dia ?? 1}`
            : "Es tu turno";
      tiraHasta = Date.now() + 2800;
    }
    if (AVISOS_TIRA && Date.now() < tiraHasta) {
      caja.textContent = tiraAviso;
      caja.classList.add("on");
    }

    /* Lo primero de tu turno: el aviso, que hay que cerrar para jugar. Sale
       una vez por turno y jornada (día + jugador) y solo si no has gastado
       ninguna de las dos entradas. */
    let turnoModal = contenedor.querySelector("#ol-turno-modal");
    if (!turnoModal) {
      turnoModal = document.createElement("div");
      turnoModal.id = "ol-turno-modal";
      turnoModal.className = "ol-turno-modal";
      contenedor.appendChild(turnoModal);
    }
    const claveTurno = `olimpo-turno-${p.dia ?? 1}-${tu}`;
    let turnoVisto = false;
    try {
      turnoVisto = sessionStorage.getItem(claveTurno) === "1";
    } catch {
      turnoVisto = false;
    }
    const tocaAviso =
      !esNoche && esMiTurno && !privada?.entroHoy && !privada?.entradas && !enSala && !resultado && !turnoVisto && !tocaAmanecer && !amanecerAbierto;
    if (tocaAviso) {
      turnoModal.innerHTML = `<div class="ol-turno-caja">
        <p class="ol-turno-kicker">Día ${p.dia ?? 1} · en el Olimpo</p>
        <h2 class="ol-turno-tit">Es tu turno</h2>
        <ol class="ol-turno-pasos">
          <li><b>1</b><span>Elige tus salas del Olimpo y haz sus pruebas.</span></li>
          <li><b>2</b><span>Pasa por el Panteón y haz sus acciones.</span></li>
          <li><b>3</b><span>Elige en qué caseta pasas la noche.</span></li>
        </ol>
        ${bloqueHoy}
        <button class="ol-parar ol-turno-empezar" type="button" data-turno-empezar>Empezar el día</button>
      </div>`;
      turnoModal.hidden = false;
      turnoModal.querySelector("[data-turno-empezar]")?.addEventListener("click", () => {
        if ((privada?.recompensasPendientes ?? []).length) alAccion({ tipo: "ver_recompensas" });
        try {
          sessionStorage.setItem(claveTurno, "1");
        } catch {
          /* sin sessionStorage el aviso se repite; no rompe nada */
        }
        turnoModal.hidden = true;
        vistaElegida = "olimpo";
        verVista("olimpo");
        window.scrollTo(0, 0);
      });
    } else {
      /* Cerrado o fuera de tu turno: no deja el velo por encima del tablero. */
      turnoModal.hidden = true;
    }

    /* El veredicto de una acusación se enseña al entrar, sea o no tu turno,
       antes de que puedas ver el cambio de insignia sin explicación. Es el
       mismo modal para la acusación directa y para la de mesa, con las piezas
       que ganas o pierdes pintadas como en la bolsa. */
    let veredictoModal = contenedor.querySelector("#ol-veredicto-modal");
    if (!veredictoModal) {
      veredictoModal = document.createElement("div");
      veredictoModal.id = "ol-veredicto-modal";
      veredictoModal.className = "ol-turno-modal ol-veredicto-modal";
      contenedor.appendChild(veredictoModal);
    }
    const veredictos = privada?.veredictosPendientes ?? [];
    const veredictosSinAplicar = veredictos.filter((v) => v.aplicado === false);
    /* Lo ganado y lo perdido en el veredicto se aplica al llegar tu turno, no
       antes: así nadie pierde un cofre que ya ha abierto ni recibe nada antes
       de que se lo enseñen. */
    if (!sandbox && esMiTurno && veredictosSinAplicar.length) {
      const claveAplicar = `${p.dia ?? 1}-${tu}-${veredictosSinAplicar.map((v) => v.id).join(",")}`;
      if (veredictosAplicadosClave !== claveAplicar) {
        veredictosAplicadosClave = claveAplicar;
        alAccion?.({ tipo: "aplicar_veredictos" });
      }
    }
    if (veredictos.length && !veredictosSinAplicar.length && esMiTurno && !resultado && !sandbox) {
      const listaPiezas = (cambio) => {
        if (!cambio) return "";
        const piezas = (valor) =>
          Array.isArray(valor)
            ? valor
            : Array.from({ length: Math.max(0, Number(valor) || 0) }, () => null);
        const cofres = piezas(cambio.cofres);
        const llaves = piezas(cambio.llaves);
        if (!cofres.length && !llaves.length) return "";
        const ficha = (tipo, n) => `<span class="ol-veredicto-pieza">
          ${n != null
            ? `<img src="/app/juegos/olimpo/img/cofres-y-llaves/${tipo}-${String(n).padStart(2, "0")}.webp" alt="${tipo === "cofre" ? "cofre" : "llave"} ${n}" width="64" height="64" loading="lazy" onerror="this.style.display='none'" />`
            : `<span class="ol-veredicto-pieza-vacia">${tipo === "cofre" ? "Cofre" : "Llave"}</span>`}
          ${n != null ? `<b>${n}</b>` : ""}
        </span>`;
        return [
          ...cofres.map((n) => ficha("cofre", n)),
          ...llaves.map((n) => ficha("llave", n)),
        ].join("");
      };
      const tarjetas = veredictos.map((v) => {
        const casa = esc(v.casa ?? "tu sala");
        const nombreAc = esc(v.acusadorNombre ?? "");
        const nombreVi = esc(v.victimaNombre ?? "");
        let texto = "";
        if (v.rol === "victima") {
          if (v.resultado === "acierto") {
            texto = v.expulsion
              ? `Te han expulsado de la sala de ${casa}. Conservas tu insignia actual hasta el amanecer; entonces llevarás la de ${esc(v.insigniaNueva ?? "tu padre")}.`
              : `La acusación contra ti acertó. Sigues en la sala de ${casa}.`;
          } else if (v.resultado === "fallo") {
            texto = `La acusación contra ti falló. Sigues en la sala de ${casa}.`;
          } else {
            texto = `La acusación contra ti se retiró. Sigues en la sala de ${casa}.`;
          }
        } else if (v.rol === "acusador") {
          if (v.resultado === "acierto") {
            texto = v.expulsion
              ? `Tu acusación contra ${nombreVi} acertó. ${nombreVi} es expulsado de la sala de ${casa}; al amanecer llevará su insignia verdadera.`
              : `Tu acusación contra ${nombreVi} acertó.`;
          } else if (v.resultado === "fallo") {
            texto = `Tu acusación contra ${nombreVi} falló.`;
          } else {
            texto = `Tu acusación contra ${nombreVi} se retiró: no hubo mayoría.`;
          }
        } else {
          const voto = v.miVoto === "si" ? "a favor" : v.miVoto === "no" ? "en contra" : "";
          if (!voto) {
            texto = `Te abstuviste en la acusación de ${nombreAc} contra ${nombreVi}.`;
          } else {
            const res = v.resultado === "acierto" ? "acertó" : v.resultado === "fallo" ? "falló" : "se retiró";
            texto = `Votaste ${voto} en la acusación de ${nombreAc} contra ${nombreVi}. La acusación ${res}.`;
          }
        }
        const resTitulo = v.resultado === "acierto" ? "Acierto" : v.resultado === "fallo" ? "Fallo" : "Retirada";
        const resClase = v.resultado === "acierto" ? "acierto" : v.resultado === "fallo" ? "fallo" : "retirada";
        const signo = v.cambio?.signo ?? 0;
        const piezas = listaPiezas(v.cambio);
        const cambioHtml = piezas
          ? `<div class="ol-veredicto-cambio ${signo > 0 ? "gana" : signo < 0 ? "pierde" : ""}">
              <p class="ol-veredicto-cambio-tit">${signo > 0 ? "Ganas" : signo < 0 ? "Pierdes" : "Cambio"}</p>
              <div class="ol-veredicto-piezas">${piezas}</div>
            </div>`
          : v.cambio
            ? `<p class="ol-veredicto-sin">No has ganado ni perdido cofres ni llaves.</p>`
            : "";
        const insigniaHtml = v.expulsion && v.insigniaNueva
          ? `<div class="ol-veredicto-insignia">
              <img src="${insigniaDe(v.insigniaNueva)}" alt="Insignia de ${esc(v.insigniaNueva)}" width="48" height="48" onerror="this.style.display='none'" />
              <span>Insignia de ${esc(v.insigniaNueva)}</span>
            </div>`
          : "";
        return `<div class="ol-veredicto-card ol-veredicto-${resClase}">
          <p class="ol-veredicto-tipo">${v.directa ? "Acusación directa · 4 dracmas" : "Acusación de mesa · 2 dracmas"}</p>
          <p class="ol-veredicto-res">${resTitulo}</p>
          <p class="ol-veredicto-texto">${texto}</p>
          ${insigniaHtml}
          ${cambioHtml}
          ${v.votos && !v.directa ? `<p class="ol-veredicto-votos">${esc(v.votos)}</p>` : ""}
        </div>`;
      }).join("");
      veredictoModal.innerHTML = `<div class="ol-turno-caja">
        <p class="ol-turno-kicker">Día ${p.dia ?? 1} · panteón</p>
        <h2 class="ol-turno-tit">Veredicto</h2>
        ${tarjetas}
        <button class="ol-parar ol-turno-empezar" type="button" data-veredicto-cerrar>Entendido</button>
      </div>`;
      veredictoModal.hidden = false;
      veredictoModal.querySelector("[data-veredicto-cerrar]")?.addEventListener("click", () => {
        veredictoModal.hidden = true;
        alAccion({ tipo: "cerrar_veredictos" });
      });
    } else {
      veredictoModal.hidden = true;
    }
  }

  if (!document.getElementById("ol-sep-header")) {
    const sep = document.createElement("div");
    sep.id = "ol-sep-header";
    document.body.appendChild(sep);
  }

  /* El scroll vuelve en el mismo tick del repintado: si se pide para el frame
     siguiente, el navegador llega a pintar arriba y luego baja, y eso es el
     parpadeo que se veía cuando jugaba otro. */
  if (pantallaScroll && (alFinal === true || scrollPrevio > 0)) {
    const volver = () => {
      if (!pantallaScroll.isConnected) return;
      pantallaScroll.scrollTop = alFinal === true ? pantallaScroll.scrollHeight : scrollPrevio;
    };
    volver();
    requestAnimationFrame(volver);
  }

  /* Marca los slots robados solo si no es la primera vez (sin animación). En la
     primera vez, la animación marca los slots cuando el ladrón entra en la
     caseta del jugador. */
  if (!tocaAmanecer) {
    setTimeout(() => {
      for (const s of document.querySelectorAll(".ol-noche-resumen .ol-inv-slot[data-robado='1']")) s.classList.add("robado");
    }, 50);
  }
  /* (Animación de replay eliminada: ahora se muestra el número de objetos
     conseguidos sobre la ficha de cada jugador.) */
}

/* ── Música del juego ──────────────────────────────────────────────────────
   Dos pistas: Shadow of the Hydra cuando es tu turno, Harp and Aulos cuando
   no. Botón de activar/desactivar arriba, en la barra, como en Bunker Wars. */
const RUTA_MUSICA_TURNO = "/app/juegos/olimpo/music/Shadow of the Hydra.m4a";
const RUTA_MUSICA_ESPERA = "/app/juegos/olimpo/music/Harp and Aulos.m4a";
const CLAVE_MUSICA_OL = "ol-musica";
let musicaOlEl = null;
let musicaOlBoton = null;
let musicaOlSuena = true;
let musicaOlPistaActual = null;

const ICONO_SONIDO_OL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.2L12 18.6V5.4L7.2 9.5H4Z"/><path d="M15.4 9.3a4 4 0 0 1 0 5.4"/><path d="M18.1 6.7a7.5 7.5 0 0 1 0 10.6"/></svg>';
const ICONO_MUDO_OL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.2L12 18.6V5.4L7.2 9.5H4Z"/><path d="m16.2 9.6 4.6 4.6"/><path d="m20.8 9.6-4.6 4.6"/></svg>';

function montarMusicaOl() {
  if (musicaOlEl?.isConnected && musicaOlBoton?.isConnected) return;
  musicaOlEl?.remove();
  musicaOlBoton?.remove();
  try { musicaOlSuena = localStorage.getItem(CLAVE_MUSICA_OL) !== "0"; } catch {}

  const audio = document.createElement("audio");
  audio.id = "ol-musica-audio";
  audio.loop = true;
  audio.preload = "auto";
  audio.volume = 0.35;
  audio.setAttribute("playsinline", "");
  document.body.appendChild(audio);

  const boton = document.createElement("button");
  boton.type = "button";
  boton.id = "ol-sonido";
  boton.className = "ol-sonido";
  const der = document.querySelector("#barra .barra-der");
  if (der) {
    der.insertBefore(boton, der.firstChild);
    boton.style.marginRight = "5px";
  } else {
    boton.style.cssText = "position:fixed;right:10px;top:calc(var(--alto-barra, 52px) + 8px);"
      + "z-index:260;width:26px;height:26px;padding:0;border:1px solid rgba(206,214,222,.18);"
      + "border-radius:50%;display:grid;place-items:center;background:rgba(18,16,14,.55);"
      + "color:#e9dcc6;cursor:pointer;";
    document.body.appendChild(boton);
  }

  const pintaBoton = () => {
    boton.innerHTML = musicaOlSuena ? ICONO_SONIDO_OL : ICONO_MUDO_OL;
    boton.style.opacity = musicaOlSuena ? "1" : ".7";
    boton.setAttribute("aria-pressed", musicaOlSuena ? "true" : "false");
    boton.setAttribute("aria-label", musicaOlSuena ? "Música encendida" : "Música apagada");
    boton.title = musicaOlSuena ? "Música: encendida" : "Música: apagada";
  };

  const arrancar = () => {
    if (!musicaOlSuena || document.hidden || !audio.isConnected) return;
    const prom = audio.play();
    if (prom?.then) prom.catch(() => {});
  };

  const conGesto = () => arrancar();
  for (const g of ["pointerdown", "touchend", "click", "keydown"]) {
    addEventListener(g, conGesto, true);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) audio.pause();
    else arrancar();
  });
  addEventListener("pagehide", () => audio.pause());
  addEventListener("pageshow", () => arrancar());

  boton.addEventListener("click", () => {
    musicaOlSuena = !musicaOlSuena;
    try { localStorage.setItem(CLAVE_MUSICA_OL, musicaOlSuena ? "1" : "0"); } catch {}
    if (musicaOlSuena) arrancar(); else audio.pause();
    pintaBoton();
  });

  pintaBoton();
  arrancar();

  musicaOlEl = audio;
  musicaOlBoton = boton;
}

function actualizarPistaOl(esTuTurno) {
  if (!musicaOlEl) return;
  const nueva = esTuTurno ? RUTA_MUSICA_TURNO : RUTA_MUSICA_ESPERA;
  if (musicaOlPistaActual === nueva) return;
  musicaOlPistaActual = nueva;
  const estabaSonando = !musicaOlEl.paused;
  musicaOlEl.pause();
  musicaOlEl.src = nueva;
  musicaOlEl.load();
  if (musicaOlSuena && estabaSonando && !document.hidden) {
    const prom = musicaOlEl.play();
    if (prom?.then) prom.catch(() => {});
  }
}
