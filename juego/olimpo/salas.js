/* Olimpo de los Dioses — las salas (R88, R90–R95, R100, R102–R104).

   Las salas no son huecos con cosas dentro: son sitios con su propia mecánica.
   Este módulo es la única puerta. Se entra con una sala y se sale con un
   **botín** de seis formas —cofres, llaves, dracmas, objetos, dichos, pactos—,
   y el tipo de la sala solo decide **cómo** se consigue (R102):

     búsqueda — cinco escondites y eliges tres (R92);
     pulso    — tres paradas y las tres dentro de la franja, más una caja (R93);
     eco      — cinco discos de latón en un orden y hay que repetirlo;
     peso     — dos rondas para pesar justo la cifra que pide la vasija;
     padre    — se aparece o no, y si se aparece habla (R95, R106).

   Nada de fuera ve el tipo ni el contenido (R31): lo que se publica de una sala
   es su nombre, si es abierta o premium, lo que cuesta su llave de sala y si ya
   la ha abierto alguien. El resto viaja solo en el resultado de entrar.

   Los **pactos** son la sexta forma del botín y están aparcados a propósito
   (R107): el reparto los deja siempre vacíos y el padre, por ahora, solo deja
   dichos. Cuando se defina el catálogo, entra aquí y en ningún otro sitio. */

/* El **tipo** de una sala es su cuerpo: lo que hay dentro y cómo se saca.
   La visita de un dios (R95) **no es un tipo**: cualquier sala puede tenerla,
   sea de objetos, de pulso o de balanza. */
export const TIPOS = ["busqueda", "pulso", "balanza", "eco", "peso"];

/* Qué cuerpos puede tener cada puerta, en el orden de NOMBRES_SALA. Cada
   amanecer se baraja **uno** del repertorio de esa sala: con dos, 50/50; con
   tres, 33/33/33. Así La Estigia puede ser hoy de objetos y mañana de balanza,
   y una sala de tres no se queda siempre con el mismo. Con un solo cuerpo, la
   sala es siempre de ese tipo: El Tártaro y Delfos son las salas de pulso,
   donde se dispara o se golpea a lo que guarda el sitio.

   Este repertorio es el mismo que el banco de pruebas del tablero
   (`PRUEBAS_ESTANCIAS` en juego/cliente/olimpo.js): cada lámina ya está pintada
   para su prueba y una sala no puede salir con otra. Si el banco cambia, cambia
   aquí en el mismo commit. */
export const CUERPOS_POR_SALA = [
  ["busqueda", "balanza"],              // La Estigia
  ["eco"],                              // El Eliseo
  ["pulso"],                            // El Tártaro
  ["peso"],                             // El Averno
  ["peso"],                             // El Érebo
  ["busqueda", "balanza"],              // El Laberinto
  ["busqueda", "balanza"],              // La Atlántida
  ["eco"],                              // El Flegetonte
  ["peso"],                             // El Lete
  ["busqueda", "balanza"],              // El Parnaso
  ["pulso"],                            // Delfos
  ["peso"],                             // El Caos
];

/* El eco: diez discos de latón en la lámina y cinco que se encienden, siempre
   distintos. El orden se sortea por sala y amanecer. */
export const DISCOS_ECO = 10;
export const ECOS = 5;

/* La Pesada de Zeus: dos rondas, la segunda más cara y con menos tiempo. La
   cifra que pide cada sala es suya —las mismas del banco de pruebas— y las
   piezas se sacan de modo que siempre haya una combinación exacta. */
const METAS_PESO = {
  "sala-4": [9, 13],
  "sala-5": [11, 15],
  "sala-9": [10, 14],
};
const TIEMPOS_PESO = [7000, 5000];

