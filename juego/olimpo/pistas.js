/* Olimpo de los Dioses — los dichos (pistas) de una matriz de Einstein.

   Método canónico (ver `olimpo-reglas.md`, sección 13):

   1. La tabla ya existe: se genera antes, en `matriz.js`.
   2. De la tabla se extraen todas las frases verdaderas posibles.
   3. Se eligen las que más cierran el cuadro, con un solver de propagación.
   4. Se comprueba que la tabla queda **única** y que perder un cofre no la
      rompe. Cuántas pistas hacen falta no se decide a mano: sale de aquí.

   Familias de pista, las cuatro del original:
     · igualdad  — dos valores comparten altar («a Zeus le pertenece el Rayo»)
     · posición  — un valor está en un altar concreto
     · adyacencia— dos valores ocupan altares contiguos
     · orden     — uno está justo a la derecha del otro

   Cada pista es verdadera por construcción. La mentira solo aparece cuando un
   jugador la cuenta (auditoría). */

import { ALTARES, articuloDe } from "./matriz.js";

const BIT = [1, 2, 4, 8, 16];
const LLENO = 31;

const pop = (m) =>
  (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1) + ((m >> 4) & 1);

const tiene = (m, col) => (m & BIT[col - 1]) !== 0;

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

/* ── Nombres, para que las frases se lean ───────────────────────────────── */

function nombreItem(cat, valor) {
  if (cat === "dios") return valor;
  if (cat === "vigilia") return `la vigilia ${valor}`;
  return `${articuloDe(cat, valor)} ${valor}`;
}

function sujeto(cat, valor) {
  const n = nombreItem(cat, valor);
  return n[0].toUpperCase() + n.slice(1);
}

/* Unos objetos van en plural («las Sandalias aladas»), y el verbo tiene que
   concordar: «le pertenecen», no «le pertenece». */
const plural = (nombre) => nombre.startsWith("los ") || nombre.startsWith("las ");

/* Todas las pistas hablan de un **poseedor**, como el original («el sueco tiene
   un perro», «el dueño de la casa verde toma café»). El dios se nombra; los
   demás valores se presentan por lo que hace su dueño. */
const verboDe = (cat) => (cat === "poder" ? "domina" : cat === "objeto" ? "lleva" : "tiene");

const quien = (cat, valor) =>
  cat === "dios" ? valor : `quien ${verboDe(cat)} ${nombreItem(cat, valor)}`;

const Quien = (cat, valor) => {
  const frase = quien(cat, valor);
  return frase[0].toUpperCase() + frase.slice(1);
};

/* «de Zeus», «del Rayo», «de la vigilia Prima». */
function deItem(cat, valor) {
  const n = nombreItem(cat, valor);
  if (n.startsWith("el ")) return `del ${n.slice(3)}`;
  if (n.startsWith("la ")) return `de la ${n.slice(3)}`;
  if (n.startsWith("los ")) return `de los ${n.slice(4)}`;
  if (n.startsWith("las ")) return `de las ${n.slice(4)}`;
  return `de ${n}`;
}

