/* Olimpo de los Dioses — motor del juego.

   Este archivo es la única verdad de la partida: la plataforma guarda `estado`
   tal cual tras cada jugada y de ahí salen `publica` y `vista`. No hay estado
   en el módulo.

   El día entero está en pie (R86): amanecer con el reparto completo, compra de
   llaves de sala, búsqueda por turnos, abrir cofres sin gastar turno y estante
   de la cabaña. Las salas viven en `olimpo/salas.js` y el motor solo las abre.

   Lo que falta, y se enchufa aquí sin tocar la plataforma:

     · Sala del Dios (R32–R38): pista compartida + escondite.
     · Noche (R108–R110): el monstruo ya entra en el campamento; falta el
       ladrón humano con las Manos (R40, R42–R44).
     · Sala Final (R57–R61): presentar la tabla entera. Mientras no exista, la
       partida no se acaba sola (R60: no hay número fijo de jornadas); solo
       termina si la mesa se queda con un jugador.

   R80: por ahora la insignia no cuenta para salir. La puerta del Olimpo mira
   solo la tabla; ahora no se comprueba el farol. */

import { DIOSES } from "./olimpo/matriz.js";
import { azarDe, barajar, hermanosDe, sortearLinajes } from "./olimpo/linaje.js";
import { cuadroParaEstado, nuevaSemilla, prepararCuadro } from "./olimpo/partida.js";
import { CASETAS, nombreCaseta, plano as planoCampamento, saquear, sortearNoche, azar } from "./olimpo/noche.js";
import {
  ELECCIONES,
  HUECOS,
  OBJETOS,
  NOMBRE_OBJETO,
  botinVacio,
  entrar as entrarEnSala,
  repartir,
  vistaPublica,
} from "./olimpo/salas.js";

/* R87: se empieza con 3 dracmas. No hay ingreso fijo al amanecer (R30): el
   dinero sale de las salas, y quien no entra no cobra. */
export const DRACMAS_INICIALES = 3;

/* Cada forja cuesta 2 dracmas. */
export const COSTE_FORJA = 2;

/* R29, R82: cada jugador entra en **dos** salas por día —la que elige y la que
   deja apuntada— y no en más. Con doce puertas, la gracia es elegir cuáles. */
export const SALAS_POR_DIA = 2;

/* R116: la casa paga en salas. Llevando la insignia de tu padre abres **dos**
   salas al día; de farol, **una**. La ventaja va con la insignia puesta, no con
   el linaje: en cuanto te cambias, ese mismo día ya solo tienes una. */
export function salasDelDia(estado, jugadorId) {
  const linaje = estado.linaje?.[jugadorId];
  const farol = estado.farol?.[jugadorId] ?? linaje;
  /* R116: de farol no hay segunda sala. */
  const base = farol && farol !== linaje ? 1 : SALAS_POR_DIA;
  const bonus = estado.jugadores?.[jugadorId]?.bonusSalas ?? 0;
  return base + bonus;
}

/* Los veinte nombres con los que un semidiós puede esconder el suyo —diez de
   chico y diez de chica—: la mesa ve el nombre griego, nunca el de la cuenta.
   Se elige al empezar el día y el que ya lleva otro desaparece de la lista. */
export const NOMBRES_CHICOS = [
  "Perseo",
  "Teseo",
  "Heracles",
  "Aquiles",
  "Orfeo",
  "Jasón",
  "Ulises",
  "Belerofonte",
  "Dédalo",
  "Hipólito",
];
export const NOMBRES_CHICAS = [
  "Atalanta",
  "Casandra",
  "Helena",
  "Penélope",
  "Andrómeda",
  "Antígona",
  "Electra",
  "Medea",
  "Ariadna",
  "Ifigenia",
];
export const NOMBRES_GRIEGOS = [...NOMBRES_CHICOS, ...NOMBRES_CHICAS];
const GENERO_NOMBRE = Object.fromEntries([
  ...NOMBRES_CHICOS.map((n) => [n, "chico"]),
  ...NOMBRES_CHICAS.map((n) => [n, "chica"]),
]);

/* Las seis secciones del esquema, tal y como las ve el tablero. */
export const SECCIONES = [
  { clave: "inicio", titulo: "Linaje e insignias", estado: "listo" },
  { clave: "dia", titulo: "Día: salas y dracmas", estado: "listo" },
  { clave: "sala", titulo: "Sala del Dios", estado: "pendiente" },
  { clave: "noche", titulo: "Noche y Manos", estado: "pendiente" },
  { clave: "auditoria", titulo: "Auditoría 5x5", estado: "listo" },
  { clave: "final", titulo: "Validación", estado: "pendiente" },
];

/* Azar del servidor para las tiradas que no dependen de la semilla del cuadro
   (la aparición del padre, por ejemplo). Nunca se guarda: el resultado sí. */
function tirar() {
  const azar = globalThis.crypto?.getRandomValues;
  if (azar) {
    const caja = new Uint32Array(1);
    azar.call(globalThis.crypto, caja);
    return caja[0] / 4294967296;
  }
  return Math.random();
}

function jugadorNuevo() {
  return {
    dracmas: DRACMAS_INICIALES,
    /* R83: la bolsa es lo que llevas encima y lo único robable de noche. */
    bolsa: { cofres: [], llaves: [], objetos: [] },
    /* El estante de la cabaña es seguro: lo que amanece en tu poder va ahí. */
    estante: { cofres: [], llaves: [], objetos: [] },
    /* Llaves de sala compradas hoy (R87). Se gastan al abrir su sala. */
    llavesSala: [],
    /* Cofres abiertos: es tu cuaderno y el marcador de lo que sabes. */
    abiertos: [],
    /* Cofres y llaves ya abiertos: se apartan a usados y sirven para forjar. */
    usados: { cofres: [], llaves: [] },
    usadosSeparados: true,
    cuaderno: [],
    /* Reto de pulso pendiente: { sala, franjas } (R93, R94). */
    reto: null,
    /* Saqueo pendiente: { sala }. La búsqueda se elige después de entrar
       (R92): cinco escondites, tres elecciones. */
    saqueo: null,
    /* Balanza pendiente: { sala }. Dentro está la elección de montón. */
    balanza: null,
    /* Eco pendiente: { sala, secuencia }: el orden de los discos a repetir. */
    eco: null,
    /* Pesada pendiente: { sala, rondas }: las dos bandejas con su cifra. */
    peso: null,
    entroHoy: false,
    /* R29: cuántas salas ha abierto hoy (dos como mucho). */
    entradas: 0,
    /* Las salas en las que ya has entrado hoy: ninguna se repite. */
    visitadas: [],
    /* Todas las salas en las que has entrado en la partida (para el tick). */
    visitadasSiempre: [],
    /* Caseta del campamento donde duerme esta noche (R41). Se elige en secreto,
       salvo si vas de farol: esa se dice a la vista (R122). */
    escondite: null,
    /* R117: a quién roba esta noche el farsante. Elige personas de su sala y de
       cada una se lleva una cosa; se vacía al amanecer. */
    robo: [],
    /* Lo que pasó la última noche, solo para sus ojos (R109, R110). */
    noche: null,
    /* Última sala en la que ha entrado hoy, solo para el tablero. */
    sala: null,
    /* Regalo de la fogata verde pendiente de recoger (en su casa). */
    regaloVerde: null,
    /* Regalo de la fogata azul pendiente de recoger (una sala más mañana). */
    regaloAzul: null,
    /* Día en que recogió el último regalo de fogata verde. */
    ultimoRegaloRecogidoDia: 0,
    /* Avisos privados: lo que te ha pasado, día a día. */
    avisos: [],
    /* Sospechas guardadas y aciertos contra el linaje real. */
    sospechas: {},
    aciertosSospechas: 0,
    sospechasDia: 0,
    /* Día en que se tocó la insignia de cada semidiós: una por día. */
    sospechasHechas: {},
    recompensaSospechasDia: 0,
    augurioSospechasDia: 0,
    /* Premios que aún no se han enseñado al empezar el turno. */
    recompensasPendientes: [],
    /* Lo que se ha ganado hoy y por qué (se enseña al empezar el turno). */
    recompensasHoy: [],
    /* Premios ganados hoy que se entregan mañana (cofre, llave, augurio). */
    recompensasManana: [],
    /* Motivos de las salas extra de hoy y de mañana. */
    bonusSalasMotivos: [],
    bonusSalasMotivosManana: [],
    /* Los premios de semidioses se dan una sola vez en la partida. */
    premioSalaSospechas: false,
    premioSalaSospechasDia: 0,
    /* Veredictos de acusaciones que aún no se han enseñado al jugador. */
    veredictosPendientes: [],
    /* Cristal Revelador: a quién ha mirado y qué linaje real ha visto. */
    cristalVisto: null,
    /* Antorcha encendida en el panteón: una sala más para el día siguiente. */
    bonusSalasManana: 0,
    /* Caseta falsa del Velo de Nix: donde pareces dormir esta noche. */
    casetaFalsa: null,
    /* Escudo de la Égida: esta noche no te roba nadie. */
    escudoNoche: false,
    /* Daga de Célix: para al primero que venga a robarte y le quitas un objeto. */
    dagaNoche: false,
    /* Máscara y Espejo armados en la sala actual. */
    mascaraArmada: false,
    mascaraSala: null,
    espejoArmado: false,
    espejoSala: null,
    /* Balanza: acusación directa gratis preparada. */
    acusacionDirectaGratis: false,
  };
}

/* El orden del día rota: cada jornada empieza a elegir uno más adelante, así
   que quien va primero hoy va último mañana (R24). */
function ordenDelDia(estado) {
  const n = estado.orden.length;
  return Array.from({ length: n }, (_, k) => estado.orden[(estado.inicio + k) % n]);
}

/* Modo taller: mientras se construyen las salas no hay turnos ni noche. Cualquiera
   puede entrar cuando quiera y, al cerrar sus dos salas, amanece al instante para
   volver a empezar. Es solo para hacer las salas de dos en dos; cuando estén las
   doce, se pone en false y vuelven las reglas de turno y de noche. */
let MODO_TALLER = false;

/* Reloj del motor para la recta final (se puede fijar en las pruebas). */
let AHORA = () => Date.now();
const MS_FALLO_RECTA = 120000;

/* A quién le toca elegir sala. La plataforma ve `turno() → null` para que
   cualquiera pueda abrir un cofre fuera de turno (R84); este es el turno
   interno del día, el que se publica en `publica.turno`. */
function turnoDia(estado) {
  if (estado.final) return null;
  if (estado.fase !== "dia") return null;
  return ordenDelDia(estado).find((id) => !estado.hechos.includes(id)) ?? null;
}

function todosFaroles(estado) {
  return estado.orden.every((id) => !!estado.farol[id]);
}

/* R117: el farsante roba como mucho a dos personas por noche (una o dos, según
   quién haya en su sala). De cada una se lleva una cosa. */
const ROBO_MAXIMO = 2;

/* El farsante (R117): lleva encendida una insignia que no es la de su padre. */
function esFarsante(estado, jugadorId) {
  const farol = estado.farol?.[jugadorId] ?? null;
  return !!farol && farol !== estado.linaje?.[jugadorId];
}

/* Los que están sentados en su sala esa noche: los que llevan su misma
   insignia. De ellos roba el farsante, uno por uno (R117). */
function enSuSala(estado, jugadorId) {
  const farol = estado.farol?.[jugadorId] ?? null;
  if (!farol) return [];
  return estado.orden.filter(
    (otro) => otro !== jugadorId && estado.farol?.[otro] === farol
  );
}

/* La caseta que cuenta de noche: el Velo de Nix pone una falsa, para que quien
   va a robarte entre en otra caseta y no te encuentre. */
function casetaNoche(estado, id) {
  const yo = estado.jugadores?.[id];
  return yo?.casetaFalsa ?? yo?.escondite ?? null;
}

/* Objetos: se buscan en la bolsa y en el estante; se gastan al usarlos. */
function tieneObjeto(jugador, clave) {
  if (!jugador || !clave) return false;
  const hay = (lista) => (lista ?? []).some((o) => (o?.clave ?? o) === clave);
  return hay(jugador.bolsa?.objetos) || hay(jugador.estante?.objetos);
}

function quitarObjeto(jugador, clave) {
  for (const caja of [jugador?.bolsa, jugador?.estante]) {
    const arr = caja?.objetos;
    if (!Array.isArray(arr)) continue;
    const i = arr.findIndex((o) => (o?.clave ?? o) === clave);
    if (i >= 0) {
      arr.splice(i, 1);
      return true;
    }
  }
  return false;
}

/* R121: de momento **la insignia no se cambia**. La que enciendes en el reparto
   (R78) es la que llevas toda la partida; falta decidir la condición. Cuando se
   cierre, basta con poner el flag en true y vuelve la comprobación por día.
   R80: la insignia no cuenta para salir. Si vuelve la comprobación, se hace en
   `salidaOlimpo`, antes de mirar los altares. */
const CAMBIO_INSIGNIA = false;
/* Lo que cuesta el cambio opcional de insignia (no el de la fogata roja). */
const COSTE_CAMBIO_INSIGNIA = 5;

function puedeCambiarFarol(estado, jugadorId) {
  const yo = estado.jugadores[jugadorId];
  if (estado.final) return { puede: false, motivo: "la partida ha terminado" };
  if (estado.jugadores[jugadorId]?.cambioInsigniaPendiente) return { puede: false, motivo: "ya elegiste insignia" };
  const obligado = (estado.fogataRojaObligados ?? []).includes(jugadorId);
  if (obligado) return { puede: true, motivo: null };
  if (estado.cambios[jugadorId] === estado.dia) {
    return { puede: false, motivo: "ya has cambiado de insignia hoy" };
  }
  /* Con 5 dracmas (o más) se permite cambiar de insignia de forma opcional. */
  if ((yo?.dracmas ?? 0) >= COSTE_CAMBIO_INSIGNIA) return { puede: true, motivo: null };
  if (!CAMBIO_INSIGNIA) return { puede: false, motivo: "la insignia no se cambia" };
  return { puede: true, motivo: null };
}

function nombreDe(estado, id) {
  return estado.apodos?.[id] ?? estado.nombres?.[id] ?? "alguien";
}

/* Las casas que juegan: los dioses con al menos un hijo en la mesa. La
   insignia de una casa vacía no lleva a ninguna sala del dios, así que no se
   ofrece ni al repartir faroles ni al cambiarlo. */
function diosesEnMesa(estado) {
  const presentes = new Set(Object.values(estado.linaje ?? {}));
  return DIOSES.filter((d) => presentes.has(d));
}

/* Cambio opcional de insignia (cuesta COSTE_CAMBIO_INSIGNIA dracmas). El
   obligado por fogata roja no pasa por aquí: su cambio es gratis y lo arma
   `legales`. */
function accionesCambioInsignia(estado, jugadorId) {
  const lista = [];
  const obligado = (estado.fogataRojaObligados ?? []).includes(jugadorId);
  if (obligado || !puedeCambiarFarol(estado, jugadorId).puede) return lista;
  for (const dios of diosesEnMesa(estado)) {
    if (dios === estado.farol[jugadorId]) continue;
    lista.push({ tipo: "cambiar_farol", dios, texto: `Cambiar el farol a ${dios} · ${COSTE_CAMBIO_INSIGNIA} dracmas` });
  }
  return lista;
}

/* Cada persona llega sentada con un nombre griego libre: la mesa no ve el de
   la cuenta y dos jugadores no comparten nombre. Los bots se llaman como son. */
function repartirApodos(estado) {
  estado.apodos ??= {};
  const usados = new Set(Object.values(estado.apodos).filter(Boolean));
  const libres = NOMBRES_GRIEGOS.filter((n) => !usados.has(n));
  for (let i = libres.length - 1; i > 0; i--) {
    const j = Math.floor(tirar() * (i + 1));
    [libres[i], libres[j]] = [libres[j], libres[i]];
  }
  for (const id of estado.orden) {
    if (estado.apodos[id]) continue;
    const nombre = libres.shift();
    if (nombre) estado.apodos[id] = nombre;
  }
}

function nombreSala(estado, id) {
  return estado.salas.find((s) => s.id === id)?.nombre ?? "una sala";
}

/* Objetos que aún no tiene nadie: hay una sola copia de cada uno por partida
   (R48), así que solo vuelven al reparto los que nadie ha recogido. */
/* R104: el botín tiene seis formas, pero los objetos todavía no están metidos
   en el juego. Mientras no lo estén no se reparten: una bolsa con un objeto
   sin definir salía como un hueco de más en la recompensa. Se enciende a true
   el día que el catálogo esté cerrado. */
const OBJETOS_EN_JUEGO = true;

function objetosLibres(estado) {
  if (!OBJETOS_EN_JUEGO) return [];
  /* Cada día se reparten 6 de los 10 objetos, al azar, aunque alguien los tenga. */
  const r = azar(((Number(estado?.cuadro?.semilla) || 1) ^ ((Number(estado?.dia) || 1) * 0x9e3779b1)) >>> 0);
  const baraja = barajar([...OBJETOS], r);
  return baraja.slice(0, 6);
}

/* El reparto del amanecer (R112, R81, R88) y el reset del día. */
function nuevoDia(estado, eventos = []) {
  const { salas } = repartir({
    semilla: estado.cuadro.semilla,
    dia: estado.dia,
    cofres: estado.cuadro.cofres,
    llaves: estado.cuadro.llaves,
    objetos: objetosLibres(estado),
  });

  estado.salas = salas;
  estado.hechos = [];
  estado.acusaciones = [];
  /* Los veredictos viejos que nadie cerró se descartan al segundo amanecer. */
  for (const id of estado.orden) {
    const yo = estado.jugadores[id];
    if (yo?.veredictosPendientes?.length) {
      yo.veredictosPendientes = yo.veredictosPendientes.filter((v) => v.dia >= estado.dia - 1);
    }
  }

  /* Fogata: los días 1 y 2 son siempre amarilla (dos días de tranquilidad al
     principio). Desde el día 3 se reparte una bolsa de 5 bolas (dos
     amarillas, una roja, una verde y una azul): se barajan las casas y la
     bolsa, y cada casa recibe una bola hasta agotar casas o bolas. Así cada
     casa mantiene el 40 % amarilla y el 20 % de cada color con cualquier
     número de casas, y nunca hay dos fogatas del mismo color el mismo día.
     La roja necesita dos días de descanso en la misma casa: si salió en el
     día d, no puede volver hasta el día d + 3. Amarilla no va en ninguna
     lista. */
  const diosesMesaFog = diosesEnMesa(estado);
  const fogatasRoja = [];
  const fogatasAzul = [];
  const fogatasVerde = [];
  estado.fogatasRojaUltimoDia ??= {};
  if (estado.dia >= 3) {
    const mezclar = (lista) =>
      lista
        .map((v) => [Math.random(), v])
        .sort((a, b) => a[0] - b[0])
        .map(([, v]) => v);
    const casas = mezclar(diosesMesaFog);
    const bolsa = mezclar(["roja", "verde", "azul", "amarilla", "amarilla"]);
    const n = Math.min(casas.length, bolsa.length);
    const colorDe = bolsa.slice(0, n);
    /* La roja solo puede ir a una casa que no esté en descanso. */
    const puedeRoja = (d) => !((estado.fogatasRojaUltimoDia[d] ?? 0) >= estado.dia - 2);
    const iRoja = colorDe.indexOf("roja");
    if (iRoja >= 0 && !puedeRoja(casas[iRoja])) {
      const j = casas.slice(0, n).findIndex((d, k) => k !== iRoja && puedeRoja(d));
      if (j >= 0) {
        colorDe[iRoja] = colorDe[j];
        colorDe[j] = "roja";
      } else {
        colorDe[iRoja] = bolsa.slice(n).find((c) => c !== "roja") ?? "amarilla";
      }
    }
    casas.slice(0, n).forEach((dios, i) => {
      const color = colorDe[i];
      if (color === "roja") {
        fogatasRoja.push(dios);
        estado.fogatasRojaUltimoDia[dios] = estado.dia;
      } else if (color === "verde") {
        fogatasVerde.push(dios);
      } else if (color === "azul") {
        fogatasAzul.push(dios);
      }
    });
  }
  estado.fogatasRoja = fogatasRoja;
  estado.fogatasAzul = fogatasAzul;
  estado.fogatasVerde = fogatasVerde;
  /* Derivados (compatibilidad). */
  estado.fogataRoja = fogatasRoja.length > 0;
  estado.fogataAzul = fogatasAzul.length > 0;
  estado.fogataVerde = fogatasVerde.length > 0;
  estado.fogataAzulDios = fogatasAzul.length ? fogatasAzul[0] : null;
  estado.fogataAzulCaseta = null;

  /* La revelación de la fogata roja se renueva cada día. */
  estado.fogataRojaRevelado = null;
  estado.fogatasRojaRevelado = {};
  estado.fogataRojaObligados = [];

  /* Fogata roja del día: se anuncia al empezar el día y obliga a los que
     llevan la insignia de esa casa a elegir otro farol (efectivo al amanecer
     siguiente). */
  const rojasDia = estado.fogatasRoja ?? [];
  if (rojasDia.length) {
    estado.fogataRojaObligados = estado.orden.filter((id) =>
      rojasDia.includes(estado.farol?.[id] ?? estado.linaje?.[id] ?? null)
    );
    estado.farolAjenoObligatorio = estado.fogataRojaObligados.length > 0;
    for (const dios of rojasDia) {
      apuntarPanteon(estado, dios, "fogata", `Fogata roja en la casa de ${dios}: sus hijos deben cambiar de insignia.`);
      eventos.push({ tipo: "fogataRoja", texto: `Fogata roja en la casa de ${dios}: sus hijos deben cambiar de insignia mañana.` });
    }
  } else {
    estado.farolAjenoObligatorio = false;
  }
  for (const dios of estado.fogatasAzul ?? []) {
    apuntarPanteon(estado, dios, "fogata", `Fogata azul en la casa de ${dios}: sus hijos ganan una sala extra mañana.`);
    eventos.push({ tipo: "fogataAzul", texto: `Fogata azul en la sala de ${dios}: los hijos de esa casa ganan una sala extra mañana.` });
  }

  /* Fogata azul: el regalo (una sala más para mañana) se concede al amanecer
     a los hijos de las casas con fogata azul y se recoge tocando su slot. Lo
     que no se recoge ese día se pierde. */
  for (const id of estado.orden) {
    const yo = estado.jugadores[id];
    if (!yo) continue;
    const insignia = estado.farol?.[id] ?? estado.linaje?.[id] ?? null;
    const diosAzul = (estado.fogatasAzul ?? []).find((d) => String(d).toLowerCase() === String(insignia ?? "").toLowerCase());
    yo.regaloAzul = insignia && diosAzul ? { dios: insignia } : null;
  }

  /* Crónica del panteón: quién está en cada casa al empezar el día. */
  for (const dios of diosesMesaFog) {
    const gente = estado.orden.filter((id) => (estado.farol?.[id] ?? null) === dios).map((id) => nombreDe(estado, id));
    if (gente.length) apuntarPanteon(estado, dios, "sala", `En la casa de ${dios}: ${gente.join(", ")}.`);
  }

  /* Fogata verde: el regalo se concede al amanecer a los hijos de las casas
     con fogata verde, y se recoge en la Sala (casa), no en las salas de pruebas. */
  const verdesVistas = new Set();
  for (const id of estado.orden) {
    const yo = estado.jugadores[id];
    /* Una acusación por día y por jugador. */
    if (yo) {
      yo.acusacion = null;
      yo.acusacionDia = null;
    }
    if (!yo || yo.regaloVerde) continue;
    /* Tras recoger un regalo, no se concede otro hasta que pase al menos un
       día: evita que el mismo jugador vuelva a ver el regalo al día siguiente. */
    if ((yo.ultimoRegaloRecogidoDia ?? 0) > 0 && estado.dia - yo.ultimoRegaloRecogidoDia < 2) continue;
    const insignia = estado.farol?.[id] ?? estado.linaje?.[id] ?? null;
    if (!insignia || !(estado.fogatasVerde ?? []).includes(insignia)) continue;
    /* El regalo es una llave o una caja que la persona que lo vea no tenga. */
    const clases = ["cofre", "llave"];
    const info = clases.map((c) => {
      const campo = c === "cofre" ? "cofres" : "llaves";
      const tenidos = new Set([...(yo.bolsa?.[campo] ?? []), ...(yo.estante?.[campo] ?? [])]);
      const faltante = Array.from({ length: 10 }, (_, i) => i + 1).find((n) => !tenidos.has(n));
      return { clase: c, campo, faltante };
    });
    const candidatos = info.filter((x) => x.faltante);
    let elegido;
    if (candidatos.length === 0) {
      elegido = info[Math.floor(Math.random() * info.length)];
      elegido.faltante = Math.floor(Math.random() * 10) + 1;
    } else if (candidatos.length === 1) {
      elegido = candidatos[0];
    } else {
      elegido = Math.random() < 0.5 ? candidatos[0] : candidatos[1];
    }
    const clase = elegido.clase;
    const campo = elegido.campo;
    let faltante = elegido.faltante;
    yo.regaloVerde = { clase, numero: faltante, dios: insignia };
    if (!verdesVistas.has(insignia)) {
      verdesVistas.add(insignia);
      apuntarPanteon(estado, insignia, "fogata", `Fogata verde en la casa de ${insignia}: hay un regalo en el altar.`);
    }
  }

  /* A partir del día 5, cada dos días, el que menos augurios tenga recibe la
     visita de su padre real en una de sus salas y un augurio. */
  if (estado.dia >= 5 && estado.dia % 2 === 1) {
    let elegido = null;
    let minAug = Infinity;
    for (const id of estado.orden) {
      const yo = estado.jugadores[id];
      /* Solo los fieles (farol === linaje) pueden recibir la visita del padre. */
      if (esFarsante(estado, id)) continue;
      const aug = (yo.cuaderno ?? []).length;
      if (aug < minAug) { minAug = aug; elegido = id; }
    }
    if (elegido) {
      estado.jugadores[elegido].padreVisitaPendiente = true;
    }
  }

  /* La crónica guarda todos los días: el cliente la agrupa por jornada. */
  if ((estado.cronica?.length ?? 0) > 400) estado.cronica = estado.cronica.slice(-400);

  /* R81: lo que se llevó la noche vuelve a la mesa al amanecer. Cajas, llaves
     y objetos vuelven por su cuenta (siguen en el cuadro o ya no los tiene
     nadie); los dracmas robados se reparten entre las salas del día. */
  if (estado.mesa?.dracmas > 0) {
    const desde = (Number(estado.dia) || 1) % salas.length;
    for (let i = 0; i < estado.mesa.dracmas; i++) salas[(desde + i) % salas.length].contenido.dracmas += 1;
    estado.mesa.dracmas = 0;
  }

  for (const id of estado.orden) {
    const yo = estado.jugadores[id];
    yo.entroHoy = false;
    yo.entradas = 0;
    yo.visitadas = [];
    yo.reto = null;
    yo.saqueo = null;
    yo.balanza = null;
    yo.eco = null;
    yo.peso = null;
    yo.llavesSala = [];
    yo.sala = null;
    /* Las salas extra ganadas ayer valen hoy. */
    yo.bonusSalas = yo.bonusSalasManana ?? 0;
    yo.bonusSalasManana = 0;
    yo.bonusSalasMotivos = [...(yo.bonusSalasMotivosManana ?? [])];
    yo.bonusSalasMotivosManana = [];
    /* Lo ganado ayer se entrega hoy, con el motivo para enseñarlo al empezar
       el turno. */
    yo.recompensasHoy = [];
    for (const motivo of yo.bonusSalasMotivos) {
      yo.recompensasHoy.push({ tipo: "sala", motivo });
    }
    for (const r of yo.recompensasManana ?? []) {
      if (r.tipo === "cofre" || r.tipo === "llave") {
        const campo = r.tipo === "cofre" ? "cofres" : "llaves";
        const ya = [...(yo.estante?.[campo] ?? []), ...(yo.bolsa?.[campo] ?? [])].includes(r.numero);
        if (!ya) yo.estante[campo].push(r.numero);
        yo.recompensasHoy.push({ ...r });
      } else if (r.tipo === "augurio") {
        if (!yo.cuaderno.some((p) => p.numero === r.numero)) {
          yo.cuaderno.push({ numero: r.numero, texto: r.texto, origen: "recompensas" });
        }
        yo.recompensasHoy.push({ ...r });
      } else if (r.tipo === "sala") {
        yo.bonusSalas += 1;
        yo.bonusSalasMotivos.push(r.motivo ?? "recompensa");
        yo.recompensasHoy.push({ ...r });
      }
    }
    yo.recompensasManana = [];
    /* El Velo de Nix dura una noche. */
    yo.casetaFalsa = null;
    yo.veloArmado = false;
  }
}