function piezasDePeso(meta, r) {
  /* Tres piezas que suman justo la cifra y tres de relleno: seis peanas
     ocupadas, como en la bandeja del banco, y una solución exacta siempre. */
  const corte = 1 + Math.floor(r() * Math.max(1, meta - 2));
  const resto = meta - corte;
  const corte2 = 1 + Math.floor(r() * Math.max(1, resto - 1));
  const partes = [corte, corte2, resto - corte2].filter((n) => n > 0);
  const relleno = Array.from({ length: Math.max(0, 6 - partes.length) }, () => 1 + Math.floor(r() * 6));
  return barajar([...partes, ...relleno], r);
}

function rondasDePeso(sala, r) {
  const metas = METAS_PESO[sala] ?? [9, 13];
  return metas.map((meta, i) => ({
    meta,
    tiempo: TIEMPOS_PESO[i] ?? 5000,
    piezas: piezasDePeso(meta, r),
  }));
}

/* R92: la sala de búsqueda no se lleva todo. Dentro hay **cinco escondites**
   y el jugador elige **tres**. Lo que no se lleva se queda para el siguiente. */
export const HUECOS = 5;
export const ELECCIONES = 3;

/* Precio de la llave de sala (R87, R88). No todas las puertas de pago cuestan
   lo mismo: seis puertas y seis precios, uno de 5, tres de 3, uno de 2 y uno
   de 1. Se empieza con 3 dracmas, así que la de 5 es un objetivo de varias
   jornadas, no la compra de la primera mañana. */
export const PRECIOS = [5, 3, 3, 3, 2, 1];

/* Los cuatro objetos de la partida, con una sola copia de cada uno (R48). */
export const OBJETOS = [
  "cristal", "cristal",
  "enmascarar", "enmascarar",
  "antorcha", "antorcha",
  "manos", "manos",
  "hilo", "hilo",
];

export const NOMBRE_OBJETO = {
  cristal: "Cristal Revelador",
  enmascarar: "Velo de Nix",
  antorcha: "Antorcha de Hestia",
  manos: "Manos de ladrón",
  hilo: "Hilo de Ariadna",
};

/* Las doce salas del Olimpo —seis abiertas y seis de pago (R88)—, como las
   doce pruebas de un semidiós. Los nombres son solo eso, nombres de sitios: no
   dicen nada de lo que hay dentro (R31). Cuáles son de pago lo decide el mapa
   de la partida (`costesPorPuerta`), no la posición en esta lista. */
export const NOMBRES_SALA = [
  "La Estigia",
  "El Eliseo",
  "El Tártaro",
  "El Averno",
  "El Érebo",
  "El Laberinto",
  "La Atlántida",
  "El Flegetonte",
  "El Lete",
  "El Parnaso",
  "Delfos",
  "El Caos",
];

/* Las seis puertas de pago, repartidas y con su precio (R88).

   Se sortea **una de cada dos puertas**: la 1 o la 2, la 3 o la 4, y así hasta
   la 11 o la 12. Salen seis de pago y seis abiertas sin que las caras se
   amontonen al final de la fila —nunca dos de pago seguidas dentro del mismo
   par—, y los seis precios se barajan sobre ellas. Va con la semilla de la
   partida, no con el día: el mapa de precios no se mueve mientras dure el
   juego, igual que las cajas y las llaves. */
function costesPorPuerta(r) {
  const pago = Array(NOMBRES_SALA.length).fill(false);
  for (let par = 0; par < NOMBRES_SALA.length / 2; par++) {
    pago[par * 2 + (r() < 0.5 ? 0 : 1)] = true;
  }
  const precios = barajar(PRECIOS, r);
  let k = 0;
  return pago.map((esPago) => (esPago ? precios[k++] : 0));
}

/* La prioridad de R27, y solo para lo que no cupiera: hoy no hay tope, así que
   en una sala de búsqueda se lo lleva todo (R28). Manda de verdad en el pulso
   fallido (R93) y en lo que agarra el monstruo (R110). */
export const PRIORIDAD = ["cofres", "llaves", "dracmas", "objetos"];