export function textoDe(p) {
  const { tipo } = p;
  if (tipo === "pos") return `${Quien(p.a.cat, p.a.valor)} ocupa el altar ${ALTARES[p.col - 1]}.`;

  if (tipo === "neg") return `${Quien(p.a.cat, p.a.valor)} no ocupa el altar ${ALTARES[p.col - 1]}.`;

  if (tipo === "neq") {
    const dios = p.a.cat === "dios" ? p.a : p.b.cat === "dios" ? p.b : null;
    const otro = dios === p.a ? p.b : p.a;
    if (dios) {
      const suyo = nombreItem(otro.cat, otro.valor);
      if (otro.cat === "objeto") return `A ${dios.valor} no le ${plural(suyo) ? "pertenecen" : "pertenece"} ${suyo}.`;
      if (otro.cat === "criatura") return `A ${dios.valor} no le acompaña ${suyo}.`;
      if (otro.cat === "vigilia") return `A ${dios.valor} no le toca ${suyo}.`;
      return `${dios.valor} no domina ${suyo}.`;
    }
    return `${Quien(p.a.cat, p.a.valor)} no comparte altar con ${quien(p.b.cat, p.b.valor)}.`;
  }

  if (tipo === "eq") {
    const dios = p.a.cat === "dios" ? p.a : p.b.cat === "dios" ? p.b : null;
    const otro = dios === p.a ? p.b : p.a;
    if (dios) {
      const suyo = nombreItem(otro.cat, otro.valor);
      if (otro.cat === "objeto") return `A ${dios.valor} le ${plural(suyo) ? "pertenecen" : "pertenece"} ${suyo}.`;
      if (otro.cat === "criatura") return `A ${dios.valor} le acompaña ${suyo}.`;
      if (otro.cat === "vigilia") return `A ${dios.valor} le toca ${suyo}.`;
      return `${dios.valor} domina ${suyo}.`;
    }
    return `${Quien(p.a.cat, p.a.valor)} ${verboDe(p.b.cat)} ${nombreItem(p.b.cat, p.b.valor)}.`;
  }

  /* Vecindad y orden se dicen sin la palabra altar: «está al lado», «está a la
     izquierda». El tablero es una sola fila de cinco altares, así que no hay
     dónde confundirse, y la frase queda como la del original. */
  if (tipo === "adj") {
    return `${Quien(p.a.cat, p.a.valor)} está al lado de ${quien(p.b.cat, p.b.valor)}.`;
  }

  if (tipo === "izq") {
    /* El mismo hecho se puede contar desde cualquiera de los dos lados: «A está
       a la izquierda de B» o «B está a la derecha de A». Se alterna por pista. */
    if (p.id % 2 === 1) {
      return `${Quien(p.b.cat, p.b.valor)} está a la derecha de ${quien(p.a.cat, p.a.valor)}.`;
    }
    return `${Quien(p.a.cat, p.a.valor)} está a la izquierda de ${quien(p.b.cat, p.b.valor)}.`;
  }

  if (tipo === "der") {
    if (p.id % 2 === 1) {
      return `${Quien(p.b.cat, p.b.valor)} está justo a la izquierda de ${quien(p.a.cat, p.a.valor)}.`;
    }
    return `${Quien(p.a.cat, p.a.valor)} está justo a la derecha de ${quien(p.b.cat, p.b.valor)}.`;
  }

  if (tipo === "dist") {
    const n = ["", "un", "dos", "tres", "cuatro"][p.dist] ?? String(p.dist);
    return `${Quien(p.a.cat, p.a.valor)} está ${n} altares a la derecha de ${quien(p.b.cat, p.b.valor)}.`;
  }

  /* orden: a está justo a la derecha de b */
  return `${sujeto(p.a.cat, p.a.valor)} está justo a la derecha ${deItem(p.b.cat, p.b.valor)}.`;
}

/* ── El sitio donde se resuelve: 25 casillas ────────────────────────────── */

function construir(matriz, regaladas = []) {
  const items = [];
  const idx = {};
  const categorias = [];
  const porCategoria = {};

  for (const cat of matriz.categorias) {
    idx[cat.clave] = {};
    porCategoria[cat.clave] = [];
    categorias.push(cat.clave);
    for (const valor of cat.valores) {
      idx[cat.clave][valor] = items.length;
      porCategoria[cat.clave].push(items.length);
      items.push({ cat: cat.clave, valor });
    }
  }
  /* Una categoría «regalada» viene ya resuelta: sus valores se saben desde el
     principio (por ejemplo, la fila de vigilias, que es el horario del hotel).
     Quita grados de libertad y por tanto pistas. */
  const base = new Int32Array(items.length);
  base.fill(LLENO);
  for (const cat of regaladas) {
    for (const valor of idx[cat] ? Object.keys(idx[cat]) : []) {
      base[idx[cat][valor]] = BIT[matriz.posiciones[cat][valor] - 1];
    }
  }

  return { items, idx, categorias, porCategoria, base };
}

/* ── Propagación: quita columnas imposibles hasta que no quede nada que
      quitar. Es lo que hace que el generador sea rápido y que una tabla con
      todos los dominios de una sola columna sea, por construcción, única. ── */

