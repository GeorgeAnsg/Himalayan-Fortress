/* Olimpo de los Dioses — el cuadro (acertijo de Einstein).

   Genera un cuadro de 5 altares × 5 categorías, con una tabla solución única
   por construcción: es una colocación aleatoria, no un puzle resuelto.

     altar   I     II    III   IV    V
     dios    …     …     …     …     …
     objeto  …     …     …     …     …
     criatura
     vigilia
     poder

   Cada categoría tiene sus cinco valores repartidos en los cinco altares, uno
   por altar. Los dioses son siempre los cinco linajes del juego (de ahí salen
   las insignias); el resto se saca de un fondo más grande en cada partida, así
   que dos mesas no comparten cuadro aunque compartan dioses.

   Reproducible: la semilla manda. Misma semilla, misma tabla. */

/* Los cinco altares, en orden. Se usan como columnas y como número romano en
   las pistas («ocupa el altar III»). */
export const ALTARES = ["I", "II", "III", "IV", "V"];

/* Los cinco linajes. Fijos: la insignia de cada dios es la misma en toda la
   instalación, así que el cuadro no puede cambiar quiénes son. */
export const DIOSES = ["Zeus", "Atenea", "Ares", "Afrodita", "Hades"];

/* Fondos de valores. Nunca 5 exactos (salvo los dioses): cuantos más, menos se
   repiten las partidas. `a` es el artículo, para que las pistas se lean bien. */
export const FONDOS = {
  objeto: [
    { n: "Rayo", a: "el" },
    { n: "Égida", a: "la" },
    { n: "Lanza", a: "la" },
    { n: "Yelmo", a: "el" },
    { n: "Cinturón", a: "el" },
    { n: "Cetro", a: "el" },
    { n: "Tridente", a: "el" },
    { n: "Arco", a: "el" },
    { n: "Lira", a: "la" },
    { n: "Sandalias aladas", a: "las" },
    { n: "Cornucopia", a: "la" },
    { n: "Balanza", a: "la" },
  ],
  criatura: [
    { n: "Pegaso", a: "el" },
    { n: "Fénix", a: "el" },
    { n: "Cerbero", a: "el" },
    { n: "Hidra", a: "la" },
    { n: "Grifo", a: "el" },
    { n: "Quimera", a: "la" },
    { n: "Minotauro", a: "el" },
    { n: "Sirena", a: "la" },
    { n: "Cíclope", a: "el" },
    { n: "Esfinge", a: "la" },
    { n: "Jabalí", a: "el" },
    { n: "Cuervo", a: "el" },
  ],
  vigilia: [
    { n: "Alba", a: "la" },
    { n: "Prima", a: "la" },
    { n: "Tercia", a: "la" },
    { n: "Sexta", a: "la" },
    { n: "Nona", a: "la" },
    { n: "Vísperas", a: "las" },
    { n: "Ocaso", a: "el" },
    { n: "Medianoche", a: "la" },
  ],
  poder: [
    { n: "Vuelo", a: "el" },
    { n: "Fuerza", a: "la" },
    { n: "Invisibilidad", a: "la" },
    { n: "Curación", a: "la" },
    { n: "Profecía", a: "la" },
    { n: "Metamorfosis", a: "la" },
    { n: "Tormenta", a: "la" },
    { n: "Sombra", a: "la" },
    { n: "Luz", a: "la" },
    { n: "Fuego", a: "el" },
  ],
};

/* Las cuatro categorías que acompañan a los dioses, en el orden del cuadro. */
export const CATEGORIAS_ATRIBUTO = ["objeto", "criatura", "vigilia", "poder"];

export const NOMBRES = {
  dios: "Dios",
  objeto: "Objeto",
  criatura: "Criatura",
  vigilia: "Vigilia",
  poder: "Poder",
};

/* Artículo de un valor, para componer las pistas en castellano. */
export function articuloDe(categoria, valor) {
  const ficha = (FONDOS[categoria] ?? []).find((f) => f.n === valor);
  return ficha?.a ?? "el";
}

function azar(semilla) {
  let a = (Number(semilla) || 1) >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function barajar(lista, r) {
  const fuera = lista.slice();
  for (let i = fuera.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [fuera[i], fuera[j]] = [fuera[j], fuera[i]];
  }
  return fuera;
}

/* El cuadro: qué valor de cada categoría cae en cada altar. */
export function generarMatriz(semilla = 1) {
  const r = azar(semilla);

  const valores = {
    dios: barajar(DIOSES, r),
    objeto: barajar(FONDOS.objeto.map((f) => f.n), r).slice(0, 5),
    criatura: barajar(FONDOS.criatura.map((f) => f.n), r).slice(0, 5),
    vigilia: barajar(FONDOS.vigilia.map((f) => f.n), r).slice(0, 5),
    poder: barajar(FONDOS.poder.map((f) => f.n), r).slice(0, 5),
  };

  const claves = ["dios", ...CATEGORIAS_ATRIBUTO];
  const columnas = ALTARES.map((romano, i) => {
    const col = { altar: i + 1, romano };
    for (const clave of claves) col[clave] = valores[clave][i];
    return col;
  });

  const posiciones = Object.fromEntries(
    claves.map((clave) => [
      clave,
      Object.fromEntries(columnas.map((c) => [c[clave], c.altar])),
    ])
  );

  return {
    semilla: Number(semilla),
    altares: ALTARES,
    categorias: claves.map((clave) => ({
      clave,
      nombre: NOMBRES[clave],
      valores: valores[clave],
    })),
    columnas,
    posiciones,
    /* La respuesta que se valida: altar de cada dios. */
    combinacion: columnas.map((c) => ({ dios: c.dios, altar: c.altar })),
  };
}

/* Cuántas matrices distintas puede dar el generador. Sirve para dejar claro
   que no se repiten: 5! dioses × 5! objetos × 5! criaturas × 5! vigilias ×
   5! poderes, más las combinaciones de los fondos. */
export function variedad() {
  const factorial = [1, 1, 2, 6, 24, 120];
  const elegir = (n, k) => {
    let v = 1;
    for (let i = 1; i <= k; i++) v = (v * (n - k + i)) / i;
    return Math.round(v);
  };
  let total = factorial[5]; // dioses
  for (const clave of CATEGORIAS_ATRIBUTO) {
    total *= elegir(FONDOS[clave].length, 5) * factorial[5];
  }
  return total;
}