/* Ancho de la franja dorada en cada parada del pulso (R94): se estrecha. El
   centro se sortea por sala y por día, así que no hay dos pulsos iguales. */
const FRANJAS = [0.14, 0.1, 0.07];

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

export function botinVacio() {
  return { cofres: [], llaves: [], dracmas: 0, objetos: [], dichos: [], pactos: [] };
}

function cuboVacio() {
  return { cofres: [], llaves: [], dracmas: 0, objetos: [] };
}

function copiaCubo(cubo) {
  return {
    cofres: [...cubo.cofres],
    llaves: [...cubo.llaves],
    dracmas: cubo.dracmas,
    objetos: [...cubo.objetos],
  };
}

/* Las piezas sueltas de un contenido: una caja, una llave o un objeto son una
   pieza cada uno; los dracmas de la sala van juntos en una sola. */
function piezasDe(contenido) {
  return [
    ...contenido.cofres.map((numero) => ({ tipo: "cofre", numero })),
    ...contenido.llaves.map((numero) => ({ tipo: "llave", numero })),
    ...contenido.objetos.map((clave) => ({ tipo: "objeto", clave })),
    ...(contenido.dracmas > 0 ? [{ tipo: "dracmas", dracmas: contenido.dracmas }] : []),
  ];
}

/* Un cubo abierto en bolsas de una sola pieza: una caja, una llave, un objeto
   o el montón de dracmas. En la balanza, un montón con dos cosas se enseña
   como dos bolsas, igual que los escondites de una búsqueda. */
function piezasSueltas(cubo) {
  const bolsas = [];
  for (const numero of cubo.cofres) bolsas.push({ ...cuboVacio(), cofres: [numero] });
  for (const numero of cubo.llaves) bolsas.push({ ...cuboVacio(), llaves: [numero] });
  if (cubo.dracmas > 0) bolsas.push({ ...cuboVacio(), dracmas: cubo.dracmas });
  for (const clave of cubo.objetos) bolsas.push({ ...cuboVacio(), objetos: [clave] });
  return bolsas;
}

/* Cierre de una prueba de habilidad (eco, peso): con la prueba entera se lleva
   la sala entera; con una estrofa perdida, la mitad hacia abajo (R27, R93). */
function resultadoReto({ sala, verdes, gana, contenido, huecos, meta = null }) {
  if (gana) {
    const vacios = Array.from({ length: HUECOS }, () => cuboVacio());
    const piezas = piezasSueltas(contenido);
    return {
      tipo: sala.tipo,
      gana: true,
      verdes,
      meta,
      botin: { ...botinVacio(), ...contenido },
      resto: cuboVacio(),
      huecos: vacios,
      abiertos: piezas.length ? piezas : [{ ...contenido }],
    };
  }
  const { botin, abiertos } = mitadDe(contenido);
  return {
    tipo: sala.tipo,
    gana: false,
    verdes,
    meta,
    botin,
    resto: contenidoDeHuecos(descontar(huecos, botin)),
    huecos,
    abiertos,
  };
}

/* El contenido de la sala, otra vez junto, salga de donde salga. */
export function contenidoDeHuecos(huecos) {
  return huecos.reduce(
    (todo, hueco) => ({
      cofres: [...todo.cofres, ...hueco.cofres],
      llaves: [...todo.llaves, ...hueco.llaves],
      dracmas: todo.dracmas + hueco.dracmas,
      objetos: [...todo.objetos, ...hueco.objetos],
    }),
    cuboVacio()
  );
}

/* Reparte el contenido de una sala en sus cinco escondites (R92). Si hay menos
   de cinco cosas, los huecos que sobran quedan vacíos —y también son una
   apuesta: elegir tres de cinco con dos vacíos dentro es elegir a ciegas parte
   del tiempo—. Si hay más de cinco, se reparten por turnos en los mismos cinco.
   Determinista: la semilla manda, como en todo el reparto. */