/* Cierra la jornada y abre la noche. La bolsa **no** pasa al estante todavía:
   la noche entra antes en el campamento y lo que se lleve sale de la bolsa
   (R83, R110). El traslado al estante es cosa del amanecer (R86). */
function cerrarDia(estado, eventos) {
  /* En el taller no hay noche: se pasa directo al día siguiente. */
  if (MODO_TALLER) {
    estado.hechos = [];
    amanecer(estado, eventos);
    return;
  }

  estado.fase = "escondite";
  for (const id of estado.orden) {
    estado.jugadores[id].escondite = null;
    estado.jugadores[id].robo = [];
    estado.jugadores[id].casetaFalsa = null;
    estado.jugadores[id].veloArmado = false;
  }

  eventos.push({
    tipo: "noche",
    texto: "Cae la noche: cada semidiós elige su caseta del campamento.",
  });
}

/* La noche (R108–R110). El campamento es otro sitio, con su plano cuadrado
   (R41): el monstruo entra en dos o tres casetas sorteadas **sin reemplazo** y
   sin mirar dónde duerme nadie. En cada una agarra una cosa de cada bolsa, la
   primera según R27, y sigue. El estante de la cabaña no se toca (R83). */
/* Daga de Célix: la primera persona que intenta robarte esa noche no te roba y
   tú le quitas un objeto de su bolsa. Las siguientes te roban normal. */
function dagaParaRobo(estado, victimaId, ladronId, eventos) {
  const victima = estado.jugadores[victimaId];
  const ladron = estado.jugadores[ladronId];
  if (!victima?.dagaNoche || !ladron) return false;
  victima.dagaNoche = false;
  const botin = { cofres: [], llaves: [], dracmas: 0, objetos: [] };
  const arr = ladron.bolsa?.objetos;
  const obj = Array.isArray(arr) && arr.length ? arr.shift() : null;
  if (obj != null) {
    victima.bolsa.objetos.push(obj);
    botin.objetos.push(obj);
    if (ladron.noche?.robado) ladron.noche.robado.objetos.push(obj);
    if (victima.noche?.robadoA) victima.noche.robadoA.push({ id: ladronId, nombre: nombreDe(estado, ladronId), robado: botin });
    const nombreObj = NOMBRE_OBJETO[obj] ?? obj;
    avisar(estado, victimaId, `Tu Daga de Célix ha parado el robo de esta noche: le quitas ${nombreObj}.`);
    avisar(estado, ladronId, `Tu intento de robo a ${nombreDe(estado, victimaId)} ha fallado: la Daga de Célix te quita ${nombreObj}.`);
    eventos.push({ tipo: "robo", texto: `La Daga de Célix para un robo esta noche.`, a: victimaId });
  } else {
    avisar(estado, victimaId, "Tu Daga de Célix ha parado el robo de esta noche.");
    avisar(estado, ladronId, `Tu intento de robo a ${nombreDe(estado, victimaId)} ha fallado: la Daga de Célix te ha parado.`);
    eventos.push({ tipo: "robo", texto: `La Daga de Célix para un robo esta noche.`, a: victimaId });
  }
  return true;
}

function resolverNoche(estado, eventos) {
  /* R123: o sale el monstruo o hay quien roba entre los semidioses, nunca las dos
     cosas la misma noche. Si algún farsante ha marcado a alguien, la noche es
     suya y el monstruo no entra. */
  const hayLadrones = estado.orden.some(
    (id) =>
      (esFarsante(estado, id) || estado.jugadores[id].roboPermitido) &&
      estado.jugadores[id].robo?.length
  );
  console.log("[OLIMPO] resolverNoche dia", estado.dia, "hayLadrones", hayLadrones, "escondites", JSON.stringify(Object.fromEntries(estado.orden.map((id) => [id, estado.jugadores[id].escondite]))), "velo", JSON.stringify(Object.fromEntries(estado.orden.map((id) => [id, estado.jugadores[id].casetaFalsa]))));
  /* El monstruo se ha quitado del juego: nunca sale. Si no hay ladrones, la
     noche es tranquila. */
  const monstruo = null;
  const visitaSet = new Set();
  console.log("[OLIMPO] resolverNoche monstruo", monstruo, "visita", JSON.stringify([...visitaSet]));
  /* Todos los que roban esa noche (farsantes o con guantes): su insignia
     se anima saliendo de su casa. */
  const ladronesNoche = estado.orden.filter(
    (id) => estado.jugadores[id].robo?.length
  ).length;
  /* Casetas que visita cada ladrón (las de las personas que ha marcado), para
     que la animación del amanecer enseñe dónde entró de verdad. */
  const ladronesDetalle = estado.orden
    .filter((id) => estado.jugadores[id].robo?.length)
    .map((id) => ({
      linaje: estado.farol?.[id] ?? estado.linaje?.[id] ?? null,
      casetas: [...new Set((estado.jugadores[id].robo ?? []).map((v) => casetaNoche(estado, v)).filter(Boolean))],
    }));
  /* Insignias que se llevaban al empezar la noche: la animación del amanecer
     enseña las de anoche, no las ya cambiadas de hoy. */
  const insigniasNoche = Object.fromEntries(
    estado.orden.map((id) => [id, estado.farol?.[id] ?? estado.linaje?.[id] ?? null])
  );
  estado.noche = {
    dia: estado.dia,
    monstruo,
    visita: [],
    insignias: insigniasNoche,
    ladrones: ladronesNoche,
    /* Insignias de todos los que roban esa noche. */
    ladronLinajes: estado.orden
      .filter((id) => estado.jugadores[id].robo?.length)
      .map((id) => estado.farol?.[id] ?? estado.linaje?.[id] ?? null)
      .filter(Boolean),
    ladronesDetalle,
    /* Tras la noche se revela dónde durmió cada uno. */
    escondites: Object.fromEntries(
      estado.orden.map((id) => [id, casetaNoche(estado, id)])
    ),
  };
  estado.mesa ??= { dracmas: 0 };

  for (const id of estado.orden) {
    const yo = estado.jugadores[id];
    yo.noche = {
      dia: estado.dia,
      monstruo,
      visita: [],
      ladrones: ladronesNoche,
      ladronLinajes: estado.orden
        .filter((id) => estado.jugadores[id].robo?.length)
        .map((id) => estado.farol?.[id] ?? estado.linaje?.[id] ?? null)
        .filter(Boolean),
      ladronesDetalle,
      insignias: insigniasNoche,
      enTuCaseta: false,
      /* La bolsa tal y como estaba al empezar la noche: la pantalla del
         amanecer la enseña entera y marca lo que se han llevado. */
      antes: {
        cofres: [...yo.bolsa.cofres],
        llaves: [...yo.bolsa.llaves],
        objetos: [...yo.bolsa.objetos],
        dracmas: yo.dracmas,
      },
      robado: botinVacio(),
      /* R117: lo que te llevaste tú del farsante, persona a persona. */
      robadoA: [],
    };
    if (!visitaSet.has(casetaNoche(estado, id))) continue;

    yo.noche.enTuCaseta = true;
    if (yo.escudoNoche) {
      avisar(estado, id, "El Escudo de la Égida te ha protegido: esta noche no te ha robado nadie.");
      continue;
    }
    const { robado, bolsa, dracmas } = saquear(yo);
    yo.bolsa = bolsa;
    yo.dracmas = dracmas;
    yo.noche.robado = robado;
    console.log("[OLIMPO] monstruo roba a", id, "caseta", casetaNoche(estado, id), "robado", JSON.stringify(robado));

    /* R81: lo que se llevan vuelve a la mesa al amanecer. Cajas, llaves y
       objetos vuelven solos; los dracmas se guardan aquí y el reparto los
       devuelve a las salas. */
    estado.mesa.dracmas += robado.dracmas;

    if (robado.cofres.length || robado.llaves.length || robado.dracmas || robado.objetos.length) {
      eventos.push({
        tipo: "robo",
        texto: `${nombreDe(estado, id)} se despierta con la bolsa revuelta.`,
        a: id,
      });
    }
  }

  /* R117: el farsante roba esa noche. De cada persona que ha elegido se lleva
     una cosa, la primera según R27 (el molde del monstruo, R110). El robado
     amanece con la bolsa revuelta y no sabe quién fue. */
  for (const id of estado.orden) {
    const ladron = estado.jugadores[id];
    if (!esFarsante(estado, id)) continue;
    if (!ladron.robo?.length) continue;
    console.log("[OLIMPO] farsante", id, "roba a casetas", JSON.stringify([...new Set((ladron.robo ?? []).map((v) => casetaNoche(estado, v)))]));
    /* Las víctimas marcadas indican las casetas a visitar: se roba a todos
       los que duerman en esas casetas, menos al farsante. */
    const casetasMarcadas = new Set(
      (ladron.robo ?? [])
        .map((v) => casetaNoche(estado, v))
        .filter(Boolean)
    );
    casetasMarcadas.forEach((c) => visitaSet.add(c));
    const victimas = estado.orden.filter((o) => {
      if (o === id) return false;
      const suyo = estado.jugadores[o];
      /* El Velo de Nix protege: su dueño nunca es robado. */
      if (!suyo || suyo.casetaFalsa) return false;
      return casetasMarcadas.has(casetaNoche(estado, o));
    });
    /* Sin duplicados. */
    const vistas = new Set();
    const unicas = victimas.filter((v) => (vistas.has(v) ? false : (vistas.add(v), true)));
    if (!unicas.length) continue;
    for (const victima of unicas) {
      const suyo = estado.jugadores[victima];
      if (!suyo || victima === id) continue;
      suyo.noche.enTuCaseta = true;
      if (suyo.escudoNoche) {
        avisar(estado, victima, "El Escudo de la Égida te ha protegido: esta noche no te ha robado nadie.");
        continue;
      }
      if (dagaParaRobo(estado, victima, id, eventos)) continue;
      const { robado, bolsa, dracmas } = saquear(suyo);
      suyo.bolsa = bolsa;
      suyo.dracmas = dracmas;
      ladron.bolsa.cofres.push(...robado.cofres);
      ladron.bolsa.llaves.push(...robado.llaves);
      ladron.bolsa.objetos.push(...robado.objetos);
      ladron.dracmas += robado.dracmas;
      /* Lo que te quitan se apunta también en tu resumen de la noche, para que
         la pantalla del amanecer pueda tachar la pieza en la bolsa. */
      suyo.noche.robado.cofres.push(...robado.cofres);
      suyo.noche.robado.llaves.push(...robado.llaves);
      suyo.noche.robado.objetos.push(...robado.objetos);
      suyo.noche.robado.dracmas += robado.dracmas;
      console.log("[OLIMPO] robo a", victima, "por", id, "caseta", casetaNoche(estado, victima), "robado", JSON.stringify(robado));
      ladron.noche.robadoA.push({ id: victima, nombre: nombreDe(estado, victima), robado });
      if (robado.cofres.length || robado.llaves.length || robado.dracmas || robado.objetos.length) {
        eventos.push({
          tipo: "robo",
          texto: `${nombreDe(estado, victima)} se despierta con la bolsa revuelta.`,
          a: victima,
        });
      }
    }
  }

  /* R47: las Manos de ladrón roban por caseta, igual que el farsante: marcar
     a una persona marca la caseta donde duerme, y se roba a todos los que
     duermen en esa caseta (menos al propio ladrón). */
  for (const id of estado.orden) {
    const ladron = estado.jugadores[id];
    if (!ladron?.roboPermitido || esFarsante(estado, id)) continue;
    if (!ladron.robo?.length) continue;
    console.log("[OLIMPO] manos", id, "roba a casetas", JSON.stringify([...new Set((ladron.robo ?? []).map((v) => casetaNoche(estado, v)))]));
    const casetasMarcadas = new Set(
      (ladron.robo ?? [])
        .map((v) => casetaNoche(estado, v))
        .filter(Boolean)
    );
    casetasMarcadas.forEach((c) => visitaSet.add(c));
    const victimas = estado.orden.filter((o) => {
      if (o === id) return false;
      const suyo = estado.jugadores[o];
      /* El Velo de Nix protege: su dueño nunca es robado. */
      if (!suyo || suyo.casetaFalsa) return false;
      return casetasMarcadas.has(casetaNoche(estado, o));
    });
    const vistas = new Set();
    const unicas = victimas.filter((v) => (vistas.has(v) ? false : (vistas.add(v), true)));
    if (!unicas.length) continue;
    for (const victima of unicas) {
      const suyo = estado.jugadores[victima];
      if (!suyo || victima === id) continue;
      suyo.noche.enTuCaseta = true;
      if (suyo.escudoNoche) {
        avisar(estado, victima, "El Escudo de la Égida te ha protegido: esta noche no te ha robado nadie.");
        continue;
      }
      if (dagaParaRobo(estado, victima, id, eventos)) continue;
      const { robado, bolsa, dracmas } = saquear(suyo);
      suyo.bolsa = bolsa;
      suyo.dracmas = dracmas;
      ladron.bolsa.cofres.push(...robado.cofres);
      ladron.bolsa.llaves.push(...robado.llaves);
      ladron.bolsa.objetos.push(...robado.objetos);
      ladron.dracmas += robado.dracmas;
      suyo.noche.robado.cofres.push(...robado.cofres);
      suyo.noche.robado.llaves.push(...robado.llaves);
      suyo.noche.robado.objetos.push(...robado.objetos);
      suyo.noche.robado.dracmas += robado.dracmas;
      console.log("[OLIMPO] manos roba a", victima, "por", id, "caseta", casetaNoche(estado, victima), "robado", JSON.stringify(robado));
      ladron.noche.robadoA.push({ id: victima, nombre: nombreDe(estado, victima), robado });
      if (robado.cofres.length || robado.llaves.length || robado.dracmas || robado.objetos.length) {
        eventos.push({
          tipo: "robo",
          texto: `${nombreDe(estado, victima)} se despierta con la bolsa revuelta.`,
          a: victima,
        });
      }
    }
  }

  /* Actualiza la lista de casetas visitadas (robadas) para la animación. */
  const visitaFinal = [...visitaSet];
  estado.noche.visita = visitaFinal;
  for (const id of estado.orden) {
    if (estado.jugadores[id]?.noche) estado.jugadores[id].noche.visita = [...visitaFinal];
  }

  if (hayLadrones) {
    eventos.push({
      tipo: "noche",
      texto: `La noche es de los ladrones: roban en las casetas donde duermen acompañados.`,
    });
  } else if (monstruo) {
    eventos.push({
      tipo: "noche",
      texto: `${monstruo} recorre el campamento y empuja ${visitaFinal.length === 1 ? "una puerta" : `${visitaFinal.length} puertas`}: ${visitaFinal.map((c) => nombreCaseta(c)).join(" y ")}.`,
    });
  } else {
    eventos.push({
      tipo: "noche",
      texto: "La noche ha sido tranquila: no ha pasado nadie.",
    });
  }
}

/* El amanecer (R86): lo que sobrevivió la noche pasa al estante y se rehace el
   reparto del día siguiente. */
function amanecer(estado, eventos) {
  /* Los avisos son de un día: al amanecer se borran los del día anterior. */
  for (const id of (estado.orden ?? [])) {
    const p = estado.jugadores?.[id];
    if (p) p.avisos = [];
  }
  /* Cambios de insignia pendientes (fogata roja o expulsión por acusación):
     se aplican al amanecer. */
  for (const id of estado.orden) {
    const yo = estado.jugadores[id];
    if (yo.cambioInsigniaPendiente) {
      estado.farol[id] = yo.cambioInsigniaPendiente;
      /* El cambio se eligió ayer (día anterior al amanecer): hoy ya se puede
         volver a cambiar de forma opcional. */
      estado.cambios[id] = estado.dia;
      yo.cambioInsigniaPendiente = null;
      apuntarPanteon(estado, estado.farol[id], "insignia", `${nombreDe(estado, id)} ha cambiado su insignia a ${estado.farol[id]}.`, { jugadorId: id });
      avisar(estado, id, `Tu insignia ha cambiado a ${estado.farol[id]}.`);
      eventos.push({ tipo: "farol", texto: `${nombreDe(estado, id)} cambia su insignia por la de ${estado.farol[id]}.`, a: id });
    }
  }
  for (const id of estado.orden) {
    const yo = estado.jugadores[id];
    /* R83: si amanece en tu poder, es del estante y ya nadie te lo quita.
       Los objetos se quedan en la bolsa: nunca pasan al arcón. */
    for (const clave of ["cofres", "llaves"]) {
      yo.estante[clave].push(...yo.bolsa[clave]);
      yo.bolsa[clave] = [];
    }
    yo.escondite = null;
    yo.veloArmado = false;
    yo.robo = [];
    /* R44: el permiso de las Manos dura solo la noche en que se usan. */
    yo.roboPermitido = false;
    /* Escudo y Daga duran solo la noche en que se usan. */
    yo.escudoNoche = false;
    yo.dagaNoche = false;
    /* Máscara y Espejo quedan armados hasta que se disparen; no se reinician al amanecer. */
    yo.acusacionDirectaGratis = false;
  }

  estado.dia += 1;
  estado.inicio = (estado.inicio + 1) % estado.orden.length;
  estado.fase = "dia";
  nuevoDia(estado, eventos);
  eventos.push({
    tipo: "dia",
    texto: `Amanece el día ${estado.dia}: el juego vuelve a las salas.`,
  });
}

/* Cuando ya ha elegido todo el mundo, la noche se resuelve de una vez: la
   escena del cliente solo la enseña. */
function cerrarNoche(estado, eventos) {
  /* Las acusaciones se cierran en cuanto acaba el día, antes de la noche:
     quien no votó cuenta como abstención. */
  for (const ac of estado.acusaciones ?? []) {
    if (ac.resuelta) continue;
    for (const id of ac.votantes ?? []) {
      if (ac.votos[id] === undefined) ac.votos[id] = "abstencion";
    }
    resolverAcusacion(estado, ac, eventos);
  }
  /* La fogata roja y la azul ya se anunciaron al empezar el día (nuevoDia). */
  resolverNoche(estado, eventos);
  amanecer(estado, eventos);
}

function pasar(estado, jugadorId, eventos) {
  if (!estado.hechos.includes(jugadorId)) estado.hechos.push(jugadorId);

  /* Taller: el día se cierra con quien lo cierra. En cuanto alguien gasta su
     segunda sala, amanece para todos y puede volver a elegir otras dos. */
  if (MODO_TALLER) {
    if (estado.jugadores[jugadorId]?.entroHoy) {
      estado.hechos = [];
      amanecer(estado, eventos);
    }
    return;
  }

  /* Cuando ya ha elegido todo el mundo —sus salas del día y su caseta—, la
     noche se resuelve de una vez y amanece. */
  if (estado.hechos.length >= estado.orden.length) {
    eventos.push({
      tipo: "noche",
      texto: "Cae la noche: cada semidiós se retira a su caseta del campamento.",
    });
    cerrarNoche(estado, eventos);
  }
}

/* Mete el botín en la bolsa (R103): da igual de dónde venga, se toca igual. */
function recibir(yo, botin) {
  yo.dracmas += botin.dracmas;
  yo.bolsa.cofres.push(...botin.cofres);
  yo.bolsa.llaves.push(...botin.llaves);
  yo.bolsa.objetos.push(...botin.objetos);
}

/* R88: quien compra la llave y abre la premium es el primero en entrar, y a
   partir de ahí la sala queda abierta para todos. La llave es de un solo uso. */
function abrirPuerta(estado, yo, sala, jugadorId) {
  if (!sala.premium || sala.llaveDe !== jugadorId) return;
  sala.abierta = true;
  quitarDe(yo.llavesSala, sala.id);
}

function identidades(estado, caja) {
  /* La pieza que tienes se enseña siempre, aunque su identidad ya no esté en el
     catálogo del día (los cofres que ya se abrieron salen de él): si no, el
     arcón perdía lo guardado en días anteriores. */
  const cofresDelCuadro = new Map((estado.cuadro?.cofres ?? []).map((c) => [c.numero, c]));
  const llavesDelCuadro = new Map((estado.cuadro?.llaves ?? []).map((l) => [l.numero, l]));
  return {
    cofres: caja.cofres.map((n) => cofresDelCuadro.get(n) ?? { numero: n }),
    llaves: caja.llaves.map((n) => llavesDelCuadro.get(n) ?? { numero: n }),
    objetos: (caja.objetos ?? []).map((clave) => ({ clave, nombre: NOMBRE_OBJETO[clave] ?? clave })),
  };
}

