/* Olimpo de los Dioses — el campamento y la noche (R41, R108–R110).

   La noche **no** pasa en las diez salas del día. El campamento de los
   semidioses es otro sitio, con su propio plano: un cuadrado de 4×4 con doce
   casetas alrededor de un patio de 2×2. Se ve desde arriba, no enciende a
   nadie y solo enseña por dónde pasa el monstruo, nunca quién duerme dónde.

   El monstruo entra siempre (R108), en dos o tres casetas sorteadas **sin
   reemplazo** y **sin mirar** dónde duerme nadie: no persigue, pasa. En cada
   caseta se lleva una cosa de cada bolsa, la primera según R27; el estante de
   la cabaña no lo toca nunca (R83). El ladrón humano con las Manos (R40) es
   otro tramo y todavía no está aquí. */

export const ANCHO = 4;
export const ALTO = 4;

/* El patio: las cuatro casillas centrales, sin puerta propia. El monstruo
   entra al campamento por la puerta del patio y desde ahí reparte. */
export const PATIO = [
  { col: 1, fila: 1 },
  { col: 2, fila: 1 },
  { col: 1, fila: 2 },
  { col: 2, fila: 2 },
];

/* Las doce casetas, en orden alrededor del patio (arriba y en sentido de las
   agujas del reloj). Los nombres son del campamento, no de las salas: aquí se
   duerme, no se busca. */
export const CASETAS = [
  { id: "caseta-1", nombre: "La armería", col: 0, fila: 0 },
  { id: "caseta-2", nombre: "La despensa", col: 1, fila: 0 },
  { id: "caseta-3", nombre: "El establo", col: 2, fila: 0 },
  { id: "caseta-4", nombre: "La enfermería", col: 3, fila: 0 },
  { id: "caseta-5", nombre: "Los catres", col: 3, fila: 1 },
  { id: "caseta-6", nombre: "La forja", col: 3, fila: 2 },
  { id: "caseta-7", nombre: "El cobertizo", col: 3, fila: 3 },
  { id: "caseta-8", nombre: "La atalaya", col: 2, fila: 3 },
  { id: "caseta-9", nombre: "El lavadero", col: 1, fila: 3 },
  { id: "caseta-10", nombre: "La perrera", col: 0, fila: 3 },
  { id: "caseta-11", nombre: "La tienda del augur", col: 0, fila: 2 },
  { id: "caseta-12", nombre: "El granero", col: 0, fila: 1 },
];

/* La baraja corta de R109: cambia el dibujo y el ruido, no la regla. */
export const MONSTRUOS = ["Scylla", "Cerbero", "La Hidra", "El Minotauro", "Las Harpías"];

export function caseta(id) {
  return CASETAS.find((c) => c.id === id) ?? null;
}

export function nombreCaseta(id) {
  return caseta(id)?.nombre ?? "una caseta";
}

/* Lo que se publica del campamento: el plano entero y nada más. Quién duerme
   en cada caseta no sale de aquí. */
export function plano() {
  return {
    ancho: ANCHO,
    alto: ALTO,
    patio: PATIO.map((p) => ({ ...p })),
    casetas: CASETAS.map((c) => ({ ...c })),
  };
}

export function azar(semilla) {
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

/* La noche de un día: quién es el monstruo y en qué dos o tres casetas entra.
   Misma semilla y mismo día, misma noche (para poder reproducir una partida);
   el sorteo no depende de los escondites de nadie. */
export function sortearNoche({ semilla, dia = 1 } = {}) {
  const r = azar(((Number(semilla) || 1) ^ ((Number(dia) || 1) * 0x85ebca6b)) >>> 0);
  const cuantas = r() < 0.5 ? 2 : 3;
  const visita = barajar(CASETAS.map((c) => c.id), r).slice(0, cuantas);
  const monstruo = MONSTRUOS[Math.floor(r() * MONSTRUOS.length)];
  return { monstruo, visita };
}

/* Lo que agarra el monstruo de una bolsa (R110): una sola cosa, la primera
   según R27 —cofre, llave, dracmas, objeto—. De los dracmas se lleva uno: una
   cosa es una cosa, no el montón. */
export function saquear({ bolsa, dracmas = 0 }) {
  const queda = {
    bolsa: { cofres: [...bolsa.cofres], llaves: [...bolsa.llaves], objetos: [...bolsa.objetos] },
    dracmas,
  };
  const robado = { cofres: [], llaves: [], dracmas: 0, objetos: [] };

  if (queda.bolsa.cofres.length) robado.cofres.push(queda.bolsa.cofres.shift());
  else if (queda.bolsa.llaves.length) robado.llaves.push(queda.bolsa.llaves.shift());
  else if (queda.dracmas > 0) {
    /* Las monedas se roban, pero solo la mitad (redondeando hacia abajo,
       y al menos una si queda alguna). */
    robado.dracmas = Math.max(1, Math.floor(queda.dracmas / 2));
    if (robado.dracmas > queda.dracmas) robado.dracmas = queda.dracmas;
    queda.dracmas -= robado.dracmas;
  } else if (queda.bolsa.objetos.length) {
    robado.objetos.push(queda.bolsa.objetos.shift());
  }

  return { robado, ...queda };
}