export function repartirEnHuecos(contenido, r = Math.random) {
  const piezas = barajar(piezasDe(contenido), r);
  const huecos = Array.from({ length: HUECOS }, () => cuboVacio());
  const orden = barajar(Array.from({ length: HUECOS }, (_, i) => i), r);
  piezas.forEach((pieza, k) => {
    const hueco = huecos[orden[k % HUECOS]];
    if (pieza.tipo === "cofre") hueco.cofres.push(pieza.numero);
    else if (pieza.tipo === "llave") hueco.llaves.push(pieza.numero);
    else if (pieza.tipo === "objeto") hueco.objetos.push(pieza.clave);
    else hueco.dracmas += pieza.dracmas;
  });
  return huecos;
}

/* La balanza: dos montones a la vista y te llevas uno (modelo de sala). Se
   reparten las piezas por turnos, como cartas, así que los dos pesan casi lo
   mismo y ninguno es una trampa. El que no coges se queda entero. */
export function repartirEnDos(contenido, r = Math.random) {
  const piezas = barajar(piezasDe(contenido), r);
  const montones = [cuboVacio(), cuboVacio()];
  piezas.forEach((pieza, k) => {
    const monton = montones[k % 2];
    if (pieza.tipo === "cofre") monton.cofres.push(pieza.numero);
    else if (pieza.tipo === "llave") monton.llaves.push(pieza.numero);
    else if (pieza.tipo === "objeto") monton.objetos.push(pieza.clave);
    else monton.dracmas += pieza.dracmas;
  });
  return montones;
}

/* Quita de los huecos lo que ya se ha llevado alguien (pulso fallido, R93). */
function descontar(huecos, botin) {
  const quitar = (lista, valor) => {
    for (const hueco of huecos) {
      const i = lista(hueco).indexOf(valor);
      if (i >= 0) {
        lista(hueco).splice(i, 1);
        return;
      }
    }
  };
  for (const numero of botin.cofres) quitar((h) => h.cofres, numero);
  for (const numero of botin.llaves) quitar((h) => h.llaves, numero);
  for (const clave of botin.objetos) quitar((h) => h.objetos, clave);
  if (botin.dracmas > 0) {
    const hueco = huecos.find((h) => h.dracmas > 0);
    if (hueco) hueco.dracmas = Math.max(0, hueco.dracmas - botin.dracmas);
  }
  return huecos;
}

/* Las elecciones de una búsqueda: tres huecos distintos y dentro de la sala. */
function elegidosDe(elecciones) {
  if (!Array.isArray(elecciones) || elecciones.length !== ELECCIONES) return null;
  const fuera = elecciones.map((n) => Number(n));
  if (fuera.some((n) => !Number.isInteger(n) || n < 0 || n >= HUECOS)) return null;
  return [...new Set(fuera)].length === ELECCIONES ? fuera : null;
}

function copia(contenido) {
  return {
    cofres: [...contenido.cofres],
    llaves: [...contenido.llaves],
    dracmas: contenido.dracmas,
    objetos: [...contenido.objetos],
  };
}

/* Reparto del amanecer (R112, R81, R88).

   El **mapa de la partida** se echa una vez, con la semilla del cuadro y no con
   el día: precios, cajas, llaves, dracmas y escondites caen siempre en la misma
   sala, y cada amanecer vuelven a su sitio. Volver a una sala sirve de algo:
   lo que ayer faltaba hoy sigue viviendo donde vivía.

   Se baraja el juego completo —todos los cofres y todas las llaves— y se
   reparte por las doce salas. Cada sala abierta se lleva una caja y una llave;
   las seis de pago se reparten el resto, y por eso dan más. Las llaves se
   barajan **aparte** de los cofres: la llave de un cofre casi nunca duerme con
   él, y eso obliga a moverse.

   La **reserva de la casa** son dos cajas con su llave que no salen al reparto:
   son la «caja más de la casa» que se lleva quien gana un pulso (R93). Vuelven
   a la mesa al amanecer siguiente si nadie se las lleva.

   Los objetos solo se reparten si no los tiene ya nadie (R48: una copia de cada
   uno por partida). Lo único que depende del día son los **tipos** (R91, R100),
   que se sortean sin mirar el precio, y las franjas del pulso. */