/* Qué augurios tiene ya el jugador: da igual si vienen de abrir un cofre, del
   padre o de una recompensa. */
function auguriosTiene(yo) {
  const conocidos = new Set(yo?.abiertos ?? []);
  for (const p of yo?.cuaderno ?? []) if (p?.numero != null) conocidos.add(p.numero);
  return conocidos;
}

/* Qué cofres puede abrir ahora mismo: cofre y llave del mismo número, en la
   bolsa o en el estante, y sin tener ya su augurio (R14, R84). */
/* Dónde está ahora mismo una pieza (cofre o llave) del cuadro: en una sala
   (contenido, huecos o montones) o en manos de un jugador. */
function ubicacionPieza(estado, numero, clase = null) {
  const n = Number(numero);
  const campo = clase === "llave" ? "llaves" : clase === "cofre" ? "cofres" : null;
  for (const id of estado.orden ?? []) {
    const yo = estado.jugadores?.[id];
    if (!yo) continue;
    const enInventario = campo
      ? [...(yo.bolsa?.[campo] ?? []), ...(yo.estante?.[campo] ?? []), ...(yo.usados?.[campo] ?? [])]
      : [...(yo.bolsa?.cofres ?? []), ...(yo.estante?.cofres ?? []), ...(yo.usados?.cofres ?? []),
         ...(yo.bolsa?.llaves ?? []), ...(yo.estante?.llaves ?? []), ...(yo.usados?.llaves ?? [])];
    if (enInventario.includes(n)) {
      return { tipo: "jugador", id, nombre: nombreDe(estado, id) };
    }
  }
  for (const sala of estado.salas ?? []) {
    const contenido = sala.contenido ?? {};
    const enSala = campo
      ? (contenido[campo] ?? [])
      : [...(contenido.cofres ?? []), ...(contenido.llaves ?? [])];
    if (enSala.includes(n)) {
      return { tipo: "sala", id: sala.id, nombre: sala.nombre };
    }
    for (const h of sala.huecos ?? []) {
      const enHueco = campo ? (h[campo] ?? []) : [...(h.cofres ?? []), ...(h.llaves ?? [])];
      if (enHueco.includes(n)) {
        return { tipo: "sala", id: sala.id, nombre: sala.nombre };
      }
    }
    for (const m of sala.montones ?? []) {
      const enMonton = campo ? (m[campo] ?? []) : [...(m.cofres ?? []), ...(m.llaves ?? [])];
      if (enMonton.includes(n)) {
        return { tipo: "sala", id: sala.id, nombre: sala.nombre };
      }
    }
  }
  return null;
}

/* Si un hermano sabe dónde está la pieza: la tiene él, o ha visitado la sala
   donde ahora está. */
function hermanoSabe(estado, hermanoId, ubic) {
  if (!ubic) return false;
  if (ubic.tipo === "jugador") return ubic.id === hermanoId;
  const yo = estado.jugadores?.[hermanoId];
  return Array.isArray(yo?.visitadasSiempre) && yo.visitadasSiempre.includes(ubic.id);
}

function abribles(estado, jugadorId) {
  const yo = estado.jugadores[jugadorId];
  if (!yo) return [];
  const numeros = new Set([...yo.bolsa.cofres, ...yo.estante.cofres]);
  const llaves = new Set([...yo.bolsa.llaves, ...yo.estante.llaves]);
  const conocidos = auguriosTiene(yo);
  return [...numeros].filter((n) => llaves.has(n) && !conocidos.has(n));
}

function fraguable(estado, jugadorId, clase) {
  const yo = estado.jugadores[jugadorId];
  if (!yo) return false;
  /* Sin sus 2 dracmas no se puede forjar. */
  if ((yo.dracmas ?? 0) < COSTE_FORJA) return false;
  const campo = clase === "llave" ? "llaves" : "cofres";
  const lista = [...yo.bolsa[campo], ...yo.estante[campo], ...(yo.usados?.[campo] ?? [])];
  const counts = new Map();
  for (const n of lista) counts.set(n, (counts.get(n) ?? 0) + 1);
  /* Dos piezas iguales o tres distintas. */
  if (![...counts.values()].some((c) => c >= 2) && counts.size < 3) return false;
  const enInv = new Set(lista);
  const total = estado.cuadro?.pistas?.length ?? 0;
  /* Solo se bloquea cuando ya tienes todas las piezas de esa clase. */
  for (let n = 1; n <= total; n++) {
    if (!enInv.has(n)) return true;
  }
  return false;
}

function quitarDe(lista, numero) {
  const i = lista.indexOf(numero);
  if (i < 0) return false;
  lista.splice(i, 1);
  return true;
}

/* Clasificación provisional: pistas abiertas y, a igualdad, dracmas. Solo se
   usa si la mesa se queda sin gente; la partida la gana quien valida (R61). */
function puestos(estado) {
  const filas = estado.orden
    .map((id, i) => ({
      id,
      i,
      pistas: estado.jugadores[id].abiertos.length,
      dracmas: estado.jugadores[id].dracmas,
    }))
    .sort((a, b) => b.pistas - a.pistas || b.dracmas - a.dracmas || a.i - b.i);

  let ultima = null;
  let puesto = 0;
  return filas.map((f, i) => {
    const clave = `${f.pistas}|${f.dracmas}`;
    if (clave !== ultima) {
      puesto = i + 1;
      ultima = clave;
    }
    return { jugadorId: f.id, puntos: f.pistas, puesto };
  });
}

/* R57: solo se puede salir con todos los augurios del cuadro en el cuaderno. */
function todosAugurios(estado, jugadorId) {
  const total = estado.cuadro?.pistas?.length ?? 0;
  const yo = estado.jugadores?.[jugadorId];
  if (!total || !yo) return false;
  const tiene = new Set((yo.cuaderno ?? []).map((p) => p?.numero)).size;
  return tiene >= total;
}

/* R57–R61: salir del Olimpo. Se presentan los cinco altares con sus cinco
   categorías; si la tabla cuadra entera, sales y ganas. Si no, quedas dos días
   sin poder volver a probar (R59). */
/* R124: la recta final. Se activa sola cuando alguien completa todos los
   augurios: la partida se para y todos reciben los que les faltan. Cada uno
   empieza su cuenta atrás cuando quiere; el tiempo va desde que pulsa
   «Empezar» hasta que acierta los altares. Cada fallo suma 2 minutos. */
function esBot(estado, id) {
  return (estado.bots ?? []).includes(id) || /^bot-/.test(id);
}

function tiempoTexto(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const min = Math.floor(total / 60);
  const seg = total % 60;
  return min ? `${min} min ${seg} s` : `${seg} s`;
}

function activarRectaFinal(estado) {
  if (!estado || estado.final || estado.rectaFinal) return false;
  if (!estado.orden?.length) return false;
  if (!estado.orden.some((id) => todosAugurios(estado, id))) return false;
  const ahora = AHORA();
  const autor = estado.orden.find((id) => todosAugurios(estado, id)) ?? null;
  const rf = { inicio: ahora, autor, augurios: {}, jugadores: {}, notificar: estado.orden.filter((id) => !esBot(estado, id)) };
  for (const id of estado.orden) {
    const yo = estado.jugadores[id];
    rf.augurios[id] = Array.isArray(yo.cuaderno) ? yo.cuaderno.length : 0;
    rf.jugadores[id] = { empezado: null, terminado: null, fallos: 0, tiempoMs: null, esperaMs: null };
  }
  for (const id of estado.orden) {
    const yo = estado.jugadores[id];
    yo.cuaderno ??= [];
    const tiene = new Set(yo.cuaderno.map((p) => p?.numero));
    for (const p of estado.cuadro?.pistas ?? []) {
      if (tiene.has(p.numero)) continue;
      yo.cuaderno.push({ numero: p.numero, texto: p.texto, origen: "recta_final" });
      tiene.add(p.numero);
    }
  }
  estado.rectaFinal = rf;
  estado.fase = "recta";
  estado.hechos = estado.orden.slice();
  for (const id of estado.orden) {
    if (esBot(estado, id)) continue;
    avisar(estado, id, id === autor
      ? "Has conseguido todos los augurios. La partida se detiene aquí: abre los altares y empieza tu cuenta atrás cuando quieras."
      : "Alguien ha conseguido todos los augurios. La partida se detiene aquí: abre los altares y empieza tu cuenta atrás cuando quieras.");
  }
  return true;
}

/* Desglose de la recta final: velocidad (hasta 60) y augurios al parar
   (hasta 40, en proporción). El más rápido se lleva los 60 enteros y el
   resto, en proporción a su tiempo. */
function calcularRecta(estado) {
  const rf = estado.rectaFinal;
  if (!rf) return [];
  const totalPistas = estado.cuadro?.pistas?.length ?? 0;
  const tiempos = estado.orden.map((id) => rf.jugadores[id]?.tiempoMs).filter((t) => Number.isFinite(t));
  const minimo = tiempos.length ? Math.min(...tiempos) : 0;
  const red = (n) => Math.round(n * 10) / 10;
  const filas = estado.orden.map((id) => {
    const r = rf.jugadores[id] ?? {};
    const tiempoMs = Number.isFinite(r.tiempoMs) ? r.tiempoMs : null;
    const velocidad = tiempoMs && minimo ? Math.min(60, (60 * minimo) / tiempoMs) : 0;
    const augurios = totalPistas ? (40 * (rf.augurios?.[id] ?? 0)) / totalPistas : 0;
    return {
      jugadorId: id,
      nombre: nombreDe(estado, id),
      terminado: !!r.terminado,
      tiempoMs,
      fallos: r.fallos ?? 0,
      velocidad: red(velocidad),
      augurios: red(augurios),
      total: red(velocidad + augurios),
    };
  });
  return [...filas]
    .sort((a, b) => {
      if (a.terminado !== b.terminado) return a.terminado ? -1 : 1;
      return (
        b.total - a.total ||
        (a.tiempoMs ?? Infinity) - (b.tiempoMs ?? Infinity) ||
        a.nombre.localeCompare(b.nombre, "es")
      );
    })
    .map((f, i) => ({ ...f, puesto: i + 1 }));
}

function finalizarRecta(estado) {
  if (estado.final || !estado.rectaFinal) return;
  const filas = calcularRecta(estado);
  estado.final = {
    puestos: filas.map((f, i) => ({ jugadorId: f.jugadorId, puntos: f.total, puesto: i + 1 })),
    recta: filas,
    ganador: filas[0]?.jugadorId ?? null,
  };
}

function salidaOlimpo(estado, jugadorId) {
  const yo = estado.jugadores?.[jugadorId];
  if (!yo) return { puede: false, motivo: "no estás en la mesa" };
  if (estado.final) return { puede: false, motivo: "la partida ha terminado" };
  const rf = estado.rectaFinal;
  if (!rf) return { puede: false, motivo: "Aún te faltan augurios por conseguir." };
  const r = rf.jugadores?.[jugadorId];
  if (!r) return { puede: false, motivo: "no estás en la mesa" };
  if (r.terminado) return { puede: false, motivo: "Ya has salido del Olimpo." };
  if (!r.empezado) return { puede: false, motivo: "Empieza tu cuenta atrás para resolver los altares." };
  return { puede: true, motivo: null };
}

/* La tabla que presenta el jugador, celda a celda, contra la solución de la
   mesa: los cinco altares y las cinco categorías. */
const CLAVES_ALTAR = ["dios", "objeto", "criatura", "vigilia", "poder"];
function altaresCuadran(estado, altares) {
  const solucion = estado.cuadro?.solucion ?? [];
  if (!solucion.length || !Array.isArray(altares) || altares.length !== solucion.length) return false;
  const igual = (a, b) =>
    String(a ?? "").trim().toLocaleLowerCase("es") === String(b ?? "").trim().toLocaleLowerCase("es");
  return solucion.every((alto, i) => CLAVES_ALTAR.every((clave) => igual(altares[i]?.[clave], alto[clave])));
}

/* Los bots de Olimpo los mueve el motor, no la plataforma: `turno()` devuelve
   null a propósito —cualquiera puede abrir cofres fuera de turno (R84)—, así
   que la mesa nunca ve un turno de bot que empujar y una partida con bots se
   quedaba parada en el reparto de faroles, con todas las puertas en gris.
   Aquí se juegan solos en cuanto hay algo que les toca: su farol, su caseta de
   la noche o su turno del día. */
let jugandoBots = false;

/* Mesas guardadas antes de que existieran los bots y el contador de entradas:
   se completan al vuelo. Los bots se reconocen por el id que les pone la
   plataforma (`bot-codigo-n`), que es la única marca que llega al motor. */
function normalizar(estado) {
  if (!estado) return estado;
  if (!Array.isArray(estado.bots)) {
    estado.bots = estado.orden.filter((id) => /^bot-/.test(id));
  }
  for (const id of estado.orden) {
    const yo = estado.jugadores[id];
    if (yo && !Number.isFinite(yo.entradas)) yo.entradas = yo.entroHoy ? SALAS_POR_DIA : 0;
    if (yo && yo.ultimoRegaloRecogidoDia === undefined) yo.ultimoRegaloRecogidoDia = 0;
    if (yo && !Array.isArray(yo.avisos)) yo.avisos = [];
    if (yo && !yo.sospechas) yo.sospechas = {};
    if (yo && yo.salidaFallidaDia === undefined) yo.salidaFallidaDia = 0;
    if (yo && !Number.isFinite(yo.aciertosSospechas)) yo.aciertosSospechas = 0;
    if (yo && !Number.isFinite(yo.sospechasDia)) yo.sospechasDia = 0;
    if (yo && !yo.sospechasHechas) yo.sospechasHechas = {};
    if (yo && yo.cristalVisto === undefined) yo.cristalVisto = null;
    if (yo && !Number.isFinite(yo.bonusSalasManana)) yo.bonusSalasManana = 0;
    if (yo && yo.casetaFalsa === undefined) yo.casetaFalsa = null;
    if (yo && !Number.isFinite(yo.recompensaSospechasDia)) yo.recompensaSospechasDia = 0;
    if (yo && !Number.isFinite(yo.augurioSospechasDia)) yo.augurioSospechasDia = 0;
    if (yo && !Array.isArray(yo.recompensasPendientes)) yo.recompensasPendientes = [];
    if (yo && !Array.isArray(yo.recompensasHoy)) yo.recompensasHoy = [];
    if (yo && !Array.isArray(yo.recompensasManana)) yo.recompensasManana = [];
    if (yo && !Array.isArray(yo.bonusSalasMotivos)) yo.bonusSalasMotivos = [];
    if (yo && !Array.isArray(yo.bonusSalasMotivosManana)) yo.bonusSalasMotivosManana = [];
    if (yo && yo.premioSalaSospechas === undefined) yo.premioSalaSospechas = false;
    if (yo && !Number.isFinite(yo.premioSalaSospechasDia)) yo.premioSalaSospechasDia = 0;
    if (yo && yo.premioSalaSospechas && !yo.premioSalaSospechasDia) yo.premioSalaSospechasDia = 1;
    if (yo && !Array.isArray(yo.veredictosPendientes)) yo.veredictosPendientes = [];
    if (yo && Array.isArray(yo.veredictosPendientes)) {
      /* Los veredictos de partidas viejas ya tenían aplicado su cambio. */
      for (const v of yo.veredictosPendientes) {
        if (v && v.aplicado === undefined) v.aplicado = true;
      }
    }
    if (yo && yo.regaloVerde === undefined) yo.regaloVerde = null;
    if (yo && yo.regaloAzul === undefined) {
      yo.regaloAzul = null;
      const insAzul = estado.farol?.[id] ?? estado.linaje?.[id] ?? null;
      const diosAzul = (estado.fogatasAzul ?? (estado.fogataAzulDios ? [estado.fogataAzulDios] : [])).find((d) => String(d).toLowerCase() === String(insAzul ?? "").toLowerCase());
      if (insAzul && diosAzul) yo.regaloAzul = { dios: insAzul };
    }
    if (yo) {
      yo.bolsa = yo.bolsa ?? { cofres: [], llaves: [], objetos: [] };
      yo.estante = yo.estante ?? { cofres: [], llaves: [], objetos: [] };
      if (!Array.isArray(yo.bolsa.objetos)) yo.bolsa.objetos = [];
      if (!Array.isArray(yo.estante.objetos)) yo.estante.objetos = [];
      if (!Array.isArray(yo.bolsa.cofres)) yo.bolsa.cofres = [];
      if (!Array.isArray(yo.bolsa.llaves)) yo.bolsa.llaves = [];
      if (!Array.isArray(yo.estante.cofres)) yo.estante.cofres = [];
      if (!Array.isArray(yo.estante.llaves)) yo.estante.llaves = [];
      yo.usados = yo.usados ?? { cofres: [], llaves: [] };
      if (!Array.isArray(yo.usados.cofres)) yo.usados.cofres = [];
      if (!Array.isArray(yo.usados.llaves)) yo.usados.llaves = [];
      /* Mesas viejas: abrir sacaba el cofre y la llave del estante. Se repone
         una copia usada por cada pista abierta para verla y forjar con ella. */
      if (yo.usadosSeparados === undefined) {
        for (const n of yo.abiertos ?? []) {
          for (const campo of ["cofres", "llaves"]) {
            for (const caja of [yo.estante, yo.bolsa]) {
              const i = caja[campo].indexOf(n);
              if (i >= 0) { caja[campo].splice(i, 1); break; }
            }
            yo.usados[campo].push(n);
          }
        }
        yo.usadosSeparados = true;
      }
      /* Recupera premios de semidioses que no se anotaron (servidor viejo). */
      if (yo.aciertosSospechas > 0 && estado.linaje) {
        revisarPremiosSospechas(estado, id, yo.aciertosSospechas);
      }
    }
  }
  if (!estado.apodos) estado.apodos = {};
  if (!estado.apodosFijos) estado.apodosFijos = {};
  if (!Array.isArray(estado.cronica)) estado.cronica = [];
  if (!Array.isArray(estado.acusaciones)) estado.acusaciones = [];
  if (estado.rectaFinal === undefined) estado.rectaFinal = null;
  if (estado.rectaFinal) {
    const rf = estado.rectaFinal;
    rf.augurios ??= {};
    rf.jugadores ??= {};
    for (const id of estado.orden ?? []) {
      rf.jugadores[id] ??= { empezado: null, terminado: null, fallos: 0, tiempoMs: null, esperaMs: null };
    }
  }
  /* Historial de salas visitadas en toda la partida. En mesas viejas se
     reconstruye con lo que quede en la crónica. */
  for (const id of estado.orden ?? []) {
    const yo = estado.jugadores?.[id];
    if (!yo) continue;
    if (!Array.isArray(yo.visitadasSiempre)) yo.visitadasSiempre = [];
    if (!yo.visitadasSiempre.length) {
      for (const c of estado.cronica ?? []) {
        if (c?.jugadorId === id && c?.sala && c.tipo === "entrada" && !yo.visitadasSiempre.includes(c.sala)) {
          yo.visitadasSiempre.push(c.sala);
        }
      }
    }
  }
  for (const s of estado.salas ?? []) {
    s.contenido = s.contenido ?? { cofres: [], llaves: [], dracmas: 0, objetos: [] };
    if (!Array.isArray(s.contenido.objetos)) s.contenido.objetos = [];
    if (!Array.isArray(s.contenido.cofres)) s.contenido.cofres = [];
    if (!Array.isArray(s.contenido.llaves)) s.contenido.llaves = [];
    if (s.hiloRestantes === undefined) s.hiloRestantes = s.hilo ? 3 : 0;
  }
  if (!Array.isArray(estado.cronicaPanteon)) estado.cronicaPanteon = [];
  if (estado.ultimaAcusacion === undefined) estado.ultimaAcusacion = null;
  if (estado.fogataAzulDios === undefined) estado.fogataAzulDios = null;
  if (estado.fogataRojaRevelado === undefined) estado.fogataRojaRevelado = null;
  if (!Array.isArray(estado.fogatasRoja)) estado.fogatasRoja = estado.fogataRoja ? [estado.fogataAzulDios].filter(Boolean) : [];
  if (!estado.fogatasRojaUltimoDia || typeof estado.fogatasRojaUltimoDia !== "object") estado.fogatasRojaUltimoDia = {};
  if (!Array.isArray(estado.fogatasAzul)) estado.fogatasAzul = estado.fogataAzulDios ? [estado.fogataAzulDios] : [];
  if (!Array.isArray(estado.fogatasVerde)) estado.fogatasVerde = estado.fogataVerde ? diosesEnMesa(estado) : [];
  if (!estado.fogatasRojaRevelado) estado.fogatasRojaRevelado = {};
  if (!Array.isArray(estado.fogataRojaObligados)) estado.fogataRojaObligados = [];
  /* Fogata roja: solo están obligados los de las casas donde arde. Corrige
     las mesas viejas que obligaban a todos y limpia el cambio pendiente de
     quien no debía cambiar. */
  if ((estado.fogatasRoja ?? []).length > 0) {
    const rojas = estado.fogatasRoja;
    const deCasaRoja = (id) => rojas.includes(estado.farol?.[id] ?? estado.linaje?.[id] ?? null);
    estado.fogataRojaObligados = (estado.orden ?? []).filter(deCasaRoja);
    for (const id of estado.orden ?? []) {
      if (!deCasaRoja(id) && estado.jugadores?.[id]?.cambioInsigniaPendiente && estado.jugadores[id].cambioInsigniaPendiente !== estado.linaje?.[id]) {
        estado.jugadores[id].cambioInsigniaPendiente = null;
      }
    }
  }
  /* Los días 1 y 2 son siempre fogata amarilla: no hay roja, azul ni verde.
     Esto limpia las partidas de prueba que se crearon con la roja forzada. */
  if (estado.dia <= 2) {
    estado.fogatasRoja = [];
    estado.fogatasAzul = [];
    estado.fogatasVerde = [];
    estado.fogataRoja = false;
    estado.fogataAzul = false;
    estado.fogataVerde = false;
    estado.fogataAzulDios = null;
    estado.fogataRojaObligados = [];
    estado.farolAjenoObligatorio = false;
    estado.fogatasRojaUltimoDia = {};
    for (const id of estado.orden ?? []) {
      const p = estado.jugadores?.[id];
      if (p && p.cambioInsigniaPendiente !== estado.linaje?.[id]) p.cambioInsigniaPendiente = null;
    }
  }
  /* Partidas viejas: el cambio obligatorio aplicado al amanecer marcaba el día
     nuevo como si ya se hubiera cambiado hoy. Si la insignia no se encendió
     hoy (farolDesde es de otro día), se corrige para permitir el cambio opcional. */
  for (const id of estado.orden ?? []) {
    if (estado.cambios?.[id] === estado.dia && estado.farolDesde?.[id] !== estado.dia) {
      estado.cambios[id] = estado.dia - 1;
    }
  }
  /* Quien ya encendió su insignia conserva el nombre en las mesas viejas. */
  for (const id of estado.orden) if (estado.farol?.[id]) estado.apodosFijos[id] = true;
  /* Los bots también llevan nombre griego; no se borra. */
  /* Las mesas viejas también reciben nombre griego al cargar. */
  repartirApodos(estado);
  /* Crónicas viejas: los bots aparecían como «Bot 1»; se corrigen al nombre griego. */
  for (const c of estado.cronica ?? []) {
    if (c?.jugadorId && (estado.bots ?? []).includes(c.jugadorId) && estado.apodos?.[c.jugadorId]) {
      c.nombre = estado.apodos[c.jugadorId];
    }
  }
  /* Mesas viejas que llegaron al día sin farol encendido: cada uno juega con
     la insignia de su linaje, que es la que valdría por defecto. Sin esto la
     mesa veía la inicial del nombre en vez de las insignias. */
  if (estado.fase !== "farol") {
    estado.farol ??= {};
    for (const id of estado.orden) {
      if (!estado.farol[id] && estado.linaje?.[id]) estado.farol[id] = estado.linaje[id];
    }
  }
  /* Mesas que se quedaron a media noche antes del taller: amanecen al cargar. */
  if (MODO_TALLER && estado.fase === "escondite") {
    estado.hechos = [];
    amanecer(estado, []);
  }
  return estado;
}

/* Los nombres griegos que aún puede tomar un jugador: los que no lleva otro.
   Solo al empezar el día, antes de gastar ninguna de las dos salas. */
