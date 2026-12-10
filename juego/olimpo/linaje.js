/* Olimpo de los Dioses — linaje e insignias (R1–R7, R5 revisada).

   Cada semidiós desciende de uno de los cinco dioses, y el dios lo pone la
   mesa, no el jugador (R5). Pero **no se reparte un dios por cabeza**: los
   asientos se juntan en **clanes** de hermanos —de dos o de tres— y cada clan
   recibe un dios distinto. Nadie se queda sin hermanos. Así siempre
   sobran dioses sin mesa, y eso es lo que mantiene el juego vivo: si hubiera un
   dios por jugador, ver dos insignias iguales delataría a un mentiroso, y con
   cinco jugadores el reparto lo diría todo sin jugar. Con clanes, dos personas
   con la misma insignia son lo más normal del mundo, y una insignia falsa del
   dios que no juega no se puede desmentir contando.

   El **linaje** es secreto: nadie ve de quién desciendes. Lo que se ve es el
   **farol**, la insignia que llevas encendida (R4). Puede ser la tuya o una
   falsa de otro dios, y una falsa solo engaña: no abre salas ni tiene efecto
   mecánico (R7). La única consecuencia es la de R6: dos personas con la misma
   insignia son dos sospechosos en vez de uno. */

import { DIOSES } from "./matriz.js";
import { nuevaSemilla } from "./partida.js";

/* PRNG pequeño y reproducible: misma semilla, mismo reparto. */
export function azarDe(semilla) {
  let a = (Number(semilla) ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function barajar(lista, azar) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

/* Tamaños de los clanes. La base son parejas; si la mesa es impar, el sobrante
   se queda suelto o se mete en una pareja para hacer un trío, según el dado.
   Con dos jugadores no hay clan: son dos desconocidos, que es lo único que
   deja algo de misterio en un duelo. */
function clanes(n, azar) {
  if (n <= 2) return Array.from({ length: n }, () => 1);

  /* Nadie se queda sin hermanos: si la mesa es impar, el sobrante se mete en
     una pareja para hacer un trío, nunca queda suelto. */
  const partes = Array.from({ length: Math.floor(n / 2) }, () => 2);
  if (n % 2) {
    const i = Math.floor(azar() * partes.length);
    partes[i] += 1;
  }
  return partes;
}

/* Reparte los clanes entre los asientos y un dios distinto a cada clan. Los
   dioses que no salen se quedan fuera de la mesa a propósito: son los que
   hacen inútil el recuento de insignias. */
export function sortearLinajes(ids, semilla = nuevaSemilla()) {
  const azar = azarDe(semilla);
  const asientos = barajar(ids.slice(), azar);
  const dioses = barajar(DIOSES.slice(), azar);

  const linaje = {};
  let i = 0;
  clanes(ids.length, azar).forEach((tam, c) => {
    const dios = dioses[c % dioses.length];
    for (let k = 0; k < tam; k++) linaje[asientos[i++]] = dios;
  });
  return linaje;
}

/* Los otros descendientes de tu mismo dios (R2). Comparten linaje e insignia,
   pero nada mecánico: ni cuaderno, ni pistas, ni cofres (R6). */
export function hermanosDe(linaje, id) {
  return Object.keys(linaje).filter((otro) => otro !== id && linaje[otro] === linaje[id]);
}