export function repartir({ semilla, dia, cofres = [], llaves = [], objetos = OBJETOS }) {
  const r = azar(Number(semilla) || 1);
  const rd = azar((Number(semilla) + (Number(dia) || 1) * 0x9e3779b1) >>> 0);
  const costes = costesPorPuerta(r);
  const abiertas = costes.flatMap((coste, i) => (coste === 0 ? [i] : []));
  const pagos = costes.flatMap((coste, i) => (coste > 0 ? [i] : []));

  const mazoCofres = barajar(cofres.map((c) => c.numero), r);
  const mazoLlaves = barajar(llaves.map((l) => l.numero), r);

  const reserva = { cofres: [], llaves: [] };
  while (reserva.cofres.length < 2 && mazoCofres.length > NOMBRES_SALA.length + 2) {
    const numero = mazoCofres.pop();
    reserva.cofres.push(numero);
    const i = mazoLlaves.indexOf(numero);
    if (i >= 0) reserva.llaves.push(mazoLlaves.splice(i, 1)[0]);
  }

  const salas = NOMBRES_SALA.map((nombre, i) => {
    const esPremium = costes[i] > 0;
    return {
      id: `sala-${i + 1}`,
      nombre,
      premium: esPremium,
      coste: costes[i],
      /* Abierta = se puede entrar sin llave. Una premium nace cerrada y queda
         abierta para todos en cuanto la abre quien compró su llave (R88). */
      abierta: !esPremium,
      llaveDe: null,
      tipo: "busqueda",
      /* Los cuerpos que esta puerta puede tener; el de hoy es `tipo`. */
      cuerpos: null,
      franjas: null,
      contenido: { cofres: [], llaves: [], dracmas: esPremium ? 4 : 2, objetos: [] },
    };
  });

  /* El cuerpo de cada puerta, barajado de su repertorio cada amanecer (R91).
     La visita de un dios no está aquí: es común a todas y la dispara el motor
     al entrar, según la situación. */
  salas.forEach((sala, i) => {
    const cuerpos = CUERPOS_POR_SALA[i] ?? TIPOS;
    sala.cuerpos = [...cuerpos];
    sala.tipo = cuerpos[Math.floor(rd() * cuerpos.length)];
  });

  /* Las pruebas de habilidad traen su tirada hecha: el eco, el orden de los
     discos; la pesada, sus dos bandejas con su cifra. */
  for (const sala of salas) {
    if (sala.tipo === "eco") {
      sala.secuencia = barajar(Array.from({ length: DISCOS_ECO }, (_, i) => i), rd).slice(0, ECOS);
    }
    if (sala.tipo === "peso") sala.rondas = rondasDePeso(sala.id, rd);
  }

  /* Una caja por sala abierta; el resto, a las de pago por turno. */
  for (const i of abiertas) if (mazoCofres.length) salas[i].contenido.cofres.push(mazoCofres.pop());
  let k = 0;
  while (mazoCofres.length) salas[pagos[k++ % pagos.length]].contenido.cofres.push(mazoCofres.pop());

  /* Las llaves, por su cuenta: la de un cofre no duerme con su cofre. Se
     reparten evitando que una sala guarde la llave del cofre que ya tiene. */
  const capacidades = Array(salas.length).fill(0);
  let restantes = mazoLlaves.length;
  for (const i of abiertas) {
    if (restantes > 0) { capacidades[i]++; restantes--; }
  }
  let kk = 0;
  while (restantes > 0) {
    capacidades[pagos[kk % pagos.length]]++;
    kk++;
    restantes--;
  }
  for (const num of mazoLlaves) {
    let elegido = -1;
    for (let i = 0; i < salas.length; i++) {
      if (capacidades[i] <= 0) continue;
      if (salas[i].contenido.cofres.includes(num)) continue;
      elegido = i; break;
    }
    if (elegido === -1) {
      for (let i = 0; i < salas.length; i++) {
        if (capacidades[i] > 0) { elegido = i; break; }
      }
    }
    salas[elegido].contenido.llaves.push(num);
    capacidades[elegido]--;
  }

  /* Los objetos que aún no tiene nadie, en salas distintas. */
  const sitios = barajar(salas.map((_, i) => i), r);
  objetos.slice(0, sitios.length).forEach((objeto, j) => {
    salas[sitios[j]].contenido.objetos.push(objeto);
  });

  /* La balanza se sirve en dos montones desde el reparto del día. */
  for (const sala of salas) {
    if (sala.tipo === "balanza") sala.montones = repartirEnDos(sala.contenido, rd);
  }

  /* El pulso: tres paradas, la franja se estrecha y el centro se sortea. */
  for (const sala of salas) {
    if (sala.tipo !== "pulso") continue;
    sala.franjas = FRANJAS.map((ancho) => ({ centro: 0.2 + rd() * 0.6, ancho }));
  }

  /* Y el contenido de cada sala, repartido en sus cinco escondites (R92). */
  for (const sala of salas) sala.huecos = repartirEnHuecos(sala.contenido, r);

  return { salas, reserva };
}