function accionesApodo(estado, jugadorId) {
  const yo = estado.jugadores[jugadorId];
  if (!yo || yo.entroHoy) return [];
  /* Los bots no se esconden detrás de un nombre griego. */
  if ((estado.bots ?? []).includes(jugadorId)) return [];
  /* El nombre se fija al encender la insignia: ya no se cambia. */
  if (estado.apodosFijos?.[jugadorId]) return [];
  const usados = new Set(
    estado.orden
      .filter((id) => id !== jugadorId)
      .map((id) => estado.apodos?.[id])
      .filter(Boolean)
  );
  return NOMBRES_GRIEGOS.filter((n) => !usados.has(n)).map((nombre) => ({
    tipo: "apodo",
    libre: true,
    nombre,
    genero: GENERO_NOMBRE[nombre] ?? null,
    texto: `Llamarte ${nombre}`,
  }));
}

/* Las casetas del campamento (R41) y, para el farsante, a quién roba antes de
   dormir (R117). Vale igual en la fase de noche de las mesas viejas que dentro
   del turno, cuando ya has gastado tus salas del día. */
function accionesEscondite(estado, jugadorId) {
  const yo = estado.jugadores[jugadorId];
  if (!yo || yo.escondite) return [];
  const casetas = CASETAS.map((c) => ({ tipo: "esconderse", caseta: c.id, texto: c.nombre }));
  const guardar = { tipo: "marcar_sospechas", libre: true, texto: "Guardar sospechas" };
  /* R47: las Manos de ladrón abren el mismo slot de robo que el farsante. */
  if (!esFarsante(estado, jugadorId) && !yo.roboPermitido) return [...casetas, guardar];
  const elegidas = yo.robo ?? [];
  /* Las ya marcadas siempre se pueden desmarcar; una tercera no se ofrece. */
  const robar = enSuSala(estado, jugadorId)
    .filter((id) => elegidas.includes(id) || elegidas.length < ROBO_MAXIMO)
    .map((id) => ({ tipo: "robar", victima: id, texto: `Robar a ${nombreDe(estado, id)}` }));
  /* R123: robar es opcional. Si no marca a nadie, esa noche entra el monstruo,
     así que la caseta se elige siempre. */
  return [...robar, ...casetas, guardar];
}

function pendienteDeBot(estado) {
  const bots = estado.bots ?? [];
  if (!bots.length || estado.final) return null;
  /* R124: en la recta final cada bot empieza su cuenta atrás y sale cuando
     se cumple su tiempo de resolución. */
  if (estado.rectaFinal) {
    const rf = estado.rectaFinal;
    return bots.find((id) => {
      const r = rf.jugadores[id];
      if (!r || r.terminado) return false;
      if (!r.empezado) return true;
      return Number.isFinite(r.esperaMs) && AHORA() - r.empezado >= r.esperaMs;
    }) ?? null;
  }
  /* El reparto de insignias es libre (R78): cada bot elige cuando le toca en
     su orden, sin esperar a que elijan las personas. */
  if (estado.fase === "farol") {
    const id = ordenDelDia(estado).find((quien) => bots.includes(quien) && !estado.farol[quien]);
    return id ?? null;
  }
  /* La caseta va por el orden del día: el bot solo actúa cuando le llega su
     puesto y la mesa espera a quien va antes que él. Si no, los bots se
     adelantaban en el orden en que se crearon y las barras de la tira se
     rellenaban descolocadas. */
  if (estado.fase === "escondite") {
    const id = ordenDelDia(estado).find((quien) => !estado.jugadores[quien]?.escondite);
    return id && bots.includes(id) ? id : null;
  }
  if (estado.fase !== "dia") return null;
  const id = turnoDia(estado);
  return bots.includes(id) ? id : null;
}

function moverBots(estado) {
  const eventos = [];
  if (jugandoBots) return eventos;
  jugandoBots = true;
  try {
    for (let guardia = 0; guardia < 80; guardia++) {
      const id = pendienteDeBot(estado);
      if (!id) break;
      const accion = olimpo.bot(estado, id);
      if (!accion) break;
      /* El retrato tiene que cambiar con cada jugada del bot o el bucle se
         corta antes de tiempo: lleva todo lo que mueve una acción suya. */
      const retrato = (e) =>
        `${e.fase}:${e.rectaFinal?.jugadores[id]?.empezado ? 1 : 0}:${e.rectaFinal?.jugadores[id]?.terminado ? 1 : 0}:${e.hechos.length}:${e.jugadores[id]?.entradas}:${e.jugadores[id]?.saqueo ? 1 : 0}:${e.jugadores[id]?.reto ? 1 : 0}:${e.jugadores[id]?.balanza ? 1 : 0}:${e.jugadores[id]?.eco ? 1 : 0}:${e.jugadores[id]?.peso ? 1 : 0}:${e.jugadores[id]?.escondite}:${e.jugadores[id]?.abiertos?.length}:${e.jugadores[id]?.ultimoBotin ? 1 : 0}:${e.farol[id]}`;
      const antes = retrato(estado);
      const salida = olimpo.aplicarUno(estado, id, accion);
      estado = salida.estado ?? estado;
      eventos.push(...(salida.eventos ?? []));
      /* Si el bot no ha movido nada, se corta: mejor una mesa parada que un
         bucle de acciones que no cambian el estado. */
      if (retrato(estado) === antes) break;
    }
    activarRectaFinal(estado);
  } finally {
    jugandoBots = false;
  }
  return eventos;
}

/* Crónica pública del panteón: nunca lleva el nombre del acusador. */
function apuntarPanteon(estado, dios, tipo, texto, extra = {}) {
  if (!dios) return;
  estado.cronicaPanteon ??= [];
  estado.cronicaPanteon.push({ dia: estado.dia, dios, tipo, texto, ...extra });
  if (estado.cronicaPanteon.length > 500) estado.cronicaPanteon = estado.cronicaPanteon.slice(-500);
}

/* Aviso privado: solo lo ve su jugador. */
function avisar(estado, jugadorId, texto, extra = {}) {
  const p = estado.jugadores?.[jugadorId];
  if (!p) return;
  p.avisos ??= [];
  p.avisos.push({ dia: estado.dia, texto, ...extra });
  if (p.avisos.length > 80) p.avisos = p.avisos.slice(-80);
}

/* Recompensa de semidioses: un cofre o una llave que aún no tengas. No se
   entrega al momento: se apunta para el día siguiente. */
function elegirRecompensaSospechas(estado, jugadorId) {
  const yo = estado.jugadores?.[jugadorId];
  if (!yo) return null;
  const clases = Math.random() < 0.5 ? ["cofres", "llaves"] : ["llaves", "cofres"];
  for (const clase of clases) {
    const tipoPend = clase === "cofres" ? "cofre" : "llave";
    const pendientes = (yo.recompensasManana ?? []).filter((r) => r.tipo === tipoPend).map((r) => String(r.numero));
    const tiene = new Set([
      ...(yo.bolsa?.[clase] ?? []),
      ...(yo.estante?.[clase] ?? []),
      ...(yo.usados?.[clase] ?? []),
      ...(yo.abiertos ?? []),
      ...pendientes,
    ].map(String));
    /* Se busca una pieza del cuadro que el jugador aún no tenga. */
    const pieza = (estado.cuadro?.[clase] ?? []).find((c) => !tiene.has(String(c.numero)));
    if (!pieza) continue;
    return { clase, numero: pieza.numero };
  }
  return null;
}

/* Recompensa de semidioses: un augurio que aún no tengas. Se entrega mañana. */
function elegirAugurioSospechas(estado, jugadorId) {
  const yo = estado.jugadores?.[jugadorId];
  if (!yo) return null;
  const pistas = estado.cuadro?.pistas ?? [];
  const abiertos = new Set((yo.cuaderno ?? []).map((c) => c.numero));
  for (const r of yo.recompensasManana ?? []) if (r.tipo === "augurio") abiertos.add(r.numero);
  return pistas.find((p) => !abiertos.has(p.numero)) ?? null;
}

/* Premios de semidioses según los aciertos: los tres últimos aciertos del
   total dan +1 sala, +1 cofre o llave y +1 augurio. Cada premio se da una
   sola vez en la partida y se entrega al día siguiente. Se llama al guardar
   sospechas y al normalizar, para recuperar premios que un servidor viejo
   no anotó. */
function revisarPremiosSospechas(estado, jugadorId, aciertos) {
  const yo = estado.jugadores?.[jugadorId];
  if (!yo) return;
  const total = estado.orden.filter((id) => id !== jugadorId).length;
  const inicioPremios = Math.max(1, total - 2);
  const cofre = Math.max(inicioPremios, total - 1);
  if (total > 0 && aciertos >= inicioPremios) {
    yo.bonusSospechas = true;
    /* La sala se entrega al día siguiente, una sola vez. */
    if (!yo.premioSalaSospechas) {
      yo.premioSalaSospechas = true;
      yo.premioSalaSospechasDia = estado.dia;
      yo.bonusSalasManana = (yo.bonusSalasManana ?? 0) + 1;
      yo.bonusSalasMotivosManana ??= [];
      yo.bonusSalasMotivosManana.push("acierto en semidioses");
      avisar(estado, jugadorId, "Recompensa de semidioses: mañana tendrás una sala más.");
    }
  }
  if (total > 0 && aciertos >= cofre && !yo.recompensaSospechasDia) {
    const r = elegirRecompensaSospechas(estado, jugadorId);
    if (r) {
      yo.recompensaSospechasDia = estado.dia;
      yo.recompensasManana ??= [];
      yo.recompensasManana.push({ tipo: r.clase === "cofres" ? "cofre" : "llave", numero: r.numero, motivo: "acierto en semidioses" });
      avisar(estado, jugadorId, `Recompensa de semidioses: mañana recibirás ${r.clase === "cofres" ? "un cofre" : "una llave"}.`);
    }
  }
  if (total > 0 && aciertos >= total && !yo.augurioSospechasDia) {
    const pista = elegirAugurioSospechas(estado, jugadorId);
    if (pista) {
      yo.augurioSospechasDia = estado.dia;
      yo.recompensasManana ??= [];
      yo.recompensasManana.push({ tipo: "augurio", numero: pista.numero, texto: pista.texto, motivo: "acierto en semidioses" });
      avisar(estado, jugadorId, "Recompensa de semidioses: mañana recibirás un augurio.");
    }
  }
}

function resolverAcusacion(estado, ac, eventos) {
  let acusadorId = ac.acusador;
  let victimaId = ac.victima;
  let yo = estado.jugadores[acusadorId];
  let victima = estado.jugadores[victimaId];
  if (!yo || !victima) { ac.resuelta = true; return; }
  /* Espejo de Hécate: si lo has armado, la acusación se resuelve a tu favor
     y el acusador pierde 2 dracmas. */
  let espejoActivo = false;
  if (victima.espejoArmado && tieneObjeto(victima, "espejo")) {
    quitarObjeto(victima, "espejo");
    victima.espejoArmado = false;
    espejoActivo = true;
    eventos.push({ tipo: "acusacion", texto: "El Espejo de Hécate hace que la acusación no tenga efecto.", a: victimaId, acusacion: ac.id });
    avisar(estado, victimaId, "Tu Espejo de Hécate ha hecho que la acusación no tenga efecto.");
    avisar(estado, acusadorId, "El Espejo de Hécate de tu rival ha hecho que tu acusación no tenga efecto.");
  }
  let esTraidor = esFarsante(estado, victimaId);
  if (espejoActivo) esTraidor = false;
  const casa = estado.farol?.[acusadorId] ?? yo.sala ?? null;
  const nombreAcusador = nombreDe(estado, acusadorId);
  const nombreVictima = nombreDe(estado, victimaId);
  /* El acusador cuenta como un voto a favor. Las abstenciones no cuentan:
     gana la acusación si hay más votos a favor que en contra. */
  const siVotos = (ac.votantes ?? []).filter((cid) => ac.votos[cid] === "si").length + 1;
  const noVotos = (ac.votantes ?? []).filter((cid) => ac.votos[cid] === "no").length;
  const abstVotos = (ac.votantes ?? []).filter((cid) => ac.votos[cid] === "abstencion" || ac.votos[cid] === undefined).length;
  const votosTexto = `${siVotos} a favor, ${noVotos} en contra, ${abstVotos} abstenciones`;
  const hayMayoria = siVotos > noVotos;
  /* Máscara de Proteo: si te acusan, nunca eres culpable: no eres traidor y
     sigues bajo tu insignia. */
  if (hayMayoria && esTraidor && victima.mascaraArmada && tieneObjeto(victima, "mascara")) {
    quitarObjeto(victima, "mascara");
    victima.mascaraArmada = false;
    esTraidor = false;
    eventos.push({ tipo: "acusacion", texto: "La Máscara de Proteo hace que la acusación no tenga efecto.", a: victimaId, acusacion: ac.id });
    avisar(estado, victimaId, "Tu Máscara de Proteo ha hecho que no seas culpable: sigues bajo tu insignia.");
    avisar(estado, acusadorId, "La Máscara de Proteo ha hecho que tu acusación no tenga efecto.");
  }
  /* Veredicto privado para cada persona implicada: se enseña al entrar al día. */
  const veredictoBase = {
    id: ac.id,
    dia: estado.dia,
    directa: !!ac.directa,
    casa,
    acusador: acusadorId,
    acusadorNombre: nombreAcusador,
    victima: victimaId,
    victimaNombre: nombreVictima,
    votos: votosTexto,
  };
  const dejarVeredicto = (id, datos) => {
    const p = estado.jugadores[id];
    if (!p) return;
    p.veredictosPendientes ??= [];
    p.veredictosPendientes.push({ ...veredictoBase, ...datos, aplicado: datos.cambio ? false : true });
    if (p.veredictosPendientes.length > 10) p.veredictosPendientes = p.veredictosPendientes.slice(-10);
  };
  const miVotoDe = (id) => (ac.votos[id] === "si" ? "si" : ac.votos[id] === "no" ? "no" : "abstencion");
  if (!hayMayoria) {
    ac.resuelta = true;
    eventos.push({ tipo: "acusacion", texto: `${nombreAcusador} acusa a ${nombreVictima} de traición: la acusación no tiene mayoría y se retira.`, a: acusadorId, victima: victimaId, resultado: "rechazada", acusacion: ac.id });
    apuntarPanteon(estado, casa, "resolucion", `La acusación contra ${nombreVictima} se retira: ${votosTexto}.`, { acusacion: ac.id, resultado: "rechazada" });
    avisar(estado, acusadorId, `Tu acusación contra ${nombreVictima} se retiró: ${votosTexto}.`);
    avisar(estado, victimaId, `${nombreAcusador} te acusó. La acusación se retiró: ${votosTexto}.`);
    for (const cid of ac.votantes ?? []) {
      const voto = ac.votos[cid] === "si" ? "a favor" : ac.votos[cid] === "no" ? "en contra" : "te abstuviste";
      avisar(estado, cid, `En la acusación de ${nombreAcusador} contra ${nombreVictima} ${voto}. No hubo mayoría.`);
    }
    estado.ultimaAcusacion = {
      dia: estado.dia,
      victima: victimaId,
      victimaNombre: nombreVictima,
      resultado: "rechazada",
      directa: !!ac.directa,
      casa,
      cambioVictima: null,
      expulsion: false,
      insigniaNueva: null,
    };
    dejarVeredicto(acusadorId, { rol: "acusador", resultado: "rechazada", expulsion: false, insigniaNueva: null, cambio: null });
    dejarVeredicto(victimaId, { rol: "victima", resultado: "rechazada", expulsion: false, insigniaNueva: null, cambio: null });
    for (const cid of ac.votantes ?? []) {
      dejarVeredicto(cid, { rol: "votante", resultado: "rechazada", expulsion: false, insigniaNueva: null, miVoto: miVotoDe(cid), cambio: null });
    }
    return;
  }
  /* Piezas que el jugador ya tiene en el arcón, en la bolsa o ya ha abierto,
     más las que tiene apuntadas en otro veredicto que aún no se ha aplicado. */
  const tieneDe = (p, clase) => new Set([
    ...(p.bolsa?.[clase] ?? []),
    ...(p.estante?.[clase] ?? []),
    ...(p.usados?.[clase] ?? []),
    ...(p.abiertos ?? []),
    ...((p.veredictosPendientes ?? [])
      .filter((v) => v?.aplicado === false && v?.cambio?.signo > 0)
      .flatMap((v) => v.cambio?.[clase] ?? [])),
  ].map(String));
  /* Elige piezas para el veredicto sin darlas todavía: se guardan en el
     veredicto y se entregan al empezar el turno del jugador. */
  const elegirQueNoTenga = (p, clase, n) => {
    const set = tieneDe(p, clase);
    const elegidas = [];
    for (let i = 0; i < n; i++) {
      const libres = (estado.cuadro?.[clase] ?? [])
        .map((x) => x.numero ?? x)
        .filter((num) => !set.has(String(num)));
      if (!libres.length) break;
      const num = libres[Math.floor(tirar() * libres.length)];
      set.add(String(num));
      elegidas.push(num);
    }
    return elegidas;
  };
  const ganado = (cofres, llaves) => ({ cofres, llaves, signo: 1 });
  const perdido = (cofres, llaves) => ({ cofres: [], llaves: [], quitar: { cofres, llaves }, signo: -1 });
  const cuantos = (cambio) => ({
    cofres: cambio?.quitar?.cofres ?? cambio?.cofres?.length ?? 0,
    llaves: cambio?.quitar?.llaves ?? cambio?.llaves?.length ?? 0,
  });
  const cant = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const cambiosVotantes = [];
  if (esTraidor) {
    /* Expulsado de la casa: el cambio a su insignia verdadera queda pendiente
       hasta el amanecer, igual que el de la fogata roja. Hasta entonces sigue
       con la insignia que llevaba. */
    let expulsion = false;
    if (estado.farol?.[victimaId] && estado.linaje?.[victimaId] && estado.farol[victimaId] !== estado.linaje[victimaId]) {
      victima.cambioInsigniaPendiente = estado.linaje[victimaId];
      expulsion = true;
      eventos.push({ tipo: "expulsion", texto: `${nombreVictima} es expulsado de su casa y al amanecer llevará su insignia verdadera.`, a: victimaId });
    }
    /* Nada se mueve aún: el veredicto guarda lo que se gana y lo que se
       pierde, y se aplica al empezar el turno de cada uno. */
    const cambioVictima = perdido(2, 2);
    const cambioAcusador = ganado(elegirQueNoTenga(yo, "cofres", 2), elegirQueNoTenga(yo, "llaves", 2));
    for (const cid of ac.votantes ?? []) {
      const comp = estado.jugadores[cid];
      if (!comp) continue;
      if (ac.votos[cid] === "si") {
        cambiosVotantes.push({ cid, voto: "si", cambio: ganado(elegirQueNoTenga(comp, "cofres", 1), elegirQueNoTenga(comp, "llaves", 1)) });
      } else if (ac.votos[cid] === "no") {
        cambiosVotantes.push({ cid, voto: "no", cambio: perdido(1, 1) });
      }
    }
    const huboVotos = (ac.votantes ?? []).some((id) => ac.votos[id] === "si" || ac.votos[id] === "no");
    const cola = ac.directa || !huboVotos ? "" : "; los que votaron sí ganan 1 cofre y 1 llave; los que votaron no pierden 1 cofre y 1 llave";
    eventos.push({ tipo: "acusacion", texto: `${nombreAcusador} acusa a ${nombreVictima} de traición: acertó. ${nombreVictima} pierde 2 cofres y 2 llaves; ${nombreAcusador} gana 2 cofres y 2 llaves${cola}.`, a: acusadorId, victima: victimaId, resultado: "acierto", acusacion: ac.id });
    const extra = expulsion ? ` ${nombreVictima} es expulsado de la casa y al amanecer llevará su insignia verdadera.` : "";
    apuntarPanteon(estado, casa, "resolucion", `La acusación contra ${nombreVictima} acertó. ${nombreVictima} pierde 2 cofres y 2 llaves. El acusador gana ${cant(cambioAcusador.cofres.length, "cofre", "cofres")} y ${cant(cambioAcusador.llaves.length, "llave", "llaves")}. ${votosTexto}.${extra}`, { acusacion: ac.id, resultado: "acierto", victima: victimaId });
    avisar(estado, acusadorId, `Tu acusación contra ${nombreVictima} acertó. Mañana ganarás ${cant(cambioAcusador.cofres.length, "cofre", "cofres")} y ${cant(cambioAcusador.llaves.length, "llave", "llaves")}.`);
    avisar(estado, victimaId, `${nombreAcusador} te acusó y acertó. Mañana perderás 2 cofres y 2 llaves.${expulsion ? " Te han expulsado de la casa y al amanecer llevarás tu insignia verdadera." : ""}`);
    for (const c of cambiosVotantes) {
      const voto = c.voto === "si" ? "a favor" : "en contra";
      const n = cuantos(c.cambio);
      const cambio = c.voto === "si"
        ? `Mañana ganarás ${cant(n.cofres, "cofre", "cofres")} y ${cant(n.llaves, "llave", "llaves")}.`
        : `Mañana perderás ${cant(n.cofres, "cofre", "cofres")} y ${cant(n.llaves, "llave", "llaves")}.`;
      avisar(estado, c.cid, `En la acusación de ${nombreAcusador} contra ${nombreVictima} votaste ${voto}. ${cambio}`);
    }
    estado.ultimaAcusacion = {
      dia: estado.dia,
      victima: victimaId,
      victimaNombre: nombreVictima,
      resultado: "acierto",
      directa: !!ac.directa,
      casa,
      cambioVictima: { cofres: 2, llaves: 2, signo: -1 },
      expulsion,
      insigniaNueva: expulsion ? estado.linaje?.[victimaId] ?? null : null,
    };
    const insigniaNuevaAcierto = expulsion ? estado.linaje?.[victimaId] ?? null : null;
    dejarVeredicto(acusadorId, { rol: "acusador", resultado: "acierto", expulsion, insigniaNueva: insigniaNuevaAcierto, cambio: cambioAcusador });
    dejarVeredicto(victimaId, { rol: "victima", resultado: "acierto", expulsion, insigniaNueva: insigniaNuevaAcierto, cambio: cambioVictima });
    for (const cid of ac.votantes ?? []) {
      const voto = miVotoDe(cid);
      const c = cambiosVotantes.find((x) => x.cid === cid);
      dejarVeredicto(cid, { rol: "votante", resultado: "acierto", expulsion, insigniaNueva: insigniaNuevaAcierto, miVoto: voto, cambio: c?.cambio ?? null });
    }
  } else {
    const cambioVictima = ganado(elegirQueNoTenga(victima, "cofres", 1), elegirQueNoTenga(victima, "llaves", 1));
    const cambioAcusador = perdido(2, 2);
    for (const cid of ac.votantes ?? []) {
      const comp = estado.jugadores[cid];
      if (!comp) continue;
      if (ac.votos[cid] === "si") {
        cambiosVotantes.push({ cid, voto: "si", cambio: perdido(1, 1) });
      } else if (ac.votos[cid] === "no") {
        cambiosVotantes.push({ cid, voto: "no", cambio: ganado(elegirQueNoTenga(comp, "cofres", 1), elegirQueNoTenga(comp, "llaves", 1)) });
      }
    }
    const huboVotos = (ac.votantes ?? []).some((id) => ac.votos[id] === "si" || ac.votos[id] === "no");
    const cola = ac.directa || !huboVotos ? "" : "; los que votaron sí pierden 1 cofre y 1 llave; los que votaron no ganan 1 cofre y 1 llave";
    eventos.push({ tipo: "acusacion", texto: `${nombreAcusador} acusa a ${nombreVictima} de traición: falló. ${nombreVictima} gana 1 cofre y 1 llave; ${nombreAcusador} pierde 2 cofres y 2 llaves${cola}.`, a: acusadorId, victima: victimaId, resultado: "fallo", acusacion: ac.id });
    apuntarPanteon(estado, casa, "resolucion", `La acusación contra ${nombreVictima} falló. ${nombreVictima} gana ${cant(cambioVictima.cofres.length, "cofre", "cofres")} y ${cant(cambioVictima.llaves.length, "llave", "llaves")}. El acusador pierde 2 cofres y 2 llaves. ${votosTexto}.`, { acusacion: ac.id, resultado: "fallo", victima: victimaId });
    avisar(estado, acusadorId, `Tu acusación contra ${nombreVictima} falló. Mañana perderás 2 cofres y 2 llaves.`);
    avisar(estado, victimaId, `${nombreAcusador} te acusó y falló. Mañana ganarás ${cant(cambioVictima.cofres.length, "cofre", "cofres")} y ${cant(cambioVictima.llaves.length, "llave", "llaves")}.`);
    for (const c of cambiosVotantes) {
      const voto = c.voto === "si" ? "a favor" : "en contra";
      const n = cuantos(c.cambio);
      const cambio = c.voto === "si"
        ? `Mañana perderás ${cant(n.cofres, "cofre", "cofres")} y ${cant(n.llaves, "llave", "llaves")}.`
        : `Mañana ganarás ${cant(n.cofres, "cofre", "cofres")} y ${cant(n.llaves, "llave", "llaves")}.`;
      avisar(estado, c.cid, `En la acusación de ${nombreAcusador} contra ${nombreVictima} votaste ${voto}. ${cambio}`);
    }
    estado.ultimaAcusacion = {
      dia: estado.dia,
      victima: victimaId,
      victimaNombre: nombreVictima,
      resultado: "fallo",
      directa: !!ac.directa,
      casa,
      cambioVictima: { cofres: cambioVictima.cofres.length, llaves: cambioVictima.llaves.length, signo: 1 },
      expulsion: false,
      insigniaNueva: null,
    };
    dejarVeredicto(acusadorId, { rol: "acusador", resultado: "fallo", expulsion: false, insigniaNueva: null, cambio: cambioAcusador });
    dejarVeredicto(victimaId, { rol: "victima", resultado: "fallo", expulsion: false, insigniaNueva: null, cambio: cambioVictima });
    for (const cid of ac.votantes ?? []) {
      const voto = miVotoDe(cid);
      const c = cambiosVotantes.find((x) => x.cid === cid);
      dejarVeredicto(cid, { rol: "votante", resultado: "fallo", expulsion: false, insigniaNueva: null, miVoto: voto, cambio: c?.cambio ?? null });
    }
  }
  /* Quien se abstuvo no gana ni pierde. */
  for (const cid of ac.votantes ?? []) {
    if (ac.votos[cid] === "si" || ac.votos[cid] === "no") continue;
    avisar(estado, cid, `En la acusación de ${nombreAcusador} contra ${nombreVictima} te abstuviste.`);
  }
  ac.resuelta = true;
}