/* Relaciones de posición: al lado (adj), justo a la derecha (der), en algún
   altar a la izquierda (izq) y a tanta distancia (dist). Devuelven si la casilla
   sigue siendo posible mirando el dominio del otro. */
function valeA(p, col, domB) {
  if (p.tipo === "adj") return (col > 1 && tiene(domB, col - 1)) || (col < 5 && tiene(domB, col + 1));
  if (p.tipo === "der") return col > 1 && tiene(domB, col - 1);
  if (p.tipo === "izq") return (domB & ~((1 << col) - 1)) !== 0;
  if (p.tipo === "dist") return col - p.dist >= 1 && tiene(domB, col - p.dist);
  return false;
}

function valeB(p, col, domA) {
  if (p.tipo === "adj") return (col > 1 && tiene(domA, col - 1)) || (col < 5 && tiene(domA, col + 1));
  if (p.tipo === "der") return col < 5 && tiene(domA, col + 1);
  if (p.tipo === "izq") return (domA & ((1 << (col - 1)) - 1)) !== 0;
  if (p.tipo === "dist") return col + p.dist <= 5 && tiene(domA, col + p.dist);
  return false;
}

function propagar(S, dom, pistas) {
  let cambio = true;
  while (cambio) {
    cambio = false;

    for (const p of pistas) {
      const ia = S.idx[p.a.cat][p.a.valor];

      if (p.tipo === "pos") {
        const m = BIT[p.col - 1];
        if (dom[ia] !== m) {
          dom[ia] &= m;
          if (!dom[ia]) return false;
          cambio = true;
        }
        continue;
      }

      if (p.tipo === "neg") {
        const m = LLENO & ~BIT[p.col - 1];
        if (dom[ia] & ~m) {
          dom[ia] &= m;
          if (!dom[ia]) return false;
          cambio = true;
        }
        continue;
      }

      const ib = S.idx[p.b.cat][p.b.valor];

      /* «No comparten altar»: si uno ya está clavado, el otro no puede ir ahí. */
      if (p.tipo === "neq") {
        if (pop(dom[ia]) === 1) {
          if (dom[ib] & dom[ia]) {
            dom[ib] &= ~dom[ia];
            if (!dom[ib]) return false;
            cambio = true;
          }
        }
        if (pop(dom[ib]) === 1) {
          if (dom[ia] & dom[ib]) {
            dom[ia] &= ~dom[ib];
            if (!dom[ia]) return false;
            cambio = true;
          }
        }
        continue;
      }

      if (p.tipo === "eq") {
        const m = dom[ia] & dom[ib];
        if (m !== dom[ia] || m !== dom[ib]) {
          if (!m) return false;
          dom[ia] = m;
          dom[ib] = m;
          cambio = true;
        }
        continue;
      }

      let na = 0;
      let nb = 0;
      for (let col = 1; col <= 5; col++) {
        if (tiene(dom[ia], col) && valeA(p, col, dom[ib])) na |= BIT[col - 1];
        if (tiene(dom[ib], col) && valeB(p, col, dom[ia])) nb |= BIT[col - 1];
      }
      if (na !== dom[ia] || nb !== dom[ib]) {
        if (!na || !nb) return false;
        dom[ia] = na;
        dom[ib] = nb;
        cambio = true;
      }
    }

    /* Cada categoría reparte sus cinco valores entre los cinco altares. */
    for (const cat of S.categorias) {
      const ids = S.porCategoria[cat];
      for (const i of ids) {
        if (pop(dom[i]) !== 1) continue;
        for (const j of ids) {
          if (j === i) continue;
          if (dom[j] & dom[i]) {
            dom[j] &= ~dom[i];
            if (!dom[j]) return false;
            cambio = true;
          }
        }
      }
      for (let col = 1; col <= 5; col++) {
        let unico = -1;
        let cuantos = 0;
        for (const i of ids) {
          if (tiene(dom[i], col)) {
            unico = i;
            cuantos++;
          }
        }
        if (!cuantos) return false;
        if (cuantos === 1 && pop(dom[unico]) > 1) {
          dom[unico] = BIT[col - 1];
          cambio = true;
        }
      }
    }
  }
  return true;
}