/* Lo que se ve de una sala desde fuera (R31): nombre, precio de la llave y si
   ya está abierta para todos. Nunca el tipo ni lo que hay dentro. */
export function vistaPublica(sala) {
  return {
    id: sala.id,
    nombre: sala.nombre,
    premium: !!sala.premium,
    coste: sala.coste,
    abierta: !!sala.abierta,
    llaveDe: sala.llaveDe ?? null,
    hilo: !!sala.hilo,
  };
}

/* Lo primero que se lleva quien no puede llevarse todo, en el orden de R27. */
export function primera(contenido) {
  const resto = copia(contenido);
  const botin = botinVacio();

  if (resto.cofres.length) {
    botin.cofres.push(resto.cofres.shift());
    return { botin, resto };
  }
  if (resto.llaves.length) {
    botin.llaves.push(resto.llaves.shift());
    return { botin, resto };
  }
  if (resto.dracmas > 0) {
    botin.dracmas = resto.dracmas;
    resto.dracmas = 0;
    return { botin, resto };
  }
  if (resto.objetos.length) {
    botin.objetos.push(resto.objetos.shift());
  }
  return { botin, resto };
}

/* Lo que se lleva quien no cae la fiera: **la mitad de las piezas, hacia
   abajo** (cinco cosas son dos, cuatro son dos), y siempre lo primero que
   pediría (R27): cajas, llaves, dracmas, objetos. */
export function mitadDe(contenido) {
  const piezas = piezasSueltas(contenido);
  const llevadas = piezas.slice(0, Math.floor(piezas.length / 2));
  const botin = botinVacio();
  for (const pieza of llevadas) {
    if (pieza.cofres.length) botin.cofres.push(pieza.cofres[0]);
    else if (pieza.llaves.length) botin.llaves.push(pieza.llaves[0]);
    else if (pieza.dracmas > 0) botin.dracmas = pieza.dracmas;
    else if (pieza.objetos.length) botin.objetos.push(pieza.objetos[0]);
  }
  return { botin, abiertos: llevadas };
}

/* Cuántas paradas caen dentro de la franja dorada. */
export function verdes(paradas, franjas) {
  if (!Array.isArray(paradas) || !Array.isArray(franjas)) return 0;
  return franjas.reduce((n, franja, i) => {
    const valor = Number(paradas[i]);
    if (!Number.isFinite(valor)) return n;
    return Math.abs(valor - franja.centro) <= franja.ancho / 2 ? n + 1 : n;
  }, 0);
}