/* Aplica el resultado de los veredictos pendientes cuando le llega el turno
   al jugador: lo ganado entra en el arcón y lo perdido sale de él. Lo que
   gana o pierde queda guardado en el propio veredicto para enseñarlo. */
function aplicarVeredictos(estado, jugadorId) {
  const yo = estado.jugadores?.[jugadorId];
  if (!yo) return;
  for (const v of yo.veredictosPendientes ?? []) {
    if (!v || v.aplicado !== false) continue;
    const c = v.cambio;
    if (c) {
      if (c.signo > 0) {
        for (const clase of ["cofres", "llaves"]) {
          for (const n of c[clase] ?? []) {
            if (!yo.estante[clase].includes(n)) yo.estante[clase].push(n);
          }
        }
      } else if (c.signo < 0) {
        for (const clase of ["cofres", "llaves"]) {
          const n = Number(c.quitar?.[clase]) || 0;
          const arr = yo.estante?.[clase] ?? [];
          const quitados = [];
          for (let i = 0; i < n && arr.length; i++) {
            quitados.push(arr.splice(Math.floor(tirar() * arr.length), 1)[0]);
          }
          c[clase] = quitados;
        }
        delete c.quitar;
      }
    }
    v.aplicado = true;
  }
}

const olimpo = {
  id: "olimpo",
  nombre: "Olimpo de los Dioses",
  /* Provisional: la mesa se abre con uno solo para revisar pantallas y
     mecánicas sin bots (un bot no sabría jugar a esto). La partida de verdad
     empieza con dos, y basta con devolver esto a 2. */
  min: 1,
  max: 8,
  /* Olimpo es individual: cada uno valida su tabla por su cuenta, así que el
     vestíbulo no ofrece todos-contra-todos ni equipos. */
  sinPersonalizacion: true,
  /* El tablero ya lleva su propia franja con el día y los dracmas: la
     plataforma no pone encima el aviso de turno. */
  sinAvisoTurno: true,
  resumen:
    "Cinco dioses, doce salas y dracmas por turnos. Finge tu linaje y resuelve la matriz antes que nadie.",

  crear({ jugadores }) {
    const cuadro = cuadroParaEstado(prepararCuadro());
    /* R24: los asientos se barajan al empezar la partida; desde ahí el orden
       rota un puesto cada amanecer. */
    const orden = barajar(
      jugadores.map((j) => j.id),
      azarDe(cuadro.semilla ?? nuevaSemilla())
    );
    const linaje = sortearLinajes(orden, nuevaSemilla());

    const estado = {
      cuadro,
      /* Los bots de la mesa, para que el motor los mueva él mismo (ver
         `moverBots`): en Olimpo no hay turno de bot que la plataforma empuje. */
      bots: jugadores.filter((j) => j.esBot).map((j) => j.id),
      dia: 1,
      fase: "farol",
      linaje,
      farol: Object.fromEntries(orden.map((id) => [id, null])),
      cambios: Object.fromEntries(orden.map((id) => [id, null])),
      farolDesde: Object.fromEntries(orden.map((id) => [id, null])),
      /* Nombre griego con el que se muestra cada uno (si ha elegido). */
      apodos: {},
      /* Nombres ya fijados al encender la insignia. */
      apodosFijos: {},
      /* Quién ha entrado en cada sala hoy y qué se ha llevado. */
      cronica: [],
      /* Crónica pública del panteón, por casa y por día. */
      cronicaPanteon: [],
      /* Último resultado de acusación, para el aviso de inicio de turno. */
      ultimaAcusacion: null,
      /* El primero en jugar se sortea al empezar (R24): no depende de quién
         creó la mesa. Desde ahí el orden rota un puesto cada amanecer. */
      inicio: Math.floor(tirar() * orden.length),
      hechos: [],
      acusaciones: [],
      orden,
      nombres: Object.fromEntries(jugadores.map((j) => [j.id, j.nombre])),
      salas: [],
      /* Lo que la noche se llevó y vuelve a la mesa al amanecer (R81). */
      mesa: { dracmas: 0 },
      noche: null,
      jugadores: Object.fromEntries(orden.map((id) => [id, jugadorNuevo()])),
      final: null,
      rectaFinal: null,
    };

    /* Cada humano entra con su nombre griego ya puesto. */
    repartirApodos(estado);

    /* El reparto del día 1 ya está hecho cuando la mesa abre: los faroles se
       encienden mirando lo que hay, no antes. */
    nuevoDia(estado);
    /* En el taller no se empieza encendiendo faroles: la mesa abre de día y
       cada uno lleva la insignia de su linaje. */
    if (MODO_TALLER) {
      estado.fase = "dia";
      for (const id of orden) {
        estado.farol[id] = linaje[id];
        estado.cambios[id] = estado.dia;
        estado.farolDesde[id] = estado.dia;
      }
    }
    return estado;
  },

  /* La plataforma acepta acciones de cualquiera mientras esto devuelva null
     (R64, R84). El turno del día viaja en `publica.turno`. */
  turno() {
    return null;
  },

  /* Para que jugarBots pueda mover bots con delays y persistencia. */
  botPendiente(estado) {
    normalizar(estado);
    return pendienteDeBot(estado);
  },

  revivir(estado) {
    normalizar(estado);
    return estado;
  },

  /* Encender o apagar el modo taller. Las pruebas lo apagan para correr con
     las reglas de verdad; el servidor lo deja encendido mientras se hacen las
     salas. */
  taller(valor) {
    MODO_TALLER = valor !== false;
    return MODO_TALLER;
  },

  /* Reloj inyectable para las pruebas de la recta final. */
  reloj(fn) {
    AHORA = typeof fn === "function" ? fn : () => Date.now();
  },

  legales(estado, jugadorId) {
    normalizar(estado);
    if (estado.final) return [];
    const yo = estado.jugadores[jugadorId];
    if (!yo) return [];

    /* R124: en la recta final lo único que se puede hacer es empezar tu
       cuenta atrás y, ya empezada, presentar los altares. */
    activarRectaFinal(estado);
    if (estado.rectaFinal) {
      const r = estado.rectaFinal.jugadores[jugadorId];
      if (!r || r.terminado) return [];
      if (!r.empezado) return [{ tipo: "empezar_recta", libre: true, texto: "Empezar la cuenta atrás" }];
      return [{ tipo: "salir_olimpo", libre: true, texto: "Salir del Olimpo" }];
    }

    /* La pantalla del botín es modal: mientras esté abierta, lo único que se
       puede hacer es cerrarla (también de noche, aunque la partida siga). */
    if (yo.ultimoBotin) return [{ tipo: "continuar", libre: true, texto: "Continuar" }];

    if (estado.fase === "farol") {
      const dioses = diosesEnMesa(estado).filter((dios) =>
        estado.farolAjenoObligatorio ? dios !== estado.linaje?.[jugadorId] : true
      );
      const faroles = estado.farol[jugadorId]
        ? []
        : dioses.map((dios) => ({ tipo: "farol", dios, texto: `Insignia de ${dios}` }));
      return [...faroles, ...accionesApodo(estado, jugadorId)];
    }

    /* Mesas que se quedaron en la fase de noche vieja: eligen todas a la vez. */
    if (estado.fase === "escondite") return accionesEscondite(estado, jugadorId);

    const acciones = [];

    /* R84: abrir cofres no gasta turno ni espera a nadie. */
    for (const numero of abribles(estado, jugadorId)) {
      const cofre = estado.cuadro.cofres.find((c) => c.numero === numero);
      acciones.push({
        tipo: "abrir_cofre",
        numero,
        texto: `Abrir el cofre ${numero} (${cofre?.color ?? "sin color"})`,
      });
    }

    /* Fragua: fundir dos piezas iguales en una que falta. Cuesta 2 dracmas. */
    if (fraguable(estado, jugadorId, "cofre")) {
      acciones.push({ tipo: "fraguar", clase: "cofre", libre: true, texto: `Forjar cofre (${COSTE_FORJA} dracmas)` });
    }
    if (fraguable(estado, jugadorId, "llave")) {
      acciones.push({ tipo: "fraguar", clase: "llave", libre: true, texto: `Forjar llave (${COSTE_FORJA} dracmas)` });
    }

    /* Objetos: usar uno de la bolsa. Las Manos solo se usan antes de elegir
       caseta y si no están ya activas para esta noche (R44). */
    const objetosPasivos = new Set([]);
    for (const clave of yo.bolsa?.objetos ?? []) {
      if (objetosPasivos.has(clave)) continue;
      if (clave === "manos" && (yo.escondite || yo.roboPermitido)) continue;
      /* El Velo de Nix solo vale una vez por noche. */
      if (clave === "enmascarar" && (yo.veloArmado || yo.casetaFalsa)) continue;
      /* La Balanza de Temis espera a que se gaste en la acusación directa. */
      if (clave === "balanza" && yo.acusacionDirectaGratis) continue;
      if ((clave === "escudo" || clave === "daga") && (yo.escondite || yo.escudoNoche || yo.dagaNoche)) continue;
      if (clave === "mascara" && (yo.espejoArmado || yo.mascaraArmada)) continue;
      if (clave === "espejo" && (yo.mascaraArmada || yo.espejoArmado)) continue;
      /* La Antorcha de Hestia solo se usa dentro de una sala, como el Hilo. */
      if (clave === "antorcha") {
        if (!yo.sala || !(estado.salas ?? []).some((s) => s.id === yo.sala)) continue;
        acciones.push({ tipo: "usar_objeto", objeto: "antorcha", libre: true, sala: yo.sala, texto: `Usar ${NOMBRE_OBJETO.antorcha ?? "antorcha"}` });
        continue;
      }
      acciones.push({ tipo: "usar_objeto", objeto: clave, libre: true, texto: `Usar ${NOMBRE_OBJETO[clave] ?? clave}` });
    }

    /* Acusar de traición: disponible para todos los que comparten farol, fuera
       de turno, como los objetos. */
    const enSalaAcusar = enSuSala(estado, jugadorId);
    /* Una persona acusada hoy ya no puede ser acusada otra vez ese día. */
    const acusadosHoy = new Set((estado.acusaciones ?? []).map((a) => a.victima));
    if (enSalaAcusar.some((id) => !acusadosHoy.has(id)) && !esFarsante(estado, jugadorId) && yo.acusacionDia !== estado.dia) {
      if ((yo.dracmas ?? 0) >= 2) {
        acciones.push({ tipo: "acusar_impostor", libre: true, texto: "Acusar de traición (mesa, 2 dracmas)" });
      }
      if ((yo.dracmas ?? 0) >= 4 || tieneObjeto(yo, "balanza") || yo.acusacionDirectaGratis) {
        acciones.push({ tipo: "acusar_directo", libre: true, texto: "Acusar de traición (directa, 4 dracmas)" });
      }
    }
    /* Retar: un farsante puede retar a cualquiera de su sala una vez al día.
       Si el otro también es farsante, acierta siempre. Si es un hermano,
       pierde siempre. El que gana le quita un cofre o una llave al que
       pierde. */
    if (esFarsante(estado, jugadorId) && yo.retoDia !== estado.dia) {
      for (const otro of enSuSala(estado, jugadorId)) {
        acciones.push({ tipo: "retar", libre: true, victima: otro, texto: `Retar a ${nombreDe(estado, otro)} · 1 dracma` });
      }
    }
    /* Votar acusaciones pendientes en las que participa. */
    for (const ac of estado.acusaciones ?? []) {
      if (ac.resuelta) continue;
      if (!ac.votantes.includes(jugadorId)) continue;
      if (ac.votos[jugadorId] !== undefined) continue;
      acciones.push({ tipo: "votar_acusacion", acusacion: ac.id, libre: true, texto: `Votar acusación de ${nombreDe(estado, ac.acusador)}` });
    }

    /* Fogata verde: recoger el regalo del dios. */
    if (yo.regaloVerde) {
      const r = yo.regaloVerde;
      acciones.push({ tipo: "recoger_regalo", libre: true, texto: `Guardar ${r.clase} ${r.numero} en la bolsa` });
    }
    /* Fogata azul: recoger el regalo (una sala más mañana). */
    if (yo.regaloAzul) {
      acciones.push({ tipo: "recoger_regalo_azul", libre: true, texto: "Recoger el regalo de la fogata azul" });
    }

    /* Preguntar a los hermanos por un cofre o llave: cuesta 1 dracma. */
    const hermanosPreg = hermanosDe(estado.linaje ?? {}, jugadorId);
    if (hermanosPreg.length) {
      acciones.push({ tipo: "preguntar_ubicacion", libre: true, texto: "Preguntar a tus hermanos · 1 dracma" });
    }

    /* Sospechas: se guardan en cualquier momento y no gastan turno. */
    acciones.push({ tipo: "marcar_sospechas", libre: true, texto: "Guardar sospechas" });
    if ((yo.recompensasPendientes ?? []).length) {
      acciones.push({ tipo: "ver_recompensas", libre: true, texto: "Ver recompensas" });
    }
    if ((yo.veredictosPendientes ?? []).some((v) => v.aplicado === false)) {
      acciones.push({ tipo: "aplicar_veredictos", libre: true, texto: "Ver el veredicto" });
    }
    if ((yo.veredictosPendientes ?? []).length) {
      acciones.push({ tipo: "cerrar_veredictos", libre: true, texto: "Entendido" });
    }
    if (yo.cristalVisto?.jugadorId) {
      acciones.push({ tipo: "ver_cristal", libre: true, texto: "Ver el Cristal Revelador" });
    }

    /* Fogata roja: el cambio obligatorio de insignia está disponible para
       todos los obligados, aunque no sea su turno, para que puedan elegir
       antes de pasar la noche. */
    const obligadoPreTurno = (estado.fogataRojaObligados ?? []).includes(jugadorId);
    if (obligadoPreTurno && puedeCambiarFarol(estado, jugadorId).puede) {
      for (const dios of diosesEnMesa(estado)) {
        if (dios === estado.farol[jugadorId]) continue;
        acciones.push({ tipo: "cambiar_farol", dios, texto: `Cambiar el farol a ${dios}` });
      }
    }

    if (turnoDia(estado) !== jugadorId) return acciones;

    /* R57–R61: salir del Olimpo. Va antes que las salas porque se puede
       presentar la tabla sin haber entrado en ninguna, y no gasta jugada. */
    if (salidaOlimpo(estado, jugadorId).puede) {
      acciones.push({ tipo: "salir_olimpo", libre: true, texto: "Salir del Olimpo" });
    }

    /* Entrar en una sala encantada por el Hilo de Ariadna deja la visita
       bloqueada: lo único que queda es cerrarla. */
    if (yo.hiloBloqueado) {
      return [...acciones, { tipo: "cerrar_sala", libre: true, sala: yo.sala, texto: "Finalizar prueba" }];
    }

    /* R33: la caseta es lo último del turno. Con las salas del día gastadas,
       el turno no pasa hasta que elijas dónde duermes. El cambio opcional de
       insignia sigue disponible aquí: es en «Acciones libres» donde se ve. */
    if (yo.entroHoy) {
      return [...acciones, ...accionesEscondite(estado, jugadorId), ...accionesCambioInsignia(estado, jugadorId)];
    }

    /* R57: con todos los augurios ya no se ofrecen salas ni pruebas. Solo
       queda salir del Olimpo o, si la salida está en castigo, pasar el día. */
    if (todosAugurios(estado, jugadorId)) {
      acciones.push({ tipo: "ahorrar", texto: "Pasar el día" });
      return acciones;
    }

    if (yo.reto) {
      /* El pulso se juega con la mano, no con un botón: la acción va libre y
         lleva las tres paradas. */
      acciones.push({ tipo: "parar", libre: true, texto: "Parar el pulso" });
      return acciones;
    }

    if (yo.saqueo) {
      /* R92: ya está dentro. Solo falta decir qué tres escondites registra. */
      acciones.push({ tipo: "saquear", libre: true, texto: "Registrar los escondites" });
      return acciones;
    }

    if (yo.balanza) {
      /* Balanza: los dos montones se ven; falta decir cuál te llevas. */
      acciones.push({ tipo: "elegir_balanza", libre: true, texto: "Elegir montón" });
      return acciones;
    }

    if (yo.eco) {
      /* El eco se repite con la mano: la acción va libre y lleva los toques. */
      acciones.push({ tipo: "eco", libre: true, texto: "Repetir el eco" });
      return acciones;
    }

    if (yo.peso) {
      /* La pesada, igual: las dos rondas viajan en la acción. */
      acciones.push({ tipo: "pesar", libre: true, texto: "Pesar la ofrenda" });
      return acciones;
    }

    /* El nombre griego, al empezar el turno y fuera de las salas. */
    acciones.push(...accionesApodo(estado, jugadorId));

    /* R116: el día se acaba al gastar tu tope de salas, que es dos con la
       insignia de tu padre y una de farol. */
    const sinSalas = yo.entroHoy || yo.entradas >= salasDelDia(estado, jugadorId);

    for (const sala of estado.salas) {
      if (sinSalas) break;
      if (yo.visitadas?.includes(sala.id)) continue;
      const suya = sala.llaveDe === jugadorId && yo.llavesSala.includes(sala.id);
      const libre = !sala.premium || sala.abierta || suya;
      if (!libre) continue;
      acciones.push({
        tipo: "entrar_sala",
        sala: sala.id,
        texto: sala.premium && suya ? `${sala.nombre} · con tu llave de sala` : sala.nombre,
      });
    }

    /* R87: la compra va antes de buscar, por orden de turno, y no gasta la
       jugada. Una llave por sala y por día. */
    if (!sinSalas) {
      for (const sala of estado.salas) {
        if (yo.visitadas?.includes(sala.id)) continue;
        if (!sala.premium || sala.llaveDe || sala.abierta) continue;
        if (yo.dracmas < sala.coste) continue;
        acciones.push({
          tipo: "comprar_llave",
          sala: sala.id,
          texto: `Llave de sala: ${sala.nombre} · ${sala.coste} dracmas`,
        });
      }
    }

    acciones.push(...accionesCambioInsignia(estado, jugadorId));

    if (yo.padreRegalo) {
      acciones.push({ tipo: "agradecer_padre", libre: true, texto: "Gracias, padre" });
    }
    acciones.push({ tipo: "ahorrar", texto: "No entrar en ninguna sala" });
    return acciones;
  },

  /* La jugada de una persona. Los bots los empuja jugarBots en la plataforma. */
  aplicar(estado, jugadorId, accion) {
    const salida = olimpo.aplicarUno(estado, jugadorId, accion);
    activarRectaFinal(estado);
    return salida;
  },

  aplicarUno(estado, jugadorId, accion) {
    normalizar(estado);
    const eventos = [];
    const yo = estado.jugadores[jugadorId];
    if (!yo || estado.final) return { estado, eventos };

    const nombre = nombreDe(estado, jugadorId);

    console.log("[OLIMPO] aplicar", jugadorId, accion?.tipo, JSON.stringify(accion));

    /* R124: la recta final. La partida está parada; solo hay empezar y salir. */
    activarRectaFinal(estado);
    if (estado.rectaFinal) {
      const rf = estado.rectaFinal;
      const r = rf.jugadores?.[jugadorId];
      if (!r || r.terminado) return { estado, eventos };
      if (accion?.tipo === "empezar_recta") {
        if (!r.empezado) {
          r.empezado = AHORA();
          if (esBot(estado, jugadorId)) r.esperaMs = 30000 + Math.floor(Math.random() * 60000);
          else avisar(estado, jugadorId, "Tu cuenta atrás ha empezado. Resuelve los altares y pulsa «Salir del Olimpo» cuando los tengas.");
          eventos.push({ tipo: "recta_empezada", texto: `${nombre} empieza su cuenta atrás para resolver los altares.`, a: jugadorId });
        }
        return { estado, eventos };
      }
      if (accion?.tipo === "salir_olimpo") {
        if (!r.empezado || r.terminado) return { estado, eventos };
        if (!altaresCuadran(estado, accion.altares)) {
          r.fallos += 1;
          avisar(estado, jugadorId, `El Olimpo no te abre la puerta: tus altares no cuadran. Sumas 2 minutos a tu tiempo (llevas ${r.fallos} ${r.fallos === 1 ? "fallo" : "fallos"}).`);
          return { estado, eventos };
        }
        const ahora = AHORA();
        r.terminado = ahora;
        r.tiempoMs = Math.max(0, ahora - r.empezado) + r.fallos * MS_FALLO_RECTA;
        avisar(estado, jugadorId, `Has salido del Olimpo. Tu tiempo es de ${tiempoTexto(r.tiempoMs)}. Ya puedes ver los resultados.`);
        eventos.push({ tipo: "salida", texto: `${nombre} ha resuelto los altares y ha salido del Olimpo.`, a: jugadorId });
        if (estado.orden.every((id) => rf.jugadores[id]?.terminado)) finalizarRecta(estado);
        return { estado, eventos };
      }
      return { estado, eventos };
    }

    /* Cerrar la pantalla del botín vale en cualquier fase y no toca el juego. */
    if (accion?.tipo === "continuar") {
      yo.ultimoBotin = null;
      yo.sala = null;
      return { estado, eventos };
    }

    /* El nombre griego con el que te ve la mesa. Se cambia al empezar el día,
       antes de gastar las salas, y no gasta la jugada. */
    if (accion?.tipo === "apodo") {
      const nuevo = String(accion.nombre ?? "");
      if (!NOMBRES_GRIEGOS.includes(nuevo) || yo.entroHoy) return { estado, eventos };
      if ((estado.bots ?? []).includes(jugadorId)) return { estado, eventos };
      if (estado.apodosFijos?.[jugadorId]) return { estado, eventos };
      const ocupado = estado.orden.some(
        (id) => id !== jugadorId && estado.apodos?.[id] === nuevo
      );
      if (ocupado) return { estado, eventos };
      const antes = nombre;
      estado.apodos ??= {};
      estado.apodos[jugadorId] = nuevo;
      eventos.push({
        tipo: "apodo",
        texto: `${antes} se hace llamar ${nuevo} en el Olimpo.`,
        a: jugadorId,
      });
      return { estado, eventos };
    }

    if (estado.fase === "farol") {
      if (accion?.tipo !== "farol") return { estado, eventos };
      if (estado.farol[jugadorId] || !diosesEnMesa(estado).includes(accion.dios))
        return { estado, eventos };
      if (estado.farolAjenoObligatorio && accion.dios === estado.linaje?.[jugadorId])
        return { estado, eventos };

      estado.farol[jugadorId] = accion.dios;
      estado.cambios[jugadorId] = estado.dia;
      estado.farolDesde[jugadorId] = estado.dia;
      /* Con la insignia encendida, el nombre queda guardado para siempre. */
      estado.apodosFijos ??= {};
      estado.apodosFijos[jugadorId] = true;
      eventos.push({
        tipo: "farol",
        texto: `${nombre} enciende la insignia de ${accion.dios}.`,
        a: jugadorId,
      });

      if (todosFaroles(estado)) {
        estado.fase = "dia";
        estado.farolAjenoObligatorio = false;
        for (const dios of diosesEnMesa(estado)) {
          const gente = estado.orden.filter((id) => (estado.farol?.[id] ?? null) === dios).map((id) => nombreDe(estado, id));
          if (gente.length) apuntarPanteon(estado, dios, "sala", `En la casa de ${dios}: ${gente.join(", ")}.`);
        }
        eventos.push({ tipo: "dia", texto: "Los faroles arden: el Olimpo abre sus puertas." });
      }
      return { estado, eventos };
    }

    /* El escondite es simultáneo y secreto (R41, R64): no hay turno, y el
       evento no dice dónde duerme nadie. Salvo el farsante, que elige su
       caseta **a la vista** (R122): la suya se dice en voz alta. */
    if (estado.fase === "escondite") {
      /* R117: el farsante elige a quién roba antes de dormir, y puede
         arrepentirse mientras no elija caseta. No se anuncia: el robado lo ve
         en su bolsa al amanecer. */
      if (accion?.tipo === "robar") {
        if ((!esFarsante(estado, jugadorId) && !yo.roboPermitido) || yo.escondite) return { estado, eventos };
        if (!enSuSala(estado, jugadorId).includes(accion.victima)) return { estado, eventos };
        yo.robo ??= [];
        const i = yo.robo.indexOf(accion.victima);
        if (i >= 0) yo.robo.splice(i, 1);
        else if (yo.robo.length < ROBO_MAXIMO) yo.robo.push(accion.victima);
        return { estado, eventos };
      }
      if (accion?.tipo !== "esconderse" || yo.escondite) return { estado, eventos };
      const caseta = CASETAS.find((c) => c.id === accion.caseta);
      if (!caseta) return { estado, eventos };

      yo.escondite = caseta.id;
      /* Si el Velo de Nix quedó armado (usado de día), al elegir caseta se
         pone la caseta falsa ahora. */
      if (yo.veloArmado) {
        const otras = CASETAS.filter((c) => c.id !== yo.escondite);
        const falsa = otras[Math.floor(Math.random() * otras.length)] ?? null;
        yo.casetaFalsa = falsa?.id ?? null;
        yo.veloArmado = false;
        if (falsa) avisar(estado, jugadorId, "El Velo de Nix te cubre: esta noche tus hermanos no verán dónde duermes.");
      }
      const deFarol = esFarsante(estado, jugadorId);
      eventos.push(
        deFarol
          ? {
              tipo: "escondite",
              texto: `${nombre} se acuesta en ${nombreCaseta(caseta.id)}, a la vista de todos.`,
              a: jugadorId,
            }
          : { tipo: "escondite", texto: `${nombre} se retira a dormir.`, a: jugadorId }
      );

      if (estado.orden.every((id) => estado.jugadores[id].escondite)) cerrarNoche(estado, eventos);
      return { estado, eventos };
    }

    /* R57–R61: salir del Olimpo. Se presenta la tabla entera; si cuadra, la
       partida termina y sales ganando. Si falla, quedas dos días bloqueado. */
    if (accion?.tipo === "salir_olimpo") {
      if (!salidaOlimpo(estado, jugadorId).puede) return { estado, eventos };
      if (!altaresCuadran(estado, accion.altares)) {
        yo.salidaFallidaDia = estado.dia;
        avisar(estado, jugadorId, `El Olimpo no te abre la puerta: tus altares no cuadran. Podrás probar otra vez el día ${estado.dia + 2}.`);
        eventos.push({
          tipo: "salida_fallida",
          texto: `${nombre} presenta sus altares al Olimpo; la puerta no se abre.`,
        });
        return { estado, eventos };
      }
      /* R61: solo gana el primero que valida. El resto queda detrás, por
         pistas abiertas, y la partida se cierra al momento. */
      const demas = puestos(estado).filter((f) => f.jugadorId !== jugadorId);
      estado.final = {
        puestos: [
          { jugadorId, puntos: yo.abiertos.length, puesto: 1 },
          ...demas.map((f) => ({ ...f, puesto: f.puesto + 1 })),
        ],
      };
      eventos.push({
        tipo: "salida",
        texto: `${nombre} presenta la tabla entera y sale del Olimpo: gana la partida.`,
      });
      return { estado, eventos };
    }

    /* R84: abrir un cofre con su llave no gasta turno y vale en cualquier
       momento del día. Entrega la pista al cuaderno. El cofre y la llave se
       quedan en el arcón como usados: no se vuelven a abrir, pero sirven para
       forjar. */
    if (accion?.tipo === "abrir_cofre") {
      const numero = Number(accion.numero);
      if (!abribles(estado, jugadorId).includes(numero)) return { estado, eventos };

      const pista = estado.cuadro.pistas.find((p) => p.numero === numero);
      if (!pista) return { estado, eventos };

      /* Cofre y llave salen del estante y quedan como usados: no se abren
         más, pero siguen en el arcón y sirven para forjar. */
      yo.usados ??= { cofres: [], llaves: [] };
      for (const campo of ["cofres", "llaves"]) {
        for (const caja of [yo.estante, yo.bolsa]) {
          if (quitarDe(caja[campo], numero)) break;
        }
        yo.usados[campo].push(numero);
      }
      if (!yo.abiertos.includes(numero)) yo.abiertos.push(numero);
      if (!yo.cuaderno.some((c) => c.numero === numero)) yo.cuaderno.push({ numero, texto: pista.texto, origen: "cofre" });
      eventos.push({
        tipo: "cofre",
        texto: `${nombre} abre el cofre ${numero} y copia su pista.`,
        a: jugadorId,
      });
      return { estado, eventos };
    }

    /* Fragua: seleccionas 2 piezas iguales o 3 diferentes y las fundes en una
       que te falta. Cada forja cuesta 2 dracmas. */
    if (accion?.tipo === "fraguar") {
      const clase = accion.clase === "llave" ? "llave" : "cofre";
      const campo = clase === "llave" ? "llaves" : "cofres";
      if ((yo.dracmas ?? 0) < COSTE_FORJA) return { estado, eventos };
      yo.usados ??= { cofres: [], llaves: [] };
      const cajas = [yo.bolsa, yo.estante, yo.usados];
      const numeros = (accion.numeros ?? []).map(Number).filter((n) => Number.isFinite(n));
      if (numeros.length < 2) return { estado, eventos };
      const allSame = numeros.every((n) => n === numeros[0]);
      if (!allSame && numeros.length < 3) return { estado, eventos };
      // check availability
      const counts = new Map();
      for (const caja of cajas) for (const n of caja[campo]) counts.set(n, (counts.get(n) ?? 0) + 1);
      const needed = new Map();
      for (const n of numeros) needed.set(n, (needed.get(n) ?? 0) + 1);
      for (const [n, c] of needed) {
        if ((counts.get(n) ?? 0) < c) return { estado, eventos };
      }
      /* El número forjado es uno que no tenga ya de esa clase. Se prefiere el
         que tampoco tenga su augurio ni la pieza de la otra clase; si no, vale
         cualquier pieza que falte. Solo se bloquea con toda la clase completa. */
      const enInv = new Set();
      for (const caja of cajas) for (const n of caja[campo]) enInv.add(n);
      const otherCampo = campo === "cofres" ? "llaves" : "cofres";
      const otherNums = new Set();
      for (const caja of cajas) for (const n of caja[otherCampo]) otherNums.add(n);
      const conocidos = auguriosTiene(yo);
      const total = estado.cuadro?.pistas?.length ?? 0;
      const faltan = [];
      for (let n = 1; n <= total; n++) if (!enInv.has(n)) faltan.push(n);
      const target =
        faltan.find((n) => !conocidos.has(n) && !otherNums.has(n)) ??
        faltan.find((n) => !conocidos.has(n)) ??
        faltan[0] ??
        null;
      if (target === null) return { estado, eventos };
      // remove
      for (const [n, c] of needed) {
        let rem = c;
        for (const caja of cajas) {
          while (rem > 0 && quitarDe(caja[campo], n)) rem--;
        }
      }
      yo.dracmas = (yo.dracmas ?? 0) - COSTE_FORJA;
      yo.estante[campo].push(target);
      eventos.push({
        tipo: "fragua",
        texto: `${nombre} forja un ${clase} nuevo por ${COSTE_FORJA} dracmas.`,
        a: jugadorId,
      });
      return { estado, eventos };
    }

    /* El aviso de turno ya ha enseñado los premios: se borran. */
    if (accion?.tipo === "ver_recompensas") {
      yo.recompensasPendientes = [];
      return { estado, eventos };
    }

    /* El veredicto se aplica al empezar el turno del jugador: lo ganado
       entra en el arcón y lo perdido sale. */
    if (accion?.tipo === "aplicar_veredictos") {
      aplicarVeredictos(estado, jugadorId);
      return { estado, eventos };
    }

    /* El veredicto ya se ha enseñado: se borra. */
    if (accion?.tipo === "cerrar_veredictos") {
      aplicarVeredictos(estado, jugadorId);
      yo.veredictosPendientes = [];
      return { estado, eventos };
    }

    /* El aviso del Cristal ya ha enseñado el linaje: se borra. */
    if (accion?.tipo === "ver_cristal") {
      yo.cristalVisto = null;
      return { estado, eventos };
    }

    /* Sospechas: cada toque guarda la insignia de ese semidiós al momento. Hay
       una apuesta por semidiós y día; mañana se puede cambiar una vez. El
       servidor solo devuelve el número de aciertos, nunca cuáles son. */
    if (accion?.tipo === "marcar_sospechas" || accion?.tipo === "acertar_sospechas") {
      const sos = accion.sospechas ?? {};
      const otros = estado.orden.filter((id) => id !== jugadorId);
      yo.sospechas ??= {};
      yo.sospechasHechas ??= {};
      let aplicado = false;
      /* Hasta 4 cambios de sospecha por día en total (no uno por semidiós). */
      const cambiosHoy = Object.keys(yo.sospechasHechas ?? {}).filter((k) => yo.sospechasHechas[k] === estado.dia).length;
      let cambiosEnEstePase = 0;
      for (const id of otros) {
        const dios = sos[id] ?? null;
        if (!dios) continue;
        /* Un toque por semidiós al día: el elegido ya no se cambia hasta mañana. */
        if (yo.sospechasHechas[id] === estado.dia) continue;
        /* Tocar la insignia que ya tenías no gasta el intento del día. */
        if (yo.sospechas[id] === dios) continue;
        /* Límite diario: 4 cambios en total. */
        if (cambiosHoy + cambiosEnEstePase >= 4) continue;
        yo.sospechas[id] = dios;
        yo.sospechasHechas[id] = estado.dia;
        aplicado = true;
        cambiosEnEstePase++;
      }
      if (!aplicado) return { estado, eventos };
      let aciertos = 0;
      for (const id of otros) {
        if (yo.sospechas[id] && yo.sospechas[id] === estado.linaje?.[id]) aciertos++;
      }
      yo.aciertosSospechas = aciertos;
      yo.sospechasDia = estado.dia;
      revisarPremiosSospechas(estado, jugadorId, aciertos);
      return { estado, eventos };
    }
    if (accion?.tipo === "recoger_regalo_azul") {
      const r = yo.regaloAzul;
      if (!r) return { estado, eventos };
      yo.regaloAzul = null;
      yo.bonusSalasManana = (yo.bonusSalasManana ?? 0) + 1;
      yo.bonusSalasMotivosManana ??= [];
      yo.bonusSalasMotivosManana.push(`fogata azul en el panteón de ${r.dios}`);
      avisar(estado, jugadorId, "Regalo de la fogata azul: mañana tendrás una sala más.");
      eventos.push({ tipo: "regalo", texto: `${nombre} recoge el regalo de la fogata azul: una sala más mañana.` });
      return { estado, eventos };
    }
    if (accion?.tipo === "preguntar_ubicacion") {
      const clase = accion?.clase === "llave" ? "llave" : accion?.clase === "cofre" ? "cofre" : null;
      const numero = Number(accion?.numero);
      if (!clase || !Number.isInteger(numero) || numero < 1) {
        return { estado, eventos };
      }
      const yo = estado.jugadores?.[jugadorId];
      if (!yo || (yo.dracmas ?? 0) < 1) {
        avisar(estado, jugadorId, "Necesitas 1 dracma para preguntar.");
        return { estado, eventos };
      }
      yo.dracmas -= 1;
      const hermanos = hermanosDe(estado.linaje ?? {}, jugadorId);
      /* Notificación a todos los hermanos. */
      for (const hid of hermanos) {
        avisar(estado, hid, `${nombreDe(estado, jugadorId)} pregunta dónde está el ${clase} ${numero}.`);
      }
      const ubic = ubicacionPieza(estado, numero, clase);
      /* El primero que sepa la respuesta responde y gana 1 dracma. */
      let respondio = null;
      for (const hid of hermanos) {
        if (hermanoSabe(estado, hid, ubic)) { respondio = hid; break; }
      }
      if (respondio) {
        const yoResp = estado.jugadores?.[respondio];
        if (yoResp) yoResp.dracmas = (yoResp.dracmas ?? 0) + 1;
        const donde =
          ubic?.tipo === "jugador"
            ? ubic.id === respondio
              ? "lo tiene él"
              : `lo tiene ${ubic.nombre}`
            : ubic?.nombre ?? "no se sabe dónde está";
        avisar(estado, jugadorId, `${nombreDe(estado, respondio)} responde: ${donde}. (+1 dracma para ${nombreDe(estado, respondio)})`);
        avisar(estado, respondio, `Respondiste primero a la pregunta del ${clase} ${numero}: +1 dracma.`);
      } else {
        avisar(estado, jugadorId, `Ningún hermano sabe dónde está el ${clase} ${numero}.`);
      }
      return { estado, eventos };
    }

    if (accion?.tipo === "recoger_regalo") {
      const r = yo.regaloVerde;
      if (!r) return { estado, eventos };
      const clave = r.clase === "cofre" ? "cofres" : "llaves";
      yo.bolsa[clave].push(r.numero);
      yo.regaloVerde = null;
      yo.ultimoRegaloRecogidoDia = estado.dia;
      estado.cronica ??= [];
      estado.cronica.push({
        dia: estado.dia,
        sala: null,
        salaNombre: "Altar",
        jugadorId,
        nombre: nombreDe(estado, jugadorId),
        insignia: estado.farol?.[jugadorId] ?? estado.linaje?.[jugadorId] ?? null,
        tipo: "regalo",
        botin: { cofres: r.clase === "cofre" ? [r.numero] : [], llaves: r.clase === "llave" ? [r.numero] : [], dracmas: 0, objetos: [] },
        gana: true,
      });
      eventos.push({ tipo: "regalo", texto: `${nombre} recoge un ${r.clase} ${r.numero} del altar.` });
      return { estado, eventos };
    }
    if (accion?.tipo === "acusar_impostor" || accion?.tipo === "acusar_directo") {
      const victimaId = accion.victima;
      if (esFarsante(estado, jugadorId)) return { estado, eventos };
      if (yo.acusacionDia === estado.dia) return { estado, eventos };
      if ((estado.acusaciones ?? []).some((a) => a.victima === victimaId)) return { estado, eventos };
      if (!enSuSala(estado, jugadorId).includes(victimaId)) return { estado, eventos };
      const directa = accion.tipo === "acusar_directo";
      const conBalanza = directa && (yo.acusacionDirectaGratis || tieneObjeto(yo, "balanza"));
      const coste = conBalanza ? 0 : directa ? 4 : 2;
      if ((yo.dracmas ?? 0) < coste) return { estado, eventos };
      yo.acusacion = victimaId;
      yo.acusacionDia = estado.dia;
      if (conBalanza) {
        if (yo.acusacionDirectaGratis) {
          yo.acusacionDirectaGratis = false;
        } else {
          quitarObjeto(yo, "balanza");
        }
        avisar(estado, jugadorId, "Has usado la Balanza de Temis: la acusación directa no te cuesta dracmas.");
      } else {
        yo.dracmas = (yo.dracmas ?? 0) - coste;
      }
      const companeros = enSuSala(estado, jugadorId).filter((id) => id !== victimaId && id !== jugadorId);
      const ac = {
        id: `ac-${estado.dia}-${Math.floor(Math.random() * 1e9)}`,
        acusador: jugadorId,
        victima: victimaId,
        sala: yo.sala,
        votos: {},
        votantes: directa ? [] : companeros,
        resuelta: false,
        directa,
      };
      estado.acusaciones.push(ac);
      const casaAcusacion = estado.farol?.[jugadorId] ?? yo.sala ?? null;
      apuntarPanteon(estado, casaAcusacion, "acusacion", `Se ha abierto una acusación contra ${nombreDe(estado, victimaId)}.`, { acusacion: ac.id, victima: victimaId });
      avisar(estado, jugadorId, `Has abierto una acusación contra ${nombreDe(estado, victimaId)}.`);
      const victimaYo = estado.jugadores?.[victimaId];
      let avisoVictima = `${nombreDe(estado, jugadorId)} te ha acusado de traición.`;
      if (tieneObjeto(victimaYo, "espejo") || victimaYo?.espejoArmado) avisoVictima += " Puedes usar el Espejo de Hécate para devolver la acusación.";
      avisar(estado, victimaId, avisoVictima);
      for (const cid of ac.votantes) avisar(estado, cid, `${nombreDe(estado, jugadorId)} acusa a ${nombreDe(estado, victimaId)}. Debes votar.`);
      eventos.push({ tipo: "acusacion_pendiente", texto: `${nombre} acusa a ${nombreDe(estado, victimaId)} de traición${directa ? " (directa)" : ""}.`, a: jugadorId, victima: victimaId, acusacion: ac.id, directa });
      /* La de mesa sin votantes se resuelve al instante. La directa se resuelve
         al cerrar el día (sin votación), para que los objetos encontrados
         después también cuenten. En el taller se resuelve al instante. */
      if (MODO_TALLER && directa) resolverAcusacion(estado, ac, eventos);
      else if (!directa && companeros.length === 0) resolverAcusacion(estado, ac, eventos);
      return { estado, eventos };
    }
    if (accion?.tipo === "retar") {
      const victimaId = accion.victima;
      const otro = estado.jugadores?.[victimaId];
      if (!otro || !esFarsante(estado, jugadorId)) return { estado, eventos };
      if (!enSuSala(estado, jugadorId).includes(victimaId)) return { estado, eventos };
      if (yo.retoDia === estado.dia) return { estado, eventos };
      if ((yo.dracmas ?? 0) < 1) {
        avisar(estado, jugadorId, "Necesitas 1 dracma para retar.");
        return { estado, eventos };
      }
      yo.dracmas -= 1;
      yo.retoDia = estado.dia;
      const otroEsFarsante = esFarsante(estado, victimaId);
      const ganaYo = otroEsFarsante;
      const ganador = estado.jugadores[ganaYo ? jugadorId : victimaId];
      const perdedor = estado.jugadores[ganaYo ? victimaId : jugadorId];
      const quitarPieza = (p) => {
        p.bolsa = p.bolsa ?? { cofres: [], llaves: [], objetos: [] };
        p.bolsa.cofres ??= [];
        p.bolsa.llaves ??= [];
        if (p.bolsa.cofres.length) return { clase: "cofre", numero: p.bolsa.cofres.shift() };
        if (p.bolsa.llaves.length) return { clase: "llave", numero: p.bolsa.llaves.shift() };
        return null;
      };
      const pieza = quitarPieza(perdedor);
      if (pieza) {
        ganador.bolsa = ganador.bolsa ?? { cofres: [], llaves: [], objetos: [] };
        if (pieza.clase === "cofre") (ganador.bolsa.cofres ??= []).push(pieza.numero);
        else (ganador.bolsa.llaves ??= []).push(pieza.numero);
      }
      const art = pieza ? `${pieza.clase === "cofre" ? "el" : "la"} ${pieza.clase} ${pieza.numero}` : null;
      const cojo = art ? `Le quitas ${art}.` : "No llevaba cofre ni llave.";
      const meQuitan = art ? `Te quita ${art}.` : "No llevabas cofre ni llave.";
      /* Los avisos no dicen quién reta a quién. */
      if (otroEsFarsante) {
        avisar(estado, jugadorId, `Has retado y has ganado. ${cojo}`);
        avisar(estado, victimaId, `Te han retado y has perdido. ${meQuitan}`);
      } else {
        avisar(estado, jugadorId, `Has retado y has perdido. ${meQuitan}`);
        avisar(estado, victimaId, `Te han retado y has ganado. ${cojo}`);
      }
      return { estado, eventos };
    }
    if (accion?.tipo === "votar_acusacion") {
      const acId = accion.acusacion;
      const ac = (estado.acusaciones ?? []).find((a) => a.id === acId && !a.resuelta);
      if (!ac) return { estado, eventos };
      if (!ac.votantes.includes(jugadorId)) return { estado, eventos };
      if (ac.votos[jugadorId] !== undefined) return { estado, eventos };
      ac.votos[jugadorId] = accion.voto === "si" ? "si" : accion.voto === "no" ? "no" : "abstencion";
      const votoTxt = ac.votos[jugadorId] === "si" ? "Has votado a favor" : ac.votos[jugadorId] === "no" ? "Has votado en contra" : "Te has abstenido";
      avisar(estado, jugadorId, `${votoTxt} en la acusación contra ${nombreDe(estado, ac.victima)}.`);
      /* La votación sigue abierta hasta el final del día. */
      return { estado, eventos };
    }
    if (accion?.tipo === "usar_objeto") {
      const objeto = String(accion.objeto ?? "");
      const cajas = [yo.bolsa, yo.estante];
      const tenia = cajas.some((c) => (c.objetos ?? []).includes(objeto));
      if (!tenia) return { estado, eventos };

      /* Antes de gastar la pieza se mira que la jugada tenga sentido. */
      const objetivo = String(accion.jugador ?? "");
      if (objeto === "cristal") {
        if (!estado.orden.includes(objetivo) || objetivo === jugadorId) return { estado, eventos };
        if (!enSuSala(estado, jugadorId).includes(objetivo)) return { estado, eventos };
      }
      /* El Velo se puede usar de día (acciones libres): si ya eligió caseta,
         pone la caseta falsa ahora; si no, queda armado para la noche. */
      if (objeto === "hilo") {
        /* Un Hilo por sala: en la misma sala no se gasta otro. */
        const salaHilo = estado.salas?.find((s) => s.id === accion.sala);
        if (!salaHilo || salaHilo.hilo) return { estado, eventos };
      }
      if (objeto === "antorcha" && !estado.salas?.some((s) => s.id === accion.sala)) return { estado, eventos };
      if (objeto === "mascara" && (!tieneObjeto(yo, "mascara") || yo.espejoArmado || yo.mascaraArmada)) return { estado, eventos };
      if (objeto === "espejo" && (!tieneObjeto(yo, "espejo") || yo.mascaraArmada || yo.espejoArmado)) return { estado, eventos };

      if (objeto === "escudo" && (yo.escondite || yo.escudoNoche || yo.dagaNoche)) return { estado, eventos };
      if (objeto === "daga" && (yo.escondite || yo.dagaNoche || yo.escudoNoche)) return { estado, eventos };
      /* R44/R47: las Manos se usan antes de la noche, habilitan el robo solo
         esa noche y se gastan al usarlas. */
      if (objeto === "manos" && (yo.escondite || yo.roboPermitido)) return { estado, eventos };
      /* El Velo de Nix solo se usa una vez por noche: si ya está armado o ya
         hay caseta falsa, no se gasta otro velo. */
      if (objeto === "enmascarar" && (yo.veloArmado || yo.casetaFalsa)) return { estado, eventos };
      /* La Balanza de Temis no se gasta otra vez hasta usar la acusación directa. */
      if (objeto === "balanza" && yo.acusacionDirectaGratis) return { estado, eventos };

      /* Máscara y Espejo se arman en la sala actual sin gastarse. */
      if (objeto === "mascara") {
        for (const caja of cajas) {
          const i = (caja.objetos ?? []).indexOf(objeto);
          if (i >= 0) { caja.objetos.splice(i, 1); break; }
        }
        yo.mascaraArmada = true;
        avisar(estado, jugadorId, "Preparas la Máscara de Proteo: la primera acusación que te hagan no te hará culpable.");
        eventos.push({ tipo: "objeto", texto: `${nombre} prepara la Máscara de Proteo.`, a: jugadorId });
        return { estado, eventos };
      }
      if (objeto === "espejo") {
        for (const caja of cajas) {
          const i = (caja.objetos ?? []).indexOf(objeto);
          if (i >= 0) { caja.objetos.splice(i, 1); break; }
        }
        yo.espejoArmado = true;
        avisar(estado, jugadorId, "Espejo de Hécate preparado. La acusación que te hagan no tendrá efecto.");
        eventos.push({ tipo: "objeto", texto: `${nombre} prepara el Espejo de Hécate.`, a: jugadorId });
        return { estado, eventos };
      }

      let removed = false;
      for (const caja of cajas) {
        const i = (caja.objetos ?? []).indexOf(objeto);
        if (i >= 0) { caja.objetos.splice(i, 1); removed = true; break; }
      }
      if (!removed) return { estado, eventos };

      if (objeto === "manos") {
        yo.roboPermitido = true;
        eventos.push({ tipo: "objeto", texto: `${nombre} se calza las Manos de ladrón.`, a: jugadorId });
      } else if (objeto === "antorcha") {
        /* La Antorcha de Hestia da una sala más para el día siguiente. */
        yo.bonusSalasManana = (yo.bonusSalasManana ?? 0) + 1;
        yo.bonusSalasMotivosManana ??= [];
        yo.bonusSalasMotivosManana.push("usar la Antorcha de Hestia");
        avisar(estado, jugadorId, "Enciendes la Antorcha de Hestia: mañana tendrás una sala más.");
        eventos.push({ tipo: "objeto", texto: `${nombre} enciende la Antorcha de Hestia.`, a: jugadorId });
      } else if (objeto === "hilo") {
        const salaId = accion.sala;
        const sala = estado.salas?.find((s) => s.id === salaId);
        if (sala) { sala.hilo = true; sala.hiloDe = jugadorId; sala.hiloRestantes = 3; }
        eventos.push({ tipo: "objeto", texto: `${nombre} deja el Hilo de Ariadna en la ${sala?.nombre ?? "sala"}.`, a: jugadorId });
      } else if (objeto === "enmascarar") {
        /* El Velo pone una caseta falsa: quien venga a robarte entra en otra.
           Si ya eligió caseta, se pone ahora; si no, queda armado para cuando
           elija caseta esa noche. */
        if (yo.escondite) {
          const otras = CASETAS.filter((c) => c.id !== yo.escondite);
          const falsa = otras[Math.floor(Math.random() * otras.length)] ?? null;
          yo.casetaFalsa = falsa?.id ?? null;
          if (falsa) {
            avisar(estado, jugadorId, "El Velo de Nix te cubre: esta noche tus hermanos no verán dónde duermes.");
          }
        } else {
          yo.veloArmado = true;
          avisar(estado, jugadorId, "El Velo de Nix queda listo: al elegir caseta esta noche, tus hermanos irán a otra.");
        }
        eventos.push({ tipo: "objeto", texto: `${nombre} se cubre con el Velo de Nix.`, a: jugadorId });
      } else if (objeto === "cristal") {
        const objetivoYo = estado.jugadores?.[objetivo];
        let linaje = estado.linaje?.[objetivo] ?? null;
        /* Máscara de Proteo: si el objetivo la tiene preparada, el cristal
           muestra la insignia que exhibe (la falsa) y la máscara se gasta. */
        if (objetivoYo?.mascaraArmada && tieneObjeto(objetivoYo, "mascara")) {
          linaje = estado.farol?.[objetivo] ?? estado.linaje?.[objetivo] ?? null;
          quitarObjeto(objetivoYo, "mascara");
          objetivoYo.mascaraArmada = false;
          avisar(estado, objetivo, "Tu Máscara de Proteo se ha gastado: el Cristal Revelador solo ve la insignia que exhibes.");
        }
        yo.cristalVisto = { dia: estado.dia, jugadorId: objetivo, linaje };
        avisar(estado, jugadorId, `El Cristal Revelador te dice que ${nombreDe(estado, objetivo)} es hijo de ${linaje ?? "un dios que no se deja ver"}.`);
        eventos.push({ tipo: "objeto", texto: `${nombre} mira a través del Cristal Revelador.`, a: jugadorId });
      } else if (objeto === "escudo") {
        yo.escudoNoche = true;
        avisar(estado, jugadorId, "Usas el Escudo de la Égida: esta noche no te roba nadie.");
        eventos.push({ tipo: "objeto", texto: `${nombre} se cubre con el Escudo de la Égida.`, a: jugadorId });
      } else if (objeto === "daga") {
        yo.dagaNoche = true;
        avisar(estado, jugadorId, "Pones la Daga de Célix en tu caseta: al primero que venga a robarte le quitas un objeto.");
        eventos.push({ tipo: "objeto", texto: `${nombre} deja la Daga de Célix en su caseta.`, a: jugadorId });
      } else if (objeto === "balanza") {
        yo.acusacionDirectaGratis = true;
        avisar(estado, jugadorId, "Preparas la Balanza de Temis: tu próxima acusación directa no costará dracmas.");
        eventos.push({ tipo: "objeto", texto: `${nombre} prepara la Balanza de Temis.`, a: jugadorId });
      }
      return { estado, eventos };
    }

    if (!MODO_TALLER && turnoDia(estado) !== jugadorId) return { estado, eventos };

    /* R33: la caseta cierra el turno. Se elige cuando ya has gastado tus salas
       del día y, hasta que la elijas, el turno no pasa a nadie. El farsante
       marca antes a quién roba (R117). */
    /* Cerrar una sala bloqueada por el Hilo de Ariadna: no da recompensas,
       consume el hilo y cuenta como sala gastada. */
    if (accion?.tipo === "cerrar_sala" && yo.hiloBloqueado) {
      const salaId = yo.sala;
      const sala = estado.salas.find((s) => s.id === salaId);
      if (sala?.hilo && sala.hiloDe !== jugadorId) {
        sala.hiloRestantes = Math.max(0, (sala.hiloRestantes ?? 3) - 1);
        if (sala.hiloRestantes <= 0) {
          sala.hilo = false;
          sala.hiloDe = null;
          sala.hiloRestantes = 0;
        }
      }
      yo.entradas += 1;
      yo.entroHoy = yo.entradas >= salasDelDia(estado, jugadorId);
      yo.sala = null;
      yo.hiloBloqueado = false;
      eventos.push({ tipo: "hilo", texto: `${nombre} no obtiene recompensas: el Hilo de Ariadna bloquea la estancia.`, a: jugadorId });
      return { estado, eventos };
    }

    if (estado.fase === "dia" && yo.entroHoy) {
      if (accion?.tipo === "robar") {
        if ((!esFarsante(estado, jugadorId) && !yo.roboPermitido) || yo.escondite) return { estado, eventos };
        if (!enSuSala(estado, jugadorId).includes(accion.victima)) return { estado, eventos };
        yo.robo ??= [];
        const i = yo.robo.indexOf(accion.victima);
        if (i >= 0) yo.robo.splice(i, 1);
        else if (yo.robo.length < ROBO_MAXIMO) yo.robo.push(accion.victima);
        return { estado, eventos };
      }
      if (accion?.tipo === "votar_expulsion") {
        yo.votoExpulsion = accion.victima;
        return { estado, eventos };
      }

      if (accion?.tipo === "esconderse") {
        const obligado = (estado.fogataRojaObligados ?? []).includes(jugadorId);
        const alienDisponible = diosesEnMesa(estado).some((d) => d !== (estado.linaje?.[jugadorId]));
        if (obligado && alienDisponible && !yo.cambioInsigniaPendiente) {
          return { estado, eventos };
        }
        if (yo.escondite) return { estado, eventos };
        const caseta = CASETAS.find((c) => c.id === accion.caseta);
        if (!caseta) return { estado, eventos };
        yo.escondite = caseta.id;
        /* Si el Velo de Nix quedó armado (usado de día), al elegir caseta se
           pone la caseta falsa ahora. */
        if (yo.veloArmado) {
          const otras = CASETAS.filter((c) => c.id !== yo.escondite);
          const falsa = otras[Math.floor(Math.random() * otras.length)] ?? null;
          yo.casetaFalsa = falsa?.id ?? null;
          yo.veloArmado = false;
          if (falsa) avisar(estado, jugadorId, "El Velo de Nix te cubre: esta noche tus hermanos no verán dónde duermes.");
        }
        const deFarol = esFarsante(estado, jugadorId);
        eventos.push(
          deFarol
            ? {
                tipo: "escondite",
                texto: `${nombre} se acuesta en ${nombreCaseta(caseta.id)}, a la vista de todos.`,
                a: jugadorId,
              }
            : { tipo: "escondite", texto: `${nombre} se retira a dormir.`, a: jugadorId }
        );
        pasar(estado, jugadorId, eventos);
        return { estado, eventos };
      }
    }

    if (accion?.tipo === "cambiar_farol") {
      if (!diosesEnMesa(estado).includes(accion.dios)) return { estado, eventos };
      if (!puedeCambiarFarol(estado, jugadorId).puede) return { estado, eventos };
      if (estado.farol[jugadorId] === accion.dios) return { estado, eventos };
      const obligado = (estado.fogataRojaObligados ?? []).includes(jugadorId);
      if (!obligado && (yo.dracmas ?? 0) < COSTE_CAMBIO_INSIGNIA) return { estado, eventos };

      /* El cambio elegido (obligado o pagado) es secreto hasta el amanecer: no
         va a la crónica del panteón ni a los eventos públicos. Solo lo sabe
         quien lo elige. Se ve a medias mientras se espera. */
      yo.cambioInsigniaPendiente = accion.dios;
      if (obligado) {
        avisar(estado, jugadorId, `Mañana llevarás la insignia de ${accion.dios}.`);
        eventos.push({
          tipo: "farol",
          texto: `${nombre} cumple con la fogata roja.`,
          a: jugadorId,
        });
      } else {
        yo.dracmas -= COSTE_CAMBIO_INSIGNIA;
        avisar(estado, jugadorId, `Mañana llevarás la insignia de ${accion.dios}. Te cuesta ${COSTE_CAMBIO_INSIGNIA} dracmas.`);
        eventos.push({
          tipo: "farol",
          texto: `${nombre} cambiará su insignia al amanecer.`,
          a: jugadorId,
        });
      }
      return { estado, eventos };
    }

    /* R87: se compra la llave de sala esa mañana; es de una sala, de un uso y
       de un dueño. No gasta la jugada. */
    if (accion?.tipo === "comprar_llave") {
      const sala = estado.salas.find((s) => s.id === accion.sala);
      if (!sala || !sala.premium || sala.llaveDe || sala.abierta) return { estado, eventos };
      if (yo.entroHoy || yo.dracmas < sala.coste) return { estado, eventos };

      yo.dracmas -= sala.coste;
      yo.llavesSala.push(sala.id);
      sala.llaveDe = jugadorId;
      eventos.push({
        tipo: "compra",
        texto: `${nombre} compra la llave de la ${sala.nombre} por ${sala.coste} dracmas.`,
        a: jugadorId,
      });
      return { estado, eventos };
    }

    if (yo.reto && accion?.tipo !== "parar") return { estado, eventos };
    if (yo.saqueo && accion?.tipo !== "saquear") return { estado, eventos };
    if (yo.balanza && accion?.tipo !== "elegir_balanza") return { estado, eventos };
    if (yo.eco && accion?.tipo !== "eco") return { estado, eventos };
    if (yo.peso && accion?.tipo !== "pesar") return { estado, eventos };

    /* El pulso se resuelve con las tres paradas que manda el jugador. */
    let entrando = null;
    if (accion?.tipo === "entrar_sala") {
      const sala = estado.salas.find((s) => s.id === accion.sala);
      if (!sala || yo.entroHoy) return { estado, eventos };
      /* R116: de farol no hay segunda sala, aunque te quede el turno. */
      if (yo.entradas >= salasDelDia(estado, jugadorId)) return { estado, eventos };
      if (yo.visitadas?.includes(sala.id)) return { estado, eventos };
      /* Se limpia más abajo, tras resolver la sala. */
      yo._eraPadre = !!yo.padreVisitaPendiente;

      const suya = sala.llaveDe === jugadorId && yo.llavesSala.includes(sala.id);
      if (sala.premium && !sala.abierta && !suya) return { estado, eventos };

      /* Al entrar en otra sala se cierra la pantalla del botín anterior. */
      yo.ultimoBotin = null;

      abrirPuerta(estado, yo, sala, jugadorId);
      yo.visitadas ??= [];
      yo.visitadas.push(sala.id);
      yo.visitadasSiempre ??= [];
      if (!yo.visitadasSiempre.includes(sala.id)) yo.visitadasSiempre.push(sala.id);

      /* El regalo verde se concede al amanecer en la casa, no al entrar en una sala de pruebas. */

      /* La crónica del día: quién entra en qué sala y, cuando se resuelve la
         prueba, qué se lleva. La mesa la ve entera en el Olimpo. */
      estado.cronica ??= [];
      const visita = {
        dia: estado.dia,
        sala: sala.id,
        salaNombre: sala.nombre,
        jugadorId,
        nombre: nombreDe(estado, jugadorId),
        insignia: estado.farol?.[jugadorId] ?? estado.linaje?.[jugadorId] ?? null,
        tipo: "entrada",
        botin: null,
        gana: null,
        /* Lo que había en la sala al entrar: las recompensas posibles, para
           llevar la pista de las cajas y llaves que quedan o se han llevado. */
        recompensas: {
          cofres: [...(sala.contenido?.cofres ?? [])],
          llaves: [...(sala.contenido?.llaves ?? [])],
          dracmas: sala.contenido?.dracmas ?? 0,
          objetos: [...(sala.contenido?.objetos ?? [])],
        },
      };
      estado.cronica.push(visita);

      /* El Hilo de Ariadna bloquea la entrada: no se juega la prueba ni se
         recogen recompensas; solo se puede finalizar la visita. */
      const hiloBloquea = sala.hilo && sala.hiloDe !== jugadorId;
      if (hiloBloquea) {
        yo.hiloBloqueado = true;
        yo.sala = sala.id;
        eventos.push({ tipo: "hilo", texto: `${nombre} entra en la ${sala.nombre}, pero el Hilo de Ariadna la bloquea: sin recompensas.`, a: jugadorId });
        return { estado, eventos };
      }

      if (sala.tipo === "pulso") {
        /* Primero el reto: se abre la barra y el botín espera (R93). La sala ya
           está abierta desde este momento, aunque el pulso se falle. */
        yo.reto = { sala: sala.id, franjas: sala.franjas };
        yo.sala = sala.id;
        eventos.push({
          tipo: "pulso",
          texto: `${nombre} entra en la ${sala.nombre} y planta cara al pulso.`,
          a: jugadorId,
        });
        return { estado, eventos };
      }

      if (sala.tipo === "balanza") {
        yo.balanza = { sala: sala.id };
        yo.sala = sala.id;
        eventos.push({
          tipo: "balanza",
          texto: `${nombre} entra en la ${sala.nombre} y sopesa los dos montones.`,
          a: jugadorId,
        });
        return { estado, eventos };
      }

      if (sala.tipo === "eco") {
        /* El orden de los discos se echa al amanecer: aquí solo se abre. */
        yo.eco = { sala: sala.id, secuencia: [...(sala.secuencia ?? [])] };
        yo.sala = sala.id;
        eventos.push({
          tipo: "eco",
          texto: `${nombre} entra en la ${sala.nombre} y escucha el eco de los discos.`,
          a: jugadorId,
        });
        return { estado, eventos };
      }

      if (sala.tipo === "peso") {
        yo.peso = {
          sala: sala.id,
          rondas: (sala.rondas ?? []).map((r) => ({ ...r, piezas: [...r.piezas] })),
        };
        yo.sala = sala.id;
        eventos.push({
          tipo: "peso",
          texto: `${nombre} entra en la ${sala.nombre} y se pone a la Pesada de Zeus.`,
          a: jugadorId,
        });
        return { estado, eventos };
      }

      /* R92: en la búsqueda se entra y se miran los cinco escondites antes de
         tocar nada. El turno no pasa hasta elegir los tres. */
      yo.saqueo = { sala: sala.id };
      yo.sala = sala.id;
      eventos.push({
        tipo: "saqueo",
        texto: `${nombre} entra en la ${sala.nombre} y cuenta los escondites.`,
        a: jugadorId,
      });
      return { estado, eventos };
    } else if (accion?.tipo === "saquear" && yo.saqueo) {
      const sala = estado.salas.find((s) => s.id === yo.saqueo.sala);
      if (!sala) {
        yo.saqueo = null;
        return { estado, eventos };
      }
      entrando = { sala, elecciones: accion.elecciones };
    } else if (accion?.tipo === "elegir_balanza" && yo.balanza) {
      const sala = estado.salas.find((s) => s.id === yo.balanza.sala);
      if (!sala) {
        yo.balanza = null;
        return { estado, eventos };
      }
      entrando = { sala, monton: accion.monton };
    } else if (accion?.tipo === "parar" && yo.reto) {
      const sala = estado.salas.find((s) => s.id === yo.reto.sala);
      if (!sala) {
        yo.reto = null;
        return { estado, eventos };
      }
      entrando = { sala, paradas: accion.paradas };
    } else if (accion?.tipo === "eco" && yo.eco) {
      const sala = estado.salas.find((s) => s.id === yo.eco.sala);
      if (!sala) {
        yo.eco = null;
        return { estado, eventos };
      }
      entrando = { sala, toques: accion.toques };
    } else if (accion?.tipo === "pesar" && yo.peso) {
      const sala = estado.salas.find((s) => s.id === yo.peso.sala);
      if (!sala) {
        yo.peso = null;
        return { estado, eventos };
      }
      entrando = { sala, rondas: accion.rondas };
    } else if (accion?.tipo === "agradecer_padre") {
      const regalo = yo.padreRegalo;
      if (regalo) {
        yo.cuaderno ??= [];
        for (const a of regalo.augurios) yo.cuaderno.push(a);
        yo.padreRegalo = null;
        yo.ultimoBotin = null;
        estado.cronica ??= [];
        estado.cronica.push({
          dia: estado.dia,
          sala: null,
          salaNombre: "Visita del padre",
          jugadorId,
          nombre: nombreDe(estado, jugadorId),
          insignia: estado.farol?.[jugadorId] ?? estado.linaje?.[jugadorId] ?? null,
          tipo: "padre",
          botin: { cofres: [], llaves: [], dracmas: 0, objetos: [] },
          gana: true,
          texto: `Visita del padre: ${regalo.augurios?.length ?? 0} augurio(s)`,
        });
        eventos.push({ tipo: "padre", texto: `${nombre} da las gracias a su padre.`, a: jugadorId });
      }
      return { estado, eventos };
    } else if (accion?.tipo === "ahorrar") {
      yo.entroHoy = true;
      yo.sala = null;
      eventos.push({
        tipo: "ahorro",
        texto: `${nombre} se queda fuera de las salas y guarda sus dracmas.`,
        a: jugadorId,
      });
      return { estado, eventos };
    } else {
      return { estado, eventos };
    }

    const { sala, paradas } = entrando;
    const resultado = entrarEnSala(sala, {
      paradas,
      elecciones: entrando.elecciones,
      monton: entrando.monton,
      toques: entrando.toques,
      rondas: entrando.rondas,
    });
    if (!resultado) return { estado, eventos };

    const botin = { ...botinVacio(), ...resultado.botin };

    /* La crónica cierra la visita con lo que se ha llevado. */
    const ultimaVisita = [...(estado.cronica ?? [])]
      .reverse()
      .find((c) => c.jugadorId === jugadorId && c.sala === sala.id && c.botin === null);
    if (ultimaVisita) {
      ultimaVisita.tipo = resultado.tipo;
      ultimaVisita.gana = resultado.gana ?? null;
      ultimaVisita.botin = {
        cofres: [...botin.cofres],
        llaves: [...botin.llaves],
        dracmas: botin.dracmas,
        objetos: [...botin.objetos],
      };
    }

    /* El Hilo de Ariadna bloquea hasta 3 entradas ajenas; el que lo echó
       siempre cobra. Se calcula antes de tocar la sala, para que una entrada
       bloqueada no borre lo que hay en los altares. */
    const hiloBloquea = sala.hilo && sala.hiloDe !== jugadorId;

    /* La sala se queda con lo que no se ha llevado: el siguiente lo encuentra
       (R88). Y una premium abierta por su dueño queda abierta para todos. */
    if (hiloBloquea || yo._eraPadre || (esFarsante(estado, jugadorId) && yo.entradas >= 1)) {
      /* El botín se queda en la sala. */
      sala.contenido = {
        cofres: [...(resultado.resto?.cofres ?? []), ...botin.cofres],
        llaves: [...(resultado.resto?.llaves ?? []), ...botin.llaves],
        dracmas: (resultado.resto?.dracmas ?? 0) + botin.dracmas,
        objetos: [...(resultado.resto?.objetos ?? []), ...botin.objetos],
      };
    } else {
      sala.contenido = resultado.resto;
    }
    if (resultado.huecos) sala.huecos = resultado.huecos;
    /* En la balanza queda un solo montón: el que no se llevó nadie. */
    if (resultado.tipo === "balanza") {
      sala.montones = [resultado.resto, { cofres: [], llaves: [], dracmas: 0, objetos: [] }];
    }
    yo.padreVisitaPendiente = false;
    abrirPuerta(estado, yo, sala, jugadorId);

    if (!hiloBloquea && !yo._eraPadre) recibir(yo, botin);
    if (hiloBloquea) {
      sala.hiloRestantes = Math.max(0, (sala.hiloRestantes ?? 3) - 1);
      if (sala.hiloRestantes <= 0) {
        sala.hilo = false;
        sala.hiloDe = null;
        sala.hiloRestantes = 0;
      }
    }
    if (yo._eraPadre) {
      const pistas = estado.cuadro?.pistas ?? [];
      const abiertos = new Set((yo.cuaderno ?? []).map((c) => c.numero));
      const elegidas = [];
      for (const p of pistas) {
        if (elegidas.length >= 2) break;
        if (abiertos.has(p.numero)) continue;
        elegidas.push({ numero: p.numero, texto: p.texto, origen: estado.linaje?.[jugadorId] ?? "tu padre" });
        abiertos.add(p.numero);
      }
      yo.padreRegalo = { sala: sala.id, augurios: elegidas };
      eventos.push({ tipo: "padre", texto: `El padre de ${nombre} aparece en la ${sala.nombre} y le entrega un augurio.`, a: jugadorId });
    }
    /* Lo que te llevas, para enseñarlo al cerrar la prueba (cualquier sala). */
    yo.ultimoBotin = {
      sala: sala.id,
      nombre: sala.nombre,
      tipo: resultado.tipo,
      sinRecompensa: false,
      padre: !!yo._eraPadre,
      augurios: yo._eraPadre ? (yo.padreRegalo?.augurios ?? []) : null,
      /* El pulso se juega a tres paradas: la recompensa dice cuántas cayeron
         dentro de la franja (R93, R94). */
      verdes: resultado.verdes ?? null,
      gana: resultado.gana ?? null,
      meta: resultado.meta ?? null,
      cofres: [...botin.cofres],
      llaves: [...botin.llaves],
      dracmas: botin.dracmas,
      claves: [...botin.objetos],
      objetos: botin.objetos.map((clave) => NOMBRE_OBJETO[clave] ?? clave),
      /* Cada bolsa abierta con lo que llevaba dentro, en el orden en que se
         abrió: la pantalla de la recompensa las destapa una a una. */
      abiertos: (resultado.abiertos ?? []).map((a) => ({
        hueco: a.hueco ?? null,
        monton: a.monton ?? null,
        cofres: [...a.cofres],
        llaves: [...a.llaves],
        dracmas: a.dracmas,
        claves: [...a.objetos],
      })),
    };
    delete yo._eraPadre;
    yo.reto = null;
    yo.saqueo = null;
    yo.balanza = null;
    yo.eco = null;
    yo.peso = null;
    /* R29: dos salas por día. Gastarlas no cierra el turno: lo cierra la
       caseta, que se elige justo después. */
    yo.entradas += 1;
    yo.entroHoy = yo.entradas >= salasDelDia(estado, jugadorId);
    /* El jugador sale de la sala al recibir el botín; la sala queda libre para
       la segunda entrada del día. */
    yo.sala = null;

    if (resultado.tipo === "busqueda") {
      eventos.push({ tipo: "botin", texto: `${nombre} registra la ${sala.nombre}.`, a: jugadorId });
    } else if (resultado.tipo === "pulso") {
      eventos.push({
        tipo: "pulso",
        texto: resultado.gana
          ? `${nombre} para el pulso de la ${sala.nombre} en la franja.`
          : `${nombre} falla el pulso de la ${sala.nombre} y se lleva la mitad de lo que había.`,
        a: jugadorId,
      });
    } else {
      eventos.push({ tipo: "botin", texto: `${nombre} entra en la ${sala.nombre}.`, a: jugadorId });
    }

    /* Taller: ahí no hay noche, así que cerrar las salas cierra el día y
       amanece al instante. */
    if (MODO_TALLER && yo.entroHoy) pasar(estado, jugadorId, eventos);
    return { estado, eventos };
  },

  quitar(estado, jugadorId) {
    const i = estado.orden.indexOf(jugadorId);
    if (i < 0) return estado;

    estado.orden.splice(i, 1);
    if (estado.rectaFinal) {
      delete estado.rectaFinal.jugadores[jugadorId];
      delete estado.rectaFinal.augurios[jugadorId];
      if (estado.orden.length && estado.orden.every((id) => estado.rectaFinal.jugadores[id]?.terminado)) finalizarRecta(estado);
    }
    delete estado.jugadores[jugadorId];
    delete estado.nombres[jugadorId];
    delete estado.linaje[jugadorId];
    delete estado.farol[jugadorId];
    delete estado.cambios[jugadorId];
    delete estado.farolDesde[jugadorId];
    estado.hechos = estado.hechos.filter((id) => id !== jugadorId);

    /* Las llaves de sala que tenía vuelven a la recepción. */
    for (const sala of estado.salas) {
      if (sala.llaveDe === jugadorId) sala.llaveDe = null;
    }

    if (!estado.orden.length) {
      estado.final = { puestos: [] };
      return estado;
    }

    estado.inicio %= estado.orden.length;
    if (estado.orden.length === 1) {
      estado.final = { puestos: puestos(estado) };
      return estado;
    }
    if (estado.fase === "farol" && todosFaroles(estado)) estado.fase = "dia";
    if (estado.fase === "dia" && !turnoDia(estado)) {
      if (estado.orden.every((id) => estado.jugadores[id]?.escondite)) cerrarNoche(estado, []);
      else cerrarDia(estado, []);
    }
    /* Si se va el último que faltaba por elegir caseta, la noche sigue su
       curso con los que quedan (R108: el monstruo pasa igual). */
    if (estado.fase === "escondite" && estado.orden.every((id) => estado.jugadores[id]?.escondite)) {
      cerrarNoche(estado, []);
    }
    return estado;
  },

  terminada(estado) {
    return estado.final ?? null;
  },

  publica(estado) {
    /* Es lo primero que la plataforma llama al revivir una mesa: aquí se
       completan las mesas viejas y se empuja a los bots, para que una partida
       cargada a medias no se quede esperando un turno que no existe. */
    normalizar(estado);
    activarRectaFinal(estado);
    /* R122: del farsante sí se sabe dónde duerme —eligió su caseta a la vista—.
       De los demás, solo que ya han elegido, sin decir cuál (R41). */
    const casetaPublica = (id) => {
      const yo = estado.jugadores[id];
      const caseta = yo?.casetaFalsa ?? yo?.escondite ?? null;
      const farol = estado.farol?.[id] ?? null;
      return caseta && farol && farol !== estado.linaje?.[id] ? caseta : null;
    };
    return {
      dia: estado.dia,
      fase: estado.fase,
      /* El turno interno del día; la plataforma ve null para dejar actuar a
         cualquiera (abrir cofres no gasta turno). */
      turno: turnoDia(estado),
      /* El orden de hoy, ya rotado: el primero de ayer va último hoy (R24). */
      ordenHoy: ordenDelDia(estado),
      /* R31: de una sala solo se ve el nombre, su precio y si ya está abierta. */
      salas: estado.salas.map(vistaPublica),
      /* El campamento es público; quién duerme en cada caseta, no (R41). La
         visita del monstruo sí: fue pública en la pantalla (R110). */
      campamento: planoCampamento(),
      noche: estado.noche ?? null,
      fogataRoja: !!estado.fogataRoja,
      fogataRojaRevelado: estado.fogataRojaRevelado ?? null,
      fogataAzul: !!estado.fogataAzul,
      fogataAzulDios: estado.fogataAzulDios ?? null,
      fogataVerde: !!estado.fogataVerde,
      fogatasRoja: estado.fogatasRoja ?? [],
      fogatasAzul: estado.fogatasAzul ?? [],
      fogatasVerde: estado.fogatasVerde ?? [],
      fogatasRojaRevelado: estado.fogatasRojaRevelado ?? {},
      fogataRojaObligados: estado.fogataRojaObligados ?? [],
      jugadores: estado.orden.map((id) => ({
        id,
        nombre: nombreDe(estado, id),
        dracmas: estado.jugadores[id].dracmas,
        cofres: estado.jugadores[id].abiertos.length,
        sala: estado.jugadores[id].sala,
        insignia: estado.farol?.[id] ?? null,
        /* Si ya ha gastado su turno hoy: la sala lo enseña en claro o atenuado. */
        hecho: estado.hechos.includes(id),
        /* Si ya ha elegido caseta esta noche (sin decir cuál) y, si va de
           farol, en cuál: esa se dice en voz alta (R122). */
        enNoche: !!estado.jugadores[id].escondite,
        caseta: casetaPublica(id),
      })),
      secciones: SECCIONES,
      semilla: estado.cuadro?.semilla ?? null,
      pistasTotales: estado.cuadro?.pistas?.length ?? 0,
      cofres: estado.cuadro?.cofres ?? [],
      /* La crónica, por días: quién ha entrado en cada sala y qué se llevó. */
      cronica: (estado.cronica ?? []).slice(-400),
      /* Crónica pública del panteón, por casa y por día. */
      cronicaPanteon: (estado.cronicaPanteon ?? []).slice(-500),
      /* Último resultado de acusación, para el aviso de inicio de turno. */
      ultimaAcusacion: estado.ultimaAcusacion ?? null,
      rectaFinal: estado.rectaFinal
        ? {
            activa: true,
            inicio: estado.rectaFinal.inicio,
            lista: calcularRecta(estado).map((f) => ({
              jugadorId: f.jugadorId,
              nombre: f.nombre,
              terminado: f.terminado,
              tiempoMs: f.tiempoMs,
              fallos: f.fallos,
              velocidad: f.velocidad,
              augurios: f.augurios,
              total: f.total,
              puesto: f.puesto,
            })),
            ganador: estado.final?.ganador ?? null,
          }
        : null,
      nombresGriegos: NOMBRES_GRIEGOS,
      /* Las casas con hijos en la mesa: las únicas insignias que se ofrecen. */
      casas: diosesEnMesa(estado),
      _datosPrueba: true,
    };
  },

  vista(estado, jugadorId) {
    activarRectaFinal(estado);
    const yo = estado.jugadores[jugadorId];
    if (!yo) return {};
    const rfYo = estado.rectaFinal?.jugadores?.[jugadorId] ?? null;

    const linaje = estado.linaje?.[jugadorId] ?? null;
    const insignia = estado.farol?.[jugadorId] ?? null;
    const reto = yo.reto
      ? {
          sala: yo.reto.sala,
          nombre: nombreSala(estado, yo.reto.sala),
          franjas: yo.reto.franjas,
        }
      : null;

    /* R92: los cinco escondites de la sala en la que acabas de entrar, cerrados.
       Se busca a ciegas: solo se manda cuántos hay. Lo que no se registra se
       queda dentro, también a ciegas, para el siguiente. */
    /* Balanza: los dos montones se ven antes de elegir. */
    const salaBalanza = yo.balanza ? estado.salas.find((s) => s.id === yo.balanza.sala) : null;
    const balanza = yo.balanza
      ? {
          sala: yo.balanza.sala,
          nombre: salaBalanza?.nombre ?? "la sala",
          montones: (salaBalanza?.montones ?? []).map((m) => ({
            cofres: [...m.cofres],
            llaves: [...m.llaves],
            dracmas: m.dracmas,
            objetos: m.objetos.map((clave) => NOMBRE_OBJETO[clave] ?? clave),
          })),
        }
      : null;

    /* Eco: el orden de los discos de esta sala, ya echado. */
    const eco = yo.eco
      ? {
          sala: yo.eco.sala,
          nombre: nombreSala(estado, yo.eco.sala),
          secuencia: [...(yo.eco.secuencia ?? [])],
        }
      : null;

    /* La Pesada de Zeus: las dos rondas con su cifra, su tiempo y sus piezas. */
    const peso = yo.peso
      ? {
          sala: yo.peso.sala,
          nombre: nombreSala(estado, yo.peso.sala),
          rondas: (yo.peso.rondas ?? []).map((r) => ({ meta: r.meta, tiempo: r.tiempo, piezas: [...r.piezas] })),
        }
      : null;

    const salaSaqueo = yo.saqueo ? estado.salas.find((s) => s.id === yo.saqueo.sala) : null;
    const saqueo = yo.saqueo
      ? {
          sala: yo.saqueo.sala,
          nombre: salaSaqueo?.nombre ?? "la sala",
          huecos: (salaSaqueo?.huecos ?? []).length,
          elige: ELECCIONES,
        }
      : null;

    return {
      dracmas: yo.dracmas,
      visitadasSiempre: [...(yo.visitadasSiempre ?? [])],
      fase: estado.fase,
      teToca: estado.fase === "escondite" ? !yo.escondite : turnoDia(estado) === jugadorId,
      linaje,
      insignia,
      apodo: estado.apodos?.[jugadorId] ?? null,
      insigniaFalsa: !!insignia && insignia !== linaje,
      farolDesde: estado.farolDesde?.[jugadorId] ?? null,
      hermanos: hermanosDe(estado.linaje ?? {}, jugadorId).map((id) => ({
        id,
        nombre: nombreDe(estado, id),
      })),
      /* Objetos armados: la máscara y el espejo preparados en la sala actual,
         y la balanza que da una acusación directa gratis. */
      mascaraArmada: !!yo.mascaraArmada,
      espejoArmado: !!yo.espejoArmado,
      acusacionDirectaGratis: !!yo.acusacionDirectaGratis,
      escudoNoche: !!yo.escudoNoche,
      dagaNoche: !!yo.dagaNoche,
      /* Lo tuyo: la bolsa es lo robable, el estante es seguro (R83). */
      bolsa: identidades(estado, yo.bolsa),
      estante: identidades(estado, yo.estante),
      usados: identidades(estado, yo.usados ?? { cofres: [], llaves: [] }),
      abrir: abribles(estado, jugadorId),
      abiertos: yo.abiertos ?? [],
      /* R124: antes de empezar la cuenta atrás no se ven los augurios. */
      pistas: estado.rectaFinal && !rfYo?.empezado ? [] : yo.cuaderno,
      todosAugurios: todosAugurios(estado, jugadorId),
      llavesSala: yo.llavesSala.map((id) => ({ id, nombre: nombreSala(estado, id) })),
      reto,
      saqueo,
      hiloBloqueado: yo.hiloBloqueado ? { sala: yo.sala, nombre: nombreSala(estado, yo.sala) } : null,
      balanza,
      eco,
      peso,
      ultimoBotin: yo.ultimoBotin ?? null,
      fogataRoja: (estado.fogatasRoja ?? []).includes(estado.farol?.[jugadorId] ?? estado.linaje?.[jugadorId]),
      fogataRojaRevelado: estado.fogataRojaRevelado ?? null,
      fogataRojaObligado: (estado.fogataRojaObligados ?? []).includes(jugadorId),
      cambioInsigniaPendiente: yo.cambioInsigniaPendiente ?? null,
      /* Avisos privados: lo que te ha pasado, día a día. */
      avisos: (yo.avisos ?? []).slice(-40),
      fogataAzul: (estado.fogatasAzul ?? []).includes(estado.farol?.[jugadorId] ?? estado.linaje?.[jugadorId]),
      fogataAzulCaseta: estado.fogataAzulCaseta ?? null,
      fogataAzulDios: estado.fogataAzulDios ?? null,
      fogataVerde: (estado.fogatasVerde ?? []).includes(estado.farol?.[jugadorId] ?? estado.linaje?.[jugadorId]),
      fogatasRoja: estado.fogatasRoja ?? [],
      fogatasAzul: estado.fogatasAzul ?? [],
      fogatasVerde: estado.fogatasVerde ?? [],
      fogatasRojaRevelado: estado.fogatasRojaRevelado ?? {},
      fogataRojaObligados: estado.fogataRojaObligados ?? [],
      regaloVerde: yo.regaloVerde ?? null,
      ultimoRegaloRecogidoDia: yo.ultimoRegaloRecogidoDia ?? 0,
      regaloAzul: yo.regaloAzul ?? null,
      farolAjenoObligatorio: !!estado.farolAjenoObligatorio,
      bonusSospechas: !!yo.bonusSospechas,
      sospechas: yo.sospechas ?? {},
      aciertosSospechas: yo.aciertosSospechas ?? 0,
      premioSalaSospechas: !!yo.premioSalaSospechas,
      premioSalaSospechasDia: yo.premioSalaSospechasDia ?? 0,
      recompensaSospechasDia: yo.recompensaSospechasDia ?? 0,
      augurioSospechasDia: yo.augurioSospechasDia ?? 0,
      sospechasDia: yo.sospechasDia ?? 0,
      /* Semidiós → día en que ya tocaste su insignia. La interfaz cierra el
         slot hasta mañana. */
      sospechasHechas: yo.sospechasHechas ?? {},
      /* R57–R61: si puedes presentar tus altares y salir, o hasta qué día
         estás bloqueado por un intento fallido. */
      salidaOlimpo: salidaOlimpo(estado, jugadorId),
      rectaFinal: estado.rectaFinal
        ? {
            activa: true,
            inicio: estado.rectaFinal.inicio,
            autor: estado.rectaFinal.autor === jugadorId,
            empezado: !!rfYo?.empezado,
            terminado: !!rfYo?.terminado,
            empezadoEn: rfYo?.empezado ?? null,
            tiempoMs: rfYo?.tiempoMs ?? null,
            fallos: rfYo?.fallos ?? 0,
            bloqueado: !rfYo?.empezado,
          }
        : null,
      cristalVisto: yo.cristalVisto ?? null,
      recompensasPendientes: (yo.recompensasPendientes ?? []).slice(-6),
      recompensasHoy: (yo.recompensasHoy ?? []).slice(-12),
      bonusSalasMotivos: [...(yo.bonusSalasMotivos ?? [])],
      veredictosPendientes: (yo.veredictosPendientes ?? []).slice(-6),
      totalSospechas: Math.max(0, (estado.orden?.length ?? 1) - 1),
      /* Depuración de mesa: lo que el reparto ha dejado en cada sala —tipo y
         piezas—, para mirar la organización del día desde el tablero. No viaja
         en `publica` (R31); se quita cuando el diseñador deje de mirarla. */
      reparto: estado.salas.map((s) => ({
        sala: s.id,
        tipo: s.tipo,
        cuerpos: [...(s.cuerpos ?? [s.tipo])],
        cofres: [...s.contenido.cofres],
        llaves: [...s.contenido.llaves],
        dracmas: s.contenido.dracmas,
        objetos: s.contenido.objetos.map((clave) => NOMBRE_OBJETO[clave] ?? clave),
        claves: [...s.contenido.objetos],
      })),
      escondite: yo.escondite ? { id: yo.escondite, nombre: nombreCaseta(yo.escondite) } : null,
      veloArmado: !!yo.veloArmado,
      /* R117: a quién ha marcado para robar esta noche (solo sus ojos). */
      robo: [...(yo.robo ?? [])],
      /* Acusaciones pendientes en las que este jugador debe votar. */
      acusacionesPendientes: (estado.acusaciones ?? [])
        .filter((ac) => !ac.resuelta && ac.votantes.includes(jugadorId) && ac.votos[jugadorId] === undefined)
        .map((ac) => ({ id: ac.id, acusador: ac.acusador, acusadorNombre: nombreDe(estado, ac.acusador), victima: ac.victima, victimaNombre: nombreDe(estado, ac.victima), directa: !!ac.directa })),
      /* Si este jugador es el acusado, lo ve aunque no esté en la sala. */
      acusadoPor: (estado.acusaciones ?? [])
        .filter((ac) => !ac.resuelta && ac.victima === jugadorId)
        .map((ac) => ({ id: ac.id, acusador: ac.acusador, acusadorNombre: nombreDe(estado, ac.acusador) })),
      acusacionHoy: yo.acusacionDia === estado.dia,
      acusadosHoy: [...new Set((estado.acusaciones ?? []).map((ac) => ac.victima))],
      noche: yo.noche ?? null,
      entroHoy: yo.entroHoy,
      /* Cuántas salas del día lleva gastadas, y cuántas le tocan: dos con la
         insignia de su padre, una de farol (R116). El cliente lo usa para la
         guía del turno. */
      entradas: yo.entradas,
      topeSalas: salasDelDia(estado, jugadorId),
      cabecera: {
        texto: `Día ${estado.dia} en el Olimpo`,
        /* La plataforma pinta la cabecera en trozos: el día en oro y el sitio
           en gris. `texto` sigue ahí por si alguien lee solo eso. */
        partes: [
          { texto: `Día ${estado.dia}`, tono: "oro" },
          { texto: " en el Olimpo", tono: "gris" },
        ],
        recursos: [{ icono: "dracma", valor: yo.dracmas, etiqueta: "dracmas" }],
      },
    };
  },

  bot(estado, jugadorId) {
    normalizar(estado);
    const acciones = olimpo.legales(estado, jugadorId);
    if (!acciones.length) return null;

    /* R124: recta final. El bot empieza cuando le toca y sale cuando se
       cumple el tiempo de resolución que le tocó. */
    if (estado.rectaFinal) {
      const r = estado.rectaFinal.jugadores[jugadorId];
      if (!r || r.terminado) return null;
      if (!r.empezado) return acciones.find((a) => a.tipo === "empezar_recta") ?? { tipo: "empezar_recta" };
      if (!Number.isFinite(r.esperaMs) || AHORA() - r.empezado < r.esperaMs) return null;
      return { tipo: "salir_olimpo", altares: estado.cuadro?.solucion ?? [] };
    }
    const votoPendiente = acciones.find((a) => a.tipo === "votar_acusacion");
    if (votoPendiente) {
      votoPendiente.voto = Math.random() < 0.5 ? "si" : "no";
      return votoPendiente;
    }

    /* Fogata verde: recoger el regalo disponible antes que nada (no gasta turno). */
    const recogerRegalo = acciones.find((a) => a.tipo === "recoger_regalo");
    if (recogerRegalo) return recogerRegalo;
    /* Fogata azul: recoger el regalo (una sala más) antes que nada. */
    const recogerRegaloAzul = acciones.find((a) => a.tipo === "recoger_regalo_azul");
    if (recogerRegaloAzul) return recogerRegaloAzul;

    /* Fogata roja: cambiar de insignia si está obligado, antes de cualquier otra cosa.
       El cambio obligado deja el compromiso pendiente (no toca `cambios`), así
       que se prioriza mientras no se haya elegido. */
    const cambioForzado = acciones.find((a) => a.tipo === "cambiar_farol");
    const obligadoRojo = (estado.fogataRojaObligados ?? []).includes(jugadorId);
    if (cambioForzado && obligadoRojo && !estado.jugadores[jugadorId]?.cambioInsigniaPendiente) {
      /* Elige al azar entre las insignias libres (que ningún otro obligado
         haya elegido ya) para que los bots no se vayan todos a la misma. */
      const opciones = acciones.filter((a) => a.tipo === "cambiar_farol");
      const usados = new Set(estado.orden.map((o) => estado.jugadores[o]?.cambioInsigniaPendiente).filter(Boolean));
      const libres = opciones.filter((a) => !usados.has(a.dios));
      const lista = libres.length ? libres : opciones;
      return lista[Math.floor(Math.random() * lista.length)];
    }

    /* Agradecer al padre si ha visitado. */
    const agradecer = acciones.find((a) => a.tipo === "agradecer_padre");
    if (agradecer) return agradecer;

    if (estado.fase === "farol") {
      const linaje = estado.linaje[jugadorId];
      // 50/50: pick true insignia or a random different god
      const usarVerdad = Math.random() < 0.5;
      if (usarVerdad) return acciones.find((a) => a.dios === linaje) ?? acciones[0];
      const falsas = acciones.filter((a) => a.dios !== linaje);
      return falsas[Math.floor(Math.random() * falsas.length)] ?? acciones[0];
    }

    if (estado.fase === "escondite") {
      /* R117: si va de farol, primero roba a alguien y después elige caseta. */
      const dormir = acciones.filter((a) => a.tipo === "esconderse");
      const lista = dormir.length ? dormir : acciones;
      return lista[Math.floor(Math.random() * lista.length)];
    }

    /* Gastadas sus salas, el bot elige caseta: su turno no pasa hasta entonces. */
    if (estado.fase === "dia" && estado.jugadores[jugadorId]?.entroHoy) {
      const yoBot = estado.jugadores[jugadorId];
      if (!yoBot.escondite) {
        const dormir = acciones.filter((a) => a.tipo === "esconderse");
        const marcar = acciones.filter(
          (a) => a.tipo === "robar" && !(yoBot.robo ?? []).includes(a.victima)
        );
        if (marcar.length && Math.random() < 0.5) {
          return marcar[Math.floor(Math.random() * marcar.length)];
        }
        return dormir[Math.floor(Math.random() * dormir.length)] ?? acciones[0];
      }
    }

    /* R92: si le queda un saqueo abierto, elige tres escondites al azar. */
    if (estado.jugadores[jugadorId]?.saqueo) {
      const huecos = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5).slice(0, ELECCIONES);
      return { tipo: "saquear", elecciones: huecos };
    }

    /* R94: el pulso es una prueba de mano; el bot para a ciegas. */
    if (estado.jugadores[jugadorId]?.reto) {
      return { tipo: "parar", paradas: [Math.random(), Math.random(), Math.random()] };
    }

    /* La balanza: coge un montón al azar. */
    if (estado.jugadores[jugadorId]?.balanza) {
      return { tipo: "elegir_balanza", monton: Math.random() < 0.5 ? 0 : 1 };
    }

    /* El eco: el bot repite una secuencia al azar. */
    if (estado.jugadores[jugadorId]?.eco) {
      const secuencia = estado.jugadores[jugadorId].eco.secuencia ?? [];
      return { tipo: "eco", toques: secuencia.map(() => Math.floor(Math.random() * 10)) };
    }

    /* La pesada: el bot coge piezas al azar y casi siempre se lleva la mitad. */
    if (estado.jugadores[jugadorId]?.peso) {
      const rondas = estado.jugadores[jugadorId].peso.rondas ?? [];
      return {
        tipo: "pesar",
        rondas: rondas.map((r) => {
          const cuantas = 1 + Math.floor(Math.random() * Math.min(3, r.piezas.length));
          return r.piezas
            .map((_, i) => i)
            .sort(() => Math.random() - 0.5)
            .slice(0, cuantas);
        }),
      };
    }

    /* El día de un bot: lo primero los cofres, que no gastan turno; después
       entra en salas hasta gastar sus dos entradas del día, y solo si no le
       queda ninguna puerta a mano se queda fuera. */
    const veredictoPendiente = acciones.find((a) => a.tipo === "aplicar_veredictos");
    if (veredictoPendiente) return veredictoPendiente;

    const abrirCofre = acciones.find((a) => a.tipo === "abrir_cofre");
    if (abrirCofre) return abrirCofre;

    const entrar = acciones.filter((a) => a.tipo === "entrar_sala");
    if (entrar.length) return entrar[Math.floor(Math.random() * entrar.length)];

    /* Si le sobra dinero, de vez en cuando compra la llave de una sala. */
    const llaves = acciones.filter((a) => a.tipo === "comprar_llave");
    if (llaves.length && Math.random() < 0.6) {
      return llaves[Math.floor(Math.random() * llaves.length)];
    }

    return acciones.find((a) => a.tipo === "ahorrar") ?? acciones[0];
  },
};

export default olimpo;