function anchura(dom) {
  let total = 0;
  for (let i = 0; i < dom.length; i++) total += pop(dom[i]);
  return total;
}

function dominiosVacios(S) {
  return S.base.slice();
}

export function resolver(matriz, pistas, limite = 2) {
  return resolverCon(construir(matriz), pistas, limite);
}

function resolverCon(S, pistas, limite = 2) {
  const salida = [];

  const buscar = (dom) => {
    const copia = dom.slice();
    if (!propagar(S, copia, pistas)) return;
    let elegido = -1;
    let menor = 6;
    for (let i = 0; i < copia.length; i++) {
      const n = pop(copia[i]);
      if (n > 1 && n < menor) {
        elegido = i;
        menor = n;
      }
    }
    if (elegido === -1) {
      salida.push(tablaDe(S, copia));
      return;
    }
    for (let col = 1; col <= 5; col++) {
      if (!tiene(copia[elegido], col)) continue;
      const rama = copia.slice();
      rama[elegido] = BIT[col - 1];
      buscar(rama);
      if (salida.length >= limite) return;
    }
  };

  buscar(dominiosVacios(S));
  return salida;
}

function tablaDe(S, dom) {
  const filas = {};
  for (let i = 0; i < S.items.length; i++) {
    const { cat, valor } = S.items[i];
    if (!filas[cat]) filas[cat] = {};
    filas[cat][valor] = Math.log2(dom[i]) + 1;
  }
  return filas;
}

/* ── Todas las frases verdaderas de la tabla ────────────────────────────── */

export function candidatas(matriz) {
  const pos = matriz.posiciones;
  const salida = [];
  let id = 0;
  const push = (p) => salida.push({ id: id++, ...p });

  for (const cat of matriz.categorias) {
    for (const valor of cat.valores) {
      push({ tipo: "pos", a: { cat: cat.clave, valor }, col: pos[cat.clave][valor] });
    }
  }

  const claves = matriz.categorias.map((c) => c.clave);
  for (let i = 0; i < claves.length; i++) {
    for (let j = i + 1; j < claves.length; j++) {
      const ca = claves[i];
      const cb = claves[j];
      for (const va of matriz.categorias[i].valores) {
        for (const vb of matriz.categorias[j].valores) {
          const pa = pos[ca][va];
          const pb = pos[cb][vb];
          const a = { cat: ca, valor: va };
          const b = { cat: cb, valor: vb };
          if (pa === pb) {
            push({ tipo: "eq", a, b });
          } else {
            push({ tipo: "izq", a: pa < pb ? a : b, b: pa < pb ? b : a });
            if (Math.abs(pa - pb) === 1) {
              push({ tipo: "adj", a, b });
              push(pa > pb ? { tipo: "der", a, b } : { tipo: "der", a: b, b: a });
            } else {
              push(pa > pb ? { tipo: "dist", a, b, dist: pa - pb } : { tipo: "dist", a: b, b: a, dist: pb - pa });
            }
          }
        }
      }
    }
  }

  for (const cat of matriz.categorias) {
    const vals = cat.valores;
    for (let i = 0; i < vals.length; i++) {
      for (let j = i + 1; j < vals.length; j++) {
        const pa = pos[cat.clave][vals[i]];
        const pb = pos[cat.clave][vals[j]];
        const a = { cat: cat.clave, valor: vals[i] };
        const b = { cat: cat.clave, valor: vals[j] };
        push({ tipo: "izq", a: pa < pb ? a : b, b: pa < pb ? b : a });
        if (Math.abs(pa - pb) === 1) {
          push({ tipo: "adj", a, b });
          push(pa > pb ? { tipo: "der", a, b } : { tipo: "der", a: b, b: a });
        } else {
          push(pa > pb ? { tipo: "dist", a, b, dist: pa - pb } : { tipo: "dist", a: b, b: a, dist: pb - pa });
        }
      }
    }
  }

  return salida;
}