/* La puerta (R102). Devuelve el botín, lo que queda en la sala y cómo quedan
   sus cinco escondites, o `null` si falta lo que pide el tipo: el pulso quiere
   sus paradas (R93) y la búsqueda quiere tres huecos (R92).

   `gana` es del tipo, no del contrato: una sala de búsqueda siempre «gana»;
   un pulso, solo con las tres dentro; el padre entrega igual que una búsqueda, y su
   visita se decide fuera, en el motor del día (R106). */
export function entrar(sala, { paradas, elecciones, monton, toques, rondas } = {}) {
  const contenido = copia(sala.contenido);

  /* Modelo de sala «balanza»: no hay escondites que registrar. Se ven los dos
     montones y te llevas uno; el otro se queda para el siguiente. */
  if (sala.tipo === "balanza") {
    const cual = Number(monton);
    if (cual !== 0 && cual !== 1) return null;
    const montones = (sala.montones ?? repartirEnDos(contenido)).map(copiaCubo);
    return {
      tipo: sala.tipo,
      gana: true,
      verdes: null,
      botin: { ...botinVacio(), ...montones[cual] },
      resto: montones[1 - cual],
      huecos: null,
      /* Lo que se ve al abrir: una bolsa por pieza del montón elegido; si no
         había nada, una bolsa vacía. */
      abiertos: (() => {
        const bolsas = piezasSueltas(montones[cual]);
        return (bolsas.length ? bolsas : [cuboVacio()]).map((b) => ({ monton: cual, ...b }));
      })(),
    };
  }

  const huecos = (sala.huecos ?? repartirEnHuecos(contenido)).map(copiaCubo);

  /* El eco: se repite el orden de los discos. Con los cinco del tirón, la sala
     entera; perdido uno, la mitad hacia abajo, igual que el pulso. */
  if (sala.tipo === "eco") {
    if (!Array.isArray(toques)) return null;
    const secuencia = sala.secuencia ?? [];
    let verdes = 0;
    while (verdes < secuencia.length && Number(toques[verdes]) === secuencia[verdes]) verdes++;
    return resultadoReto({ sala, verdes, gana: verdes >= secuencia.length, contenido, huecos });
  }

  /* La Pesada de Zeus: cada ronda cuenta si las piezas cogidas suman justo su
     cifra y ninguna se repite. */
  if (sala.tipo === "peso") {
    const reglas = sala.rondas ?? [];
    if (!Array.isArray(rondas)) return null;
    let verdes = 0;
    for (const [k, regla] of reglas.entries()) {
      const cogidas = Array.isArray(rondas[k]) ? rondas[k].map(Number) : [];
      if (!cogidas.length || new Set(cogidas).size !== cogidas.length) continue;
      if (cogidas.some((i) => !Number.isInteger(i) || i < 0 || i >= regla.piezas.length)) continue;
      if (cogidas.reduce((n, i) => n + regla.piezas[i], 0) === regla.meta) verdes++;
    }
    return resultadoReto({
      sala,
      verdes,
      gana: reglas.length > 0 && verdes === reglas.length,
      contenido,
      huecos,
      meta: reglas.length,
    });
  }

  if (sala.tipo === "pulso") {
    if (!Array.isArray(paradas)) return null;
    const tantos = verdes(paradas, sala.franjas);
    if (tantos >= 3) {
      /* El pulso ganado no elige: se lleva la sala entera, huecos incluidos. */
      const vacios = Array.from({ length: HUECOS }, () => cuboVacio());
      /* La recompensa enseña una pieza por recuadro: cuatro cosas, cuatro
         recuadros; no la sala entera amontonada en uno. */
      const piezas = piezasSueltas(contenido);
      return {
        tipo: sala.tipo,
        gana: true,
        verdes: tantos,
        botin: { ...botinVacio(), ...contenido },
        resto: cuboVacio(),
        huecos: vacios,
        abiertos: piezas.length ? piezas : [{ ...contenido }],
      };
    }
    /* Con una estocada fuera no se cae, pero no se sale de vacío: la mitad de
       lo que hay, hacia abajo, empezando por lo primero (R27). */
    const { botin, abiertos } = mitadDe(contenido);
    return {
      tipo: sala.tipo,
      gana: false,
      verdes: tantos,
      botin,
      resto: contenidoDeHuecos(descontar(huecos, botin)),
      huecos,
      abiertos,
    };
  }

  /* R92: cinco escondites, tres elecciones. Lo que no se coge se queda. */
  const elegidos = elegidosDe(elecciones);
  if (!elegidos) return null;

  const botin = { cofres: [], llaves: [], dracmas: 0, objetos: [] };
  /* El desglose, bolsa a bolsa, para poder abrirlas una a una en la pantalla
     de la recompensa: qué había en cada escondite registrado, aunque el vacío
     también cuenta. */
  const abiertos = [];
  for (const i of elegidos) {
    const hueco = huecos[i];
    abiertos.push({ hueco: i, ...copiaCubo(hueco) });
    botin.cofres.push(...hueco.cofres);
    botin.llaves.push(...hueco.llaves);
    botin.dracmas += hueco.dracmas;
    botin.objetos.push(...hueco.objetos);
    huecos[i] = cuboVacio();
  }

  return {
    tipo: sala.tipo,
    gana: true,
    verdes: null,
    botin: { ...botinVacio(), ...botin },
    resto: contenidoDeHuecos(huecos),
    huecos,
    abiertos,
  };
}

