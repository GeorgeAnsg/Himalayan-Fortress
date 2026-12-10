/* Olimpo de los Dioses — el cuadro de una partida.

   Cada mesa nace con su propia semilla y de ella salen, a la vez, la tabla y
   las pistas que la cierran. Misma semilla, misma partida: si hay que depurar
   algo, se guarda la semilla del estado y se reproduce el cuadro tal cual.

   La semilla no se comparte con los jugadores y la solución no sale nunca del
   servidor: al cliente solo le llegan las pistas, y no todas de golpe, sino a
   través de los cofres. */

import { generarMatriz } from "./matriz.js";
import { cascada, generarPistas } from "./pistas.js";

/* Intentos de semilla antes de rendirse. Una de cada cuatro tablas ya se
   resuelve en cascada, así que con treinta la probabilidad de no dar con
   ninguna es de una entre cinco mil. */
const INTENTOS = 30;

/* Entero de 32 bits sin signo, del generador del sistema. */
export function nuevaSemilla() {
  const azar = globalThis.crypto?.getRandomValues;
  if (azar) {
    const caja = new Uint32Array(1);
    azar.call(globalThis.crypto, caja);
    return caja[0] >>> 0;
  }
  return (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
}

/* Prepara el cuadro de una partida. Devuelve la semilla usada, la tabla (que
   se queda en el servidor) y las pistas (que se reparten en cofres).

   Si una semilla no da un cuadro decente se prueba la siguiente: la tabla se
   genera en milisegundos, así que reintentar sale más barato que aceptar un
   puzle con demasiadas o demasiado pocas pistas.

   R75: la mesa solo acepta cuadros que se sigan como un camino. Un cuadro que
   obliga a suponer se vive como azar; uno que se resuelve propagando deja al
   jugador encadenar deducciones de principio a fin. Por eso la semilla se tira
   hasta que la tabla generada ya sea de ese tipo. */
export function prepararCuadro(semilla = nuevaSemilla()) {
  let ultimo = null;

  for (let intento = 0; intento < INTENTOS; intento++) {
    const usada = (semilla + intento * 7919) >>> 0;
    const matriz = generarMatriz(usada);
    const { pistas, margen } = generarPistas(matriz);

    if (!pistas || !margen?.unica) continue;
    if (pistas.length < 12 || pistas.length > 19) continue;

    ultimo = { semilla: usada, matriz, pistas };
    if (cascada(matriz, pistas).completa) return ultimo;
  }

  if (ultimo) return ultimo;
  throw new Error("olimpo: no se pudo preparar el cuadro");
}

/* Los cofres tienen identidad propia y **fija**: número, color y sello (un
   grabado). Manda el número —el cofre 1 es siempre el mismo color y el mismo
   grabado— y su llave hereda ese color, así que cuando estén sueltos por la
   mesa se sabe de un vistazo qué abre cada una. Nada de esto se baraja: la
   identidad de la caja no cambia de una partida a otra. */
/* Dieciocho tonos en orden de número, uno por cofre y dos de sobra: en una mesa
   ningún cofre repite color, y el 7 es ébano hoy y dentro de tres días. */
export const COLORES = [
  { nombre: "azafrán", hex: "#c8871b" },
  { nombre: "vino", hex: "#6d2b32" },
  { nombre: "olivo", hex: "#6b7a3a" },
  { nombre: "mar", hex: "#1f5f74" },
  { nombre: "bronce", hex: "#a9713b" },
  { nombre: "marfil", hex: "#e6dcc3" },
  { nombre: "ébano", hex: "#2b2b2b" },
  { nombre: "jacinto", hex: "#7d5a9e" },
  { nombre: "pizarra", hex: "#4a5560" },
  { nombre: "coral", hex: "#c4553f" },
  { nombre: "jade", hex: "#2f7d6a" },
  { nombre: "ciruela", hex: "#5c3a5e" },
  { nombre: "cielo", hex: "#6aa9c9" },
  { nombre: "canela", hex: "#8b5a2b" },
  { nombre: "verde botella", hex: "#1f4a3a" },
  { nombre: "rosa", hex: "#c98a9a" },
  { nombre: "añil", hex: "#2f4b8f" },
  { nombre: "ceniza", hex: "#8a8f8b" },
];

/* El grabado de cada cofre, en el mismo orden que los colores: es el mismo
   dibujo que lleva su llave en la guarda. */
export const EMBLEMAS = [
  "rayo",
  "racimo",
  "rama de olivo",
  "ola",
  "toro",
  "luna",
  "serpiente",
  "búho",
  "balanza",
  "coral",
  "loto",
  "laurel",
  "estrella",
  "espiga",
  "lanza",
  "rosa",
  "tridente",
];

/* Un cofre y su llave por pista. El reparto se baraja con la semilla: el color
   no dice nada del contenido, solo identifica. */
function repartirCofres(cuantos) {
  /* Sin barajar: el número de la caja es su identidad. El 3 es olivo con rama
     de olivo en cualquier mesa y en cualquier día. */
  const cofres = [];
  const llaves = [];
  for (let i = 0; i < cuantos; i++) {
    const color = COLORES[i % COLORES.length];
    const sello = EMBLEMAS[i % EMBLEMAS.length];
    cofres.push({ numero: i + 1, color: color.nombre, hex: color.hex, sello });
    llaves.push({ numero: i + 1, color: color.nombre, hex: color.hex });
  }
  return { cofres, llaves };
}

/* Lo que se guarda en el estado: la semilla (para reproducir), las pistas (que
   se irán soltando), los cofres y llaves que las guardan y la solución (que no
   se enseña hasta el final). */
export function cuadroParaEstado({ semilla, matriz, pistas }) {
  return {
    semilla,
    pistas: pistas.map((p) => ({ numero: p.numero, tipo: p.tipo, texto: p.texto })),
    ...repartirCofres(pistas.length),
    solucion: matriz.columnas.map((c) => ({
      altar: c.altar,
      dios: c.dios,
      objeto: c.objeto,
      criatura: c.criatura,
      vigilia: c.vigilia,
      poder: c.poder,
    })),
  };
}