/* ── Elegir las pistas ──────────────────────────────────────────────────── */

function mencionaDios(pista, dios) {
  return (
    (pista.a.cat === "dios" && pista.a.valor === dios) ||
    (pista.b?.cat === "dios" && pista.b.valor === dios)
  );
}

/* La tabla queda cerrada por propagación (todos los dominios de una columna)
   o, si la propagación no llega, porque el solver no encuentra más que una. */
function cierra(S, pistas) {
  const dom = dominiosVacios(S);
  if (!propagar(S, dom, pistas)) return false;
  if (anchura(dom) === 25) return true;
  return resolverCon(S, pistas, 2).length === 1;
}

/* ── Diagnóstico del «camino» ────────────────────────────────────────────

   Un puzle se sigue como un camino cuando cada paso sale de lo que el jugador
   ya tiene: propagar basta y no hay que suponer nada. Si en algún punto hay que
   probar «¿y si estuviera aquí?», el jugador se topa con una pared y el puzle
   se vive como azar. Esto lo mide. */

export function cascada(matriz, pistas) {
  const S = construir(matriz);
  const dom = dominiosVacios(S);
  if (!propagar(S, dom, pistas)) return { completa: false, suposiciones: -1 };
  if (anchura(dom) === 25) return { completa: true, suposiciones: 0 };
  return { completa: false, suposiciones: suponer(S, dom, pistas) ?? -1 };
}

/* Primera rama que llega al final, contando las casillas que hay que suponer. */
function suponer(S, dom, pistas) {
  let elegida = -1;
  let menor = 6;
  for (let i = 0; i < dom.length; i++) {
    const n = pop(dom[i]);
    if (n > 1 && n < menor) {
      elegida = i;
      menor = n;
    }
  }
  if (elegida < 0) return 0;
  for (let col = 1; col <= 5; col++) {
    if (!tiene(dom[elegida], col)) continue;
    const rama = dom.slice();
    rama[elegida] = BIT[col - 1];
    if (!propagar(S, rama, pistas)) continue;
    const resto = suponer(S, rama, pistas);
    if (resto !== null) return 1 + resto;
  }
  return null;
}

/* ¿Aguanta la tabla si se pierde una pista cualquiera? Y si se pierden dos. */
export function comprobar(matriz, pistas, opciones = {}) {
  const S = construir(matriz, opciones.regaladas ?? []);
  let una = true;
  let dos = true;
  for (let i = 0; i < pistas.length && (una || dos); i++) {
    const sinUna = pistas.filter((_, k) => k !== i);
    if (una && !cierra(S, sinUna)) una = false;
    if (dos) {
      for (let j = i + 1; j < pistas.length; j++) {
        if (!cierra(S, pistas.filter((_, k) => k !== i && k !== j))) {
          dos = false;
          break;
        }
      }
    }
  }
  return { unica: cierra(S, pistas), unaPerdida: una, dosPerdidas: dos };
}

/* El paso que hace el canon: partir de todas las frases verdaderas (que por
   fuerza cierran la tabla, porque describen la tabla entera) y quitar una a
   una mientras la tabla siga cerrada. Lo que sobrevive no es un mínimo
   matemático, pero sí un juego sin pistas de relleno. El orden de quitado se
   baraja con la semilla, así que dos partidas no reciben las mismas frases. */
/* Quita bloques enteros, no pistas sueltas. Quitar de una en una deja mínimos
   locales llenos de relleno (un puzle de 24 pistas cuando el original se
   resuelve con 15); yendo de bloques grandes a pequeños se puede saltar de
   mínimo y llegar a lo que de verdad hace falta. */
function quitarEnBloques(S, conjunto, bloque) {
  let actual = conjunto;
  let i = 0;
  while (i < actual.length) {
    const resto = actual.slice(0, i).concat(actual.slice(i + bloque));
    if (resto.length >= 1 && cierra(S, resto)) {
      actual = resto; /* no se avanza: el hueco lo ocupa el bloque siguiente */
    } else {
      i += bloque;
    }
  }
  return actual;
}