/* R106: el padre se aparece la mitad de las veces, salvo que vaya a buscar al
   que peor va, que entonces se aparece sí o sí en su primera sala del día.
   Nunca más de una aparición al día por esta vía. */
export function aparecePadre({ azar: tirar, forzado = false, yaVisitado = false }) {
  if (yaVisitado) return false;
  if (forzado) return true;
  return tirar() < 0.5;
}

function dracmasDe(salas) {
  return salas.reduce((n, s) => n + s.contenido.dracmas, 0);
}

/* Los dichos del día (R95, R96): frases **verdaderas** y vagas sobre el reparto,
   que es lo que el padre deja y lo que lleva el pergamino. Se calculan del
   reparto, así que nunca mienten; no dicen el tipo de ninguna sala ni lo que
   hay exactamente dentro (R31). */
export function dichosDelDia(salas) {
  const abiertas = salas.filter((s) => !s.premium);
  const premium = salas.filter((s) => s.premium);
  const out = [];

  if (dracmasDe(premium) > dracmasDe(abiertas)) {
    out.push("Las salas con llave dejan más dracmas que las abiertas.");
  }

  const vacias = salas.filter((s) => !s.contenido.cofres.length && !s.contenido.llaves.length);
  if (vacias.length) {
    out.push(
      vacias.length === 1
        ? "Hay una sala donde no queda ni una caja ni una llave."
        : `Hay ${vacias.length} salas donde no queda ni una caja ni una llave.`
    );
  }

  const conCaja = salas.filter((s) => s.contenido.cofres.length);
  const tope = Math.max(0, ...conCaja.map((s) => s.contenido.cofres.length));
  if (tope > 0) out.push(`Ninguna sala guarda más de ${tope} caja${tope === 1 ? "" : "s"}.`);

  const conObjeto = salas.filter((s) => s.contenido.objetos.length);
  if (conObjeto.length) {
    out.push(
      conObjeto.length === 1
        ? "En una sala hay algo que no es caja, ni llave, ni dinero."
        : `En ${conObjeto.length} salas hay algo que no es caja, ni llave, ni dinero.`
    );
  }

  const conLlave = salas.filter((s) => s.contenido.llaves.length);
  if (conLlave.length) {
    out.push(
      conLlave.length === 1
        ? "Solo una sala de hoy tiene una llave suelta."
        : `${conLlave.length} salas de hoy tienen alguna llave suelta.`
    );
  }

  return out;
}