/* Quitar solo no baja de cierto punto: el conjunto se queda en un mínimo local
   con pistas que se sostienen entre ellas. El intercambio rompe eso: se sacan
   dos y se prueba a meter una distinta. Si la tabla sigue cerrada, el puzle
   adelgaza sin perder nada. */
function intercambiar(S, todas, r, conjunto, intentos = 500) {
  let actual = conjunto;
  for (let n = 0; n < intentos && actual.length > 1; n++) {
    const i = Math.floor(r() * actual.length);
    const j = Math.floor(r() * actual.length);
    if (i === j) continue;
    const dentro = new Set(actual.map((p) => p.id));
    const fuera = todas.filter((p) => !dentro.has(p.id));
    if (!fuera.length) break;
    const entra = fuera[Math.floor(r() * fuera.length)];
    const prueba = actual.filter((_, k) => k !== i && k !== j);
    prueba.push(entra);
    if (cierra(S, prueba)) actual = prueba;
  }
  return actual;
}

/* Perfil de pistas, copiado del Einstein original (R68 revisada). Allí la
   columna vertebral es la **igualdad** —«el británico vive en la casa roja»—:
   pega dos categorías y no habla de posiciones, y por eso el jugador va
   cerrando puertas en vez de encadenar piezas. La adyacencia da vecindad, la
   posición pone un par de clavos, y **«justo a la derecha» aparece como mucho
   una vez**: en el original no aparece ninguna. */
const TOPES = { der: 1, neg: 2, neq: 2 };

function cuentaFamilias(lista) {
  const cuenta = {};
  for (const p of lista) cuenta[p.tipo] = (cuenta[p.tipo] ?? 0) + 1;
  return cuenta;
}

function topeDe(tipo, total) {
  if (tipo in TOPES) return TOPES[tipo];
  if (tipo === "eq") return Infinity; /* la columna vertebral no se limita */
  if (tipo === "adj" || tipo === "izq") return Math.max(2, Math.round(total * 0.25));
  if (tipo === "dist") return Math.max(1, Math.round(total * 0.15));
  /* Clavos: **dos como mucho**, como el original («el del centro» y «el noruego
     en la primera»). Más de dos y el puzle se hace a base de decir quién está
     dónde, que es la parte fácil y la que se repite. */
  return 2;
}

/* La familia que se pasa de su tope, si hay alguna. */
function familiaCargada(lista) {
  const cuenta = cuentaFamilias(lista);
  let peor = null;
  for (const [tipo, n] of Object.entries(cuenta)) {
    const exceso = n - topeDe(tipo, lista.length);
    if (exceso > 0 && (!peor || exceso > peor.exceso)) peor = { tipo, n, exceso };
  }
  return peor;
}

/* La igualdad tiene además **suelo**: si se deja libre, el minimizador prefiere
   las relaciones de posición —que aprietan más— y el puzle pierde al dueño que
   lo protagoniza («el sueco tiene un perro»). El original es más de la mitad
   igualdad. */
const SUELO_EQ = 0.45;

function familiaEscasa(lista) {
  const n = cuentaFamilias(lista).eq ?? 0;
  const objetivo = Math.ceil(lista.length * SUELO_EQ);
  return n < objetivo ? { n, objetivo } : null;
}

/* Cambia pistas de la familia cargada por pistas de otras familias, y cambia
   posición por igualdad cuando la igualdad se queda corta. No busca el mínimo:
   busca que el puzle suene a Einstein. Si no encuentra cambio que siga cerrando
   la tabla, se queda como está (mejor un puzle cerrado que uno roto). */
function equilibrar(S, todas, r, conjunto, intentos = 40) {
  const dioses = S.items.filter((i) => i.cat === "dios").map((i) => i.valor);
  let actual = conjunto;
  for (let n = 0; n < intentos; n++) {
    const cargada = familiaCargada(actual);
    const escasa = cargada ? null : familiaEscasa(actual);
    if (!cargada && !escasa) break;
    const dentro = new Set(actual.map((p) => p.id));
    /* Si sobra una familia, se cambia por otra; si falta igualdad, se cambia
       cualquier otra cosa por igualdad. */
    const sobran = cargada ? actual.filter((p) => p.tipo === cargada.tipo) : actual.filter((p) => p.tipo !== "eq");
    const entran = cargada
      ? todas.filter((p) => p.tipo !== cargada.tipo && !dentro.has(p.id))
      : todas.filter((p) => p.tipo === "eq" && !dentro.has(p.id));
    const sospechosas = barajar(sobran, r);
    const candidatas = barajar(entran, r);
    let cambiado = false;
    for (const quitar of sospechosas) {
      const base = actual.filter((p) => p.id !== quitar.id);
      if (!cargada && cierra(S, base) && diosesCubiertos(base, dioses, 1)) {
        actual = base; /* quitar sin meter: sigue cerrado y ya no es de la familia */
        cambiado = true;
        break;
      }
      for (const meter of candidatas) {
        const prueba = [...base, meter];
        if (cierra(S, prueba) && diosesCubiertos(prueba, dioses, 1)) {
          actual = prueba;
          cambiado = true;
          break;
        }
      }
      if (cambiado) break;
    }
    if (!cambiado) break;
  }
  return actual;
}

/* R21: toda partida lleva al menos un clavo absoluto («ocupa el altar III»),
   para que siempre haya por dónde arrancar. */
function anclar(S, todas, r, conjunto) {
  if (conjunto.some((p) => p.tipo === "pos")) return conjunto;
  const ancla = barajar(todas.filter((p) => p.tipo === "pos"), r).find((p) =>
    cierra(S, [...conjunto, p])
  );
  return ancla ? [...conjunto, ancla] : conjunto;
}

/* R12: cada dios aparece al menos `porDios` veces. Es una decisión de juego, no
   del puzle: cada aparición forzada es una pista más. */
function cubrirDioses(S, todas, r, conjunto, porDios) {
  let pistas = conjunto;
  const cuenta = (dios) => pistas.filter((p) => mencionaDios(p, dios)).length;
  for (const dios of todas.length ? diosesDe(todas) : []) {
    while (cuenta(dios) < porDios) {
      const extra = barajar(todas, r).find(
        (p) => !pistas.some((q) => q.id === p.id) && mencionaDios(p, dios)
      );
      if (!extra) break;
      pistas = [...pistas, extra];
      if (!cierra(S, pistas)) {
        pistas = pistas.filter((q) => q.id !== extra.id);
        break;
      }
    }
  }
  return pistas;
}

/* Los dioses que aparecen en el repertorio de pistas, en su orden. */
function diosesDe(todas) {
  const vistos = [];
  for (const p of todas) {
    if (p.tipo === "pos") continue;
    for (const lado of [p.a, p.b]) {
      if (lado?.cat === "dios" && !vistos.includes(lado.valor)) vistos.push(lado.valor);
    }
  }
  return vistos;
}

/* ── Negativas (R22) ─────────────────────────────────────────────────────

   Una negativa tacha y no coloca, así que no vale como relleno: solo entra si
   hace el trabajo de una positiva. Se prueba a **sustituir** una pista del
   cuadro por una negativa sobre esos mismos valores, y solo se queda si el
   cuadro sigue resolviéndose en cascada. Nunca se añade una negativa de más. */

function negativasDe(p, matriz) {
  const pos = matriz.posiciones;
  const salida = [];
  for (const lado of [p.a, p.b]) {
    if (!lado) continue;
    const real = pos[lado.cat][lado.valor];
    for (let col = 1; col <= 5; col++) if (col !== real) salida.push({ tipo: "neg", a: lado, col });
  }
  /* Solo entre categorías distintas: dos valores de la misma categoría nunca
     comparten altar, así que ahí la negativa no diría nada. */
  if (p.b && p.a.cat !== p.b.cat && pos[p.a.cat][p.a.valor] !== pos[p.b.cat][p.b.valor]) {
    salida.push({ tipo: "neq", a: p.a, b: p.b });
  }
  return salida;
}

/* R12 sigue mandando: una sustitución no puede dejar a un dios sin ninguna
   pista. */
function diosesCubiertos(pistas, dioses, minimo) {
  for (const dios of dioses) {
    let n = 0;
    for (const p of pistas) if (mencionaDios(p, dios)) n++;
    if (n < minimo) return false;
  }
  return true;
}

/* Una negativa de casilla y una de pareja como mucho: las de casilla también
   hablan de altares, y el puzle no puede convertirse en un recuento de quién
   está dónde. */
function meterNegativas(S, matriz, r, conjunto, queda = { neg: 1, neq: 1 }, porDios = 1) {
  const dioses = (matriz.categorias.find((c) => c.clave === "dios") ?? { valores: [] }).valores;
  const presupuesto = { ...queda };
  let actual = conjunto;
  for (let i = 0; i < conjunto.length; i++) {
    if (!presupuesto.neg && !presupuesto.neq) break;
    for (const neg of barajar(negativasDe(conjunto[i], matriz), r)) {
      if (!presupuesto[neg.tipo]) continue;
      const prueba = actual.map((p, k) => (k === i ? { ...neg, id: p.id } : p));
      if (!diosesCubiertos(prueba, dioses, porDios)) continue;
      const dom = dominiosVacios(S);
      if (propagar(S, dom, prueba) && anchura(dom) === 25) {
        actual = prueba;
        presupuesto[neg.tipo]--;
        break;
      }
    }
  }
  return actual;
}

function minimizar(S, todas, r, pasadas = 6) {
  let mejor = null;
  for (let pasada = 0; pasada < pasadas; pasada++) {
    /* Orden de quita por familias: primero lo que menos pesa en el original y al
       final lo que más. Así el mínimo se forma con la igualdad y la adyacencia
       dentro —«el sueco tiene un perro», «vive junto a»— en vez de tirarlas en
       cuanto puede. El sort es estable: dentro de cada familia sigue el azar. */
    const peso = (p) => (p.tipo === "eq" ? 2 : p.tipo === "adj" ? 1 : 0);
    let conjunto = barajar(todas, r).sort((a, b) => peso(a) - peso(b));
    for (const bloque of [24, 12, 6, 3, 2, 1]) {
      conjunto = quitarEnBloques(S, conjunto, bloque);
    }
    if (!mejor || conjunto.length < mejor.length) mejor = conjunto;
  }
  return intercambiar(S, todas, r, mejor);
}

export function generarPistas(matriz, opciones = {}) {
  const r = azar(matriz.semilla * 7919 + 13);
  const S = construir(matriz, opciones.regaladas ?? []);
  /* Perfil Einstein (R68): igualdad, adyacencia y posición. «Justo a la
     derecha» queda fuera del repertorio: con una sola que entre, la cascada de
     fábrica se hunde (medido: del 45 % al 8 %) y preparar la mesa pasa de 200 ms
     a 2 s. El original tampoco la usa nunca. */
  const familias = opciones.familias ?? ["eq", "adj", "pos", "izq", "dist", "der"];
  const todas = candidatas(matriz).filter((p) => !familias || familias.includes(p.tipo));

  if (!cierra(S, todas)) return { pistas: null, motivo: "la tabla no se cierra ni con todo" };

  let pistas = minimizar(S, todas, r);

  /* R21 (clavo absoluto), R68 (tope por familia) y R12 (una aparición por
     dios). El orden importa: se ancla, se equilibra, se cubre y se vuelve a
     equilibrar, porque cubrir dioses puede meter pistas de la familia cargada. */
  const porDios = opciones.porDios ?? 1;
  pistas = anclar(S, todas, r, pistas);
  pistas = equilibrar(S, todas, r, pistas);
  pistas = cubrirDioses(S, todas, r, pistas, porDios);
  pistas = equilibrar(S, todas, r, pistas);
  /* R22: como mucho una negativa de casilla y una de pareja por cuadro. */
  pistas = meterNegativas(S, matriz, r, pistas, opciones.negativas, porDios);

  const margen = comprobar(matriz, pistas, opciones);
  return {
    pistas: pistas.map((p, i) => ({ ...p, numero: i + 1, texto: textoDe(p) })),
    margen,
  };
}
