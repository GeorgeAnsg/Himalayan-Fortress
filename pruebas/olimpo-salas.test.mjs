/* Salas de Olimpo: el reparto del amanecer, la puerta única y el día (R88,
   R90–R95, R100–R104, R112).

   Lo que se comprueba:
   · que hay doce salas, seis abiertas y seis de pago, con su precio;
   · que el mapa de la partida no se mueve de un amanecer a otro;
   · que el juego completo se reparte sin repetir y sin perder nada;
   · que de una sala no se anuncia ni el tipo ni el contenido (R31);
   · que la puerta devuelve botín con las seis formas y el tipo solo cambia
     cómo se consigue: búsqueda entera, pulso por la mano, padre aparte;
   · que abrir cofres no gasta turno y entrar sí;
   · que al amanecer la bolsa pasa al estante y el reparto se rehace. */

import test from "node:test";
import assert from "node:assert/strict";

import olimpo from "../juego/olimpo.js";

/* Estas pruebas corren con las reglas de verdad: turnos y noche. */
olimpo.taller(false);
import { sortearNoche } from "../juego/olimpo/noche.js";
import {
  PRECIOS,
  CUERPOS_POR_SALA,
  aparecePadre,
  dichosDelDia,
  entrar,
  primera,
  repartir,
  verdes,
  vistaPublica,
} from "../juego/olimpo/salas.js";

const mesa = (n) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `Jugador ${i + 1}` }));

/* Enciende los faroles por la vía legal, como en una mesa de verdad. */
function conFaroles(n = 2) {
  const estado = olimpo.crear({ jugadores: mesa(n) });
  for (const id of estado.orden) {
    const accion = olimpo.legales(estado, id).find((a) => a.tipo === "farol");
    assert.ok(accion, `${id} no puede encender su farol`);
    olimpo.aplicar(estado, id, accion);
  }
  assert.equal(estado.fase, "dia");
  return estado;
}

/* La noche (R41, R108): cada uno elige caseta y, cuando están todos, el
   monstruo pasa y amanece. `lejosDelMonstruo` evita que la prueba dependa de
   que la caseta elegida caiga o no en la visita. */
function dormir(estado, { lejosDelMonstruo = false } = {}) {
  const { visita } = sortearNoche({ semilla: estado.cuadro.semilla, dia: estado.dia });
  for (const id of estado.orden) {
    const libres = olimpo.legales(estado, id).filter((a) => a.tipo === "esconderse");
    assert.ok(libres.length, `${id} no puede elegir caseta`);
    const accion = lejosDelMonstruo
      ? libres.find((a) => !visita.includes(a.caseta)) ?? libres[0]
      : libres[0];
    olimpo.aplicar(estado, id, accion);
  }
}

function salaCon({ tipo = "busqueda", paradas = null } = {}) {
  return {
    id: "sala-x",
    nombre: "Sala de prueba",
    premium: false,
    coste: 0,
    abierta: true,
    llaveDe: null,
    tipo,
    franjas:
      paradas ??
      [
        { centro: 0.5, ancho: 0.2 },
        { centro: 0.5, ancho: 0.2 },
        { centro: 0.5, ancho: 0.2 },
      ],
    contenido: { cofres: [4, 9], llaves: [2], dracmas: 4, objetos: ["cristal"] },
    /* R92: el contenido de la sala, repartido en sus cinco escondites. Fijo,
       para que la prueba no dependa del azar del reparto. */
    huecos: [
      { cofres: [4], llaves: [], dracmas: 0, objetos: [] },
      { cofres: [], llaves: [2], dracmas: 0, objetos: [] },
      { cofres: [9], llaves: [], dracmas: 0, objetos: [] },
      { cofres: [], llaves: [], dracmas: 4, objetos: [] },
      { cofres: [], llaves: [], dracmas: 0, objetos: ["cristal"] },
    ],
  };
}

/* El reparto del día no siempre trae una búsqueda: de las cuatro puertas que
   pueden serlo, todas pueden caer en balanza. Para las pruebas de R92 se impone
   el cuerpo en una puerta abierta que lo tenga en su repertorio: los escondites
   se reparten para todas las salas, así que la sala ya los tiene. */
function salaDeBusqueda(estado) {
  const ya = estado.salas.find((s) => !s.premium && s.tipo === "busqueda");
  if (ya) return ya;
  const sala = estado.salas.find((s) => !s.premium && (s.cuerpos ?? []).includes("busqueda"));
  assert.ok(sala, "ninguna puerta abierta admite búsqueda");
  sala.tipo = "busqueda";
  return sala;
}

/* Entra en una búsqueda y registra tres escondites con algo dentro: es el
   camino real de una jornada (R92), entrada y elección. */
function saquear(estado, id) {
  /* La visita del dios convierte la sala en una sala de dios y no siempre deja
     buscar: para las pruebas de botín se apaga aquí (tiene su propia prueba). */
  estado.jugadores[id].padreHoy = true;
  const suya = salaDeBusqueda(estado);
  const accion = olimpo
    .legales(estado, id)
    .find((x) => x.tipo === "entrar_sala" && x.sala === suya.id);
  assert.ok(accion, `${id} no puede entrar en ninguna búsqueda`);
  olimpo.aplicar(estado, id, accion);

  const sala = estado.salas.find((s) => s.id === accion.sala);
  const llenos = sala.huecos
    .map((h, i) => ({ h, i }))
    .filter(({ h }) => h.cofres.length || h.llaves.length || h.dracmas || h.objetos.length)
    .sort((a, b) => b.h.cofres.length - a.h.cofres.length)
    .slice(0, 3)
    .map(({ i }) => i);
  while (llenos.length < 3) llenos.push([0, 1, 2, 3, 4].find((i) => !llenos.includes(i)));
  olimpo.aplicar(estado, id, { tipo: "saquear", elecciones: llenos });
  /* Cerrar la pantalla del botín, que es modal: sin esto no se vuelve al día. */
  const seguir = olimpo.legales(estado, id).find((x) => x.tipo === "continuar");
  if (seguir) olimpo.aplicar(estado, id, seguir);
  return sala;
}

test("el amanecer pone doce salas: seis abiertas y seis de pago con su precio", () => {
  const estado = olimpo.crear({ jugadores: mesa(3) });
  assert.equal(estado.salas.length, 12);

  const abiertas = estado.salas.filter((s) => !s.premium);
  const premium = estado.salas.filter((s) => s.premium);
  assert.equal(abiertas.length, 6);
  assert.equal(premium.length, 6);

  for (const sala of abiertas) {
    assert.equal(sala.coste, 0);
    assert.equal(sala.abierta, true);
  }
  for (const sala of premium) {
    assert.ok(sala.coste > 0, "una de pago nunca cuesta cero");
    assert.equal(sala.abierta, false, "una de pago nace cerrada");
    assert.equal(sala.llaveDe, null);
  }

  /* R113: seis precios, uno de 5, tres de 3, uno de 2 y uno de 1. */
  assert.deepEqual(
    premium.map((s) => s.coste).sort((a, b) => a - b),
    PRECIOS.slice().sort((a, b) => a - b)
  );

  /* R88: repartidas por la fila, una de pago en cada par de puertas. */
  for (let par = 0; par < 6; par++) {
    const dos = estado.salas.slice(par * 2, par * 2 + 2);
    assert.equal(dos.filter((s) => s.premium).length, 1, `el par ${par + 1} no tiene una sola puerta de pago`);
  }

  /* R100: el tipo no mira el precio; los tres tipos están en la bolsa. */
  /* Cada puerta juega con su repertorio: el cuerpo del día sale de ahí. */
  estado.salas.forEach((sala, i) => {
    assert.ok(
      CUERPOS_POR_SALA[i].includes(sala.tipo),
      `la sala ${i + 1} es ${sala.tipo} y no está en su repertorio`
    );
    assert.deepEqual(sala.cuerpos, CUERPOS_POR_SALA[i]);
  });
});

test("el reparto no repite y no pierde ni un cofre ni una llave", () => {
  const estado = olimpo.crear({ jugadores: mesa(2) });
  const { cofres, llaves } = estado.cuadro;

  const enSalas = estado.salas.flatMap((s) => s.contenido.cofres);
  const conReserva = [...enSalas, ...estado.reserva.cofres];
  assert.equal(new Set(conReserva).size, conReserva.length, "hay un cofre repetido");
  assert.deepEqual(conReserva.slice().sort((a, b) => a - b), cofres.map((c) => c.numero));

  const llavesEnSalas = estado.salas.flatMap((s) => s.contenido.llaves);
  const llavesTodas = [...llavesEnSalas, ...estado.reserva.llaves];
  assert.equal(new Set(llavesTodas).size, llavesTodas.length, "hay una llave repetida");
  assert.deepEqual(llavesTodas.slice().sort((a, b) => a - b), llaves.map((l) => l.numero));

  /* La reserva de la casa guarda cada caja con su llave (R93). */
  for (const numero of estado.reserva.cofres) {
    assert.ok(estado.reserva.llaves.includes(numero), `la caja ${numero} de la reserva va sin llave`);
  }
});

test("de una sala no se anuncia ni el tipo ni lo que hay dentro (R31)", () => {
  const estado = olimpo.crear({ jugadores: mesa(2) });
  const publico = olimpo.publica(estado);
  const texto = JSON.stringify(publico);

  for (const sala of publico.salas) {
    assert.deepEqual(Object.keys(sala).sort(), ["abierta", "coste", "id", "llaveDe", "nombre", "premium"]);
  }
  assert.equal(texto.includes("franjas"), false);
  assert.equal(texto.includes("\"tipo\""), false);
  assert.equal(texto.includes("\"contenido\""), false);
});

test("una búsqueda deja elegir tres de cinco; el pulso exige la mano antes de tocar nada", () => {
  const busqueda = salaCon();
  assert.equal(entrar(busqueda), null, "sin tres elecciones no hay búsqueda");
  assert.equal(entrar(busqueda, { elecciones: [0, 0, 1] }), null, "los tres huecos son distintos");
  assert.equal(entrar(busqueda, { elecciones: [0, 1, 9] }), null, "no se elige fuera de la sala");

  const tres = entrar(busqueda, { elecciones: [0, 1, 2] });
  assert.equal(tres.gana, true);
  assert.deepEqual(tres.botin.cofres, [4, 9]);
  assert.deepEqual(tres.botin.llaves, [2]);
  assert.equal(tres.botin.dracmas, 0);
  assert.equal(tres.huecos.length, 5, "la sala siempre tiene cinco escondites");
  assert.deepEqual(tres.resto.objetos, ["cristal"], "lo que no se coge se queda");
  assert.equal(tres.resto.dracmas, 4, "los dracmas se quedan en su escondite");
  assert.deepEqual(tres.huecos[0], { cofres: [], llaves: [], dracmas: 0, objetos: [] }, "el hueco vaciado queda vacío");
  assert.deepEqual(tres.huecos[4].objetos, ["cristal"], "el escondite que no se toca sigue igual");

  const otra = salaCon();
  const otros = entrar(otra, { elecciones: [3, 4, 0] });
  assert.equal(otros.botin.dracmas, 4);
  assert.deepEqual(otros.botin.objetos, ["cristal"]);
  assert.deepEqual(otros.resto.cofres, [9], "deja la caja que no abrió");

  const pulso = salaCon({ tipo: "pulso" });
  assert.equal(entrar(pulso), null, "el pulso no se resuelve sin paradas");
  assert.equal(verdes([0.5, 0.52, 0.48], pulso.franjas), 3);

  const gana = entrar(pulso, { paradas: [0.5, 0.52, 0.48] });
  assert.equal(gana.gana, true);
  assert.deepEqual(gana.botin.cofres, [4, 9]);
  assert.equal(gana.resto.cofres.length, 0);

  /* R94: dos de tres ya no basta; fallar una estocada pierde el pulso. */
  const dos = entrar(pulso, { paradas: [0.5, 0.52, 0.02] });
  assert.equal(dos.gana, false, "con dos dentro no se gana");
  assert.equal(dos.verdes, 2);
  assert.deepEqual(dos.botin.cofres, [4, 9], "la mitad de cinco piezas son dos (R93)");
  assert.deepEqual(dos.resto.llaves, [2], "la llave se queda para el siguiente");

  const pierde = entrar(pulso, { paradas: [0.01, 0.99, 0.02] });
  assert.equal(pierde.gana, false);
  assert.deepEqual(pierde.botin.cofres, [4, 9], "sin pulso se lleva la mitad, hacia abajo (R93)");
  assert.deepEqual(pierde.botin.llaves, []);
  assert.equal(pierde.botin.dracmas, 0);
  assert.deepEqual(pierde.abiertos.map((a) => a.cofres), [[4], [9]], "una bolsa por pieza");
  assert.deepEqual(pierde.resto.cofres, []);
  assert.deepEqual(pierde.resto.llaves, [2]);
  assert.equal(pierde.resto.dracmas, 4);
});

test("el padre se aparece y la sala conserva su prueba (R95)", () => {
  const estado = conFaroles(2);
  const a = olimpo.publica(estado).turno;
  const sala = salaDeBusqueda(estado);
  const cofresAntes = [...sala.contenido.cofres];

  const accion = olimpo.legales(estado, a).find((x) => x.tipo === "entrar_sala" && x.sala === sala.id);
  assert.ok(accion);
  olimpo.aplicar(estado, a, accion);

  const yo = estado.jugadores[a];
  assert.equal(yo.padreHoy, true, "el que va último recibe la visita seguro (R106)");
  assert.ok(yo.dichos.length > 0, "el dios le deja un dicho");
  assert.equal(yo.saqueo?.sala, sala.id, "la visita no quita la prueba: siguen los escondites");
  assert.equal(yo.entradas, 0, "la sala cuenta cuando se resuelve, como cualquier otra");
  assert.deepEqual(sala.contenido.cofres, cofresAntes, "el botín sigue en la sala");
});

test("la balanza sirve la sala en dos montones y te llevas uno", () => {
  const sala = salaCon({ tipo: "balanza" });
  sala.montones = [
    { cofres: [4], llaves: [], dracmas: 2, objetos: [] },
    { cofres: [9], llaves: [2], dracmas: 2, objetos: ["cristal"] },
  ];

  assert.equal(entrar(sala), null, "sin montón no hay balanza");
  assert.equal(entrar(sala, { monton: 3 }), null, "solo hay dos montones");

  const a = entrar(sala, { monton: 0 });
  assert.deepEqual(a.botin.cofres, [4]);
  assert.equal(a.botin.dracmas, 2);
  assert.deepEqual(a.resto.cofres, [9], "el otro montón se queda en la sala");
  assert.deepEqual(a.resto.objetos, ["cristal"]);
  assert.equal(a.huecos, null, "la balanza no tiene escondites");

  const b = entrar(sala, { monton: 1 });
  assert.deepEqual(b.botin.llaves, [2]);
  assert.deepEqual(b.resto.cofres, [4]);
});

test("cada cuerpo sale de su repertorio y la balanza trae sus dos montones", () => {
  const cofres = Array.from({ length: 14 }, (_, i) => ({ numero: i + 1 }));
  const llaves = Array.from({ length: 14 }, (_, i) => ({ numero: i + 1 }));
  let balanzas = 0;

  for (let dia = 1; dia <= 20; dia++) {
    const { salas } = repartir({ semilla: 2024, dia, cofres, llaves });

    salas.forEach((sala, i) => {
      assert.ok(
        CUERPOS_POR_SALA[i].includes(sala.tipo),
        `día ${dia}, sala ${i + 1}: ${sala.tipo} no está en su repertorio`
      );
    });

    for (const sala of salas.filter((s) => s.tipo === "balanza")) {
      balanzas += 1;
      assert.equal(sala.montones.length, 2);
      assert.equal(
        sala.montones[0].cofres.length + sala.montones[1].cofres.length,
        sala.contenido.cofres.length,
        "entre los dos montones está todo lo que hay"
      );
      assert.equal(
        sala.montones[0].dracmas + sala.montones[1].dracmas,
        sala.contenido.dracmas
      );
    }
  }

  assert.ok(balanzas > 0, "en veinte días tiene que salir alguna balanza");
});

test("la prioridad de R27 es cajas, llaves, dracmas y objetos", () => {
  const soloLlave = primera({ cofres: [], llaves: [3], dracmas: 5, objetos: ["manos"] });
  assert.deepEqual(soloLlave.botin.llaves, [3]);
  assert.equal(soloLlave.botin.dracmas, 0);

  const soloDinero = primera({ cofres: [], llaves: [], dracmas: 5, objetos: ["manos"] });
  assert.equal(soloDinero.botin.dracmas, 5);
  assert.deepEqual(soloDinero.botin.objetos, []);

  const soloObjeto = primera({ cofres: [], llaves: [], dracmas: 0, objetos: ["manos"] });
  assert.deepEqual(soloObjeto.botin.objetos, ["manos"]);
  assert.equal(soloObjeto.resto.objetos.length, 0);
});

test("abrir un cofre no gasta turno y copia la pista al cuaderno (R84)", () => {
  const estado = conFaroles(2);
  const [a] = estado.orden;
  const numero = estado.cuadro.cofres[0].numero;

  estado.jugadores[a].bolsa.cofres.push(numero);
  estado.jugadores[a].bolsa.llaves.push(numero);

  const abrir = olimpo.legales(estado, a).find((x) => x.tipo === "abrir_cofre" && x.numero === numero);
  assert.ok(abrir, "con el cofre y su llave, abrir tiene que estar entre las acciones");

  /* No es el turno de nadie en concreto: se puede abrir esperando. */
  const antes = olimpo.publica(estado).turno;
  olimpo.aplicar(estado, a, abrir);

  const yo = estado.jugadores[a];
  assert.deepEqual(yo.abiertos, [numero]);
  assert.equal(yo.cuaderno[0].numero, numero);
  assert.equal(yo.cuaderno[0].texto, estado.cuadro.pistas.find((p) => p.numero === numero).texto);
  assert.equal(yo.bolsa.cofres.includes(numero), false, "el cofre se gasta al abrirlo");
  assert.equal(yo.bolsa.llaves.includes(numero), false, "la llave se gasta al abrirlo");
  assert.equal(olimpo.publica(estado).turno, antes, "abrir no mueve el turno");
});

test("entrar abre los cinco escondites; elegir tres cierra la sala y el botín va a la bolsa", () => {
  const estado = conFaroles(2);
  const a = olimpo.publica(estado).turno;
  const sala = salaDeBusqueda(estado);
  const antes = sala.huecos.map((h) => ({
    cofres: [...h.cofres],
    llaves: [...h.llaves],
    dracmas: h.dracmas,
    objetos: [...h.objetos],
  }));

  const accion = olimpo.legales(estado, a).find((x) => x.tipo === "entrar_sala" && x.sala === sala.id);
  assert.ok(accion, "una sala abierta se ofrece siempre");

  estado.jugadores[a].padreHoy = true; /* que no se cruce el dios (R95) */
  olimpo.aplicar(estado, a, accion);

  assert.equal(olimpo.publica(estado).turno, a, "mirar los cinco no gasta el turno");
  const vista = olimpo.vista(estado, a).saqueo;
  assert.equal(vista.huecos, 5, "hay cinco escondites");
  assert.equal(JSON.stringify(vista).includes("cofres"), false, "no se ve qué hay dentro (R31)");
  assert.ok(
    olimpo.legales(estado, a).every((x) => x.tipo === "saquear" || x.tipo === "abrir_cofre"),
    "con los escondites abiertos solo queda registrar"
  );

  /* Los tres escondites que más tienen: la caja primero, como jugaría nadie. */
  const llenos = antes
    .map((h, i) => ({ h, i }))
    .filter(({ h }) => h.cofres.length || h.llaves.length || h.dracmas || h.objetos.length)
    .sort((x, y) => y.h.cofres.length - x.h.cofres.length)
    .slice(0, 3)
    .map(({ i }) => i);
  while (llenos.length < 3) llenos.push([0, 1, 2, 3, 4].find((i) => !llenos.includes(i)));
  olimpo.aplicar(estado, a, { tipo: "saquear", elecciones: llenos });

  /* La prueba cierra con la pantalla de lo que te llevas, y es modal. */
  const botin = olimpo.vista(estado, a).ultimoBotin;
  assert.ok(botin, "al cerrar la prueba se enseña el botín");
  assert.equal(botin.sala, sala.id);
  assert.deepEqual(
    (botin.abiertos ?? []).map((b) => b.hueco),
    llenos,
    "el desglose trae una bolsa por escondite, en el orden registrado"
  );
  const suma = (botin.abiertos ?? []).reduce(
    (t, b) => ({
      cofres: t.cofres + b.cofres.length,
      llaves: t.llaves + b.llaves.length,
      dracmas: t.dracmas + b.dracmas,
      claves: t.claves + b.claves.length,
    }),
    { cofres: 0, llaves: 0, dracmas: 0, claves: 0 }
  );
  assert.deepEqual(
    suma,
    { cofres: botin.cofres.length, llaves: botin.llaves.length, dracmas: botin.dracmas, claves: botin.claves.length },
    "lo que hay en las bolsas suma el botín"
  );
  assert.deepEqual(
    olimpo.legales(estado, a).map((x) => x.tipo),
    ["continuar"],
    "con el botín en pantalla solo se puede continuar"
  );
  olimpo.aplicar(estado, a, { tipo: "continuar" });
  assert.equal(olimpo.vista(estado, a).ultimoBotin, null, "continuar lo cierra");

  const cogido = { cofres: [], llaves: [], dracmas: 0, objetos: [] };
  for (const i of llenos) {
    cogido.cofres.push(...antes[i].cofres);
    cogido.llaves.push(...antes[i].llaves);
    cogido.dracmas += antes[i].dracmas;
    cogido.objetos.push(...antes[i].objetos);
  }

  const yo = estado.jugadores[a];
  /* R29: dos salas por día. Con una cerrada el turno sigue siendo suyo. */
  assert.equal(yo.entradas, 1);
  assert.equal(yo.entroHoy, false, "aún le queda la segunda sala");
  assert.deepEqual(yo.bolsa.cofres, cogido.cofres);
  assert.deepEqual(yo.bolsa.llaves, cogido.llaves);
  assert.equal(yo.dracmas, 3 + cogido.dracmas);
  assert.equal(olimpo.publica(estado).turno, a, "la segunda sala es suya: el turno no pasa");
  assert.ok(olimpo.legales(estado, a).some((x) => x.tipo === "entrar_sala"), "y puede elegir otra");

  const quedan = estado.salas.find((s) => s.id === sala.id);
  const total = antes.reduce((n, h) => n + h.cofres.length, 0);
  assert.equal(quedan.contenido.cofres.length, total - cogido.cofres.length, "lo que no se coge se queda dentro");
});

test("una premium no se abre sin comprar su llave de sala (R87, R88)", () => {
  const estado = conFaroles(2);
  const a = olimpo.publica(estado).turno;
  /* Con los 3 dracmas de salida no se llega a la puerta más cara (R113). */
  const premium = estado.salas.find((s) => s.premium && s.coste <= 3);

  const entrarSin = olimpo.legales(estado, a).find((x) => x.tipo === "entrar_sala" && x.sala === premium.id);
  assert.equal(entrarSin, undefined, "sin llave de sala no se ofrece la premium");

  const comprar = olimpo.legales(estado, a).find((x) => x.tipo === "comprar_llave" && x.sala === premium.id);
  assert.ok(comprar, "con dracmas se puede comprar la llave");
  olimpo.aplicar(estado, a, comprar);

  assert.equal(estado.jugadores[a].dracmas, 3 - premium.coste);
  assert.deepEqual(estado.jugadores[a].llavesSala, [premium.id]);
  assert.equal(premium.llaveDe, a);
  assert.equal(olimpo.publica(estado).turno, a, "comprar no gasta la jugada");

  const entrarCon = olimpo.legales(estado, a).find((x) => x.tipo === "entrar_sala" && x.sala === premium.id);
  assert.ok(entrarCon, "con su llave, la premium se abre");
  estado.jugadores[a].padreHoy = true; /* la visita tiene su propia prueba */
  olimpo.aplicar(estado, a, entrarCon);

  assert.equal(premium.abierta, true, "después del primero queda abierta para todos");
  assert.deepEqual(estado.jugadores[a].llavesSala, [], "la llave de sala es de un solo uso");
});

test("al amanecer la bolsa pasa al estante y se reparte el día siguiente", () => {
  const estado = conFaroles(2);
  const primero = olimpo.publica(estado).turno;
  saquear(estado, primero);
  /* R29: con una sala no se cierra el día; el primero ahorra la segunda. */
  olimpo.aplicar(estado, primero, olimpo.legales(estado, primero).find((x) => x.tipo === "ahorrar"));

  const segundo = olimpo.publica(estado).turno;
  olimpo.aplicar(estado, segundo, olimpo.legales(estado, segundo).find((x) => x.tipo === "ahorrar"));

  assert.equal(estado.fase, "escondite", "con todos dentro cierra el día y cae la noche");
  dormir(estado, { lejosDelMonstruo: true });

  assert.equal(estado.dia, 2, "tras la noche, amanece");
  const yo = estado.jugadores[primero];
  assert.equal(yo.bolsa.cofres.length, 0, "la bolsa se vacía en el estante");
  assert.ok(yo.estante.cofres.length > 0, "lo cogido amanece a salvo en la cabaña");
  assert.equal(yo.entroHoy, false);

  /* El reparto del día 2 vuelve a llenar las salas y cierra las premium. */
  for (const premium of estado.salas.filter((s) => s.premium)) {
    assert.equal(premium.abierta, false);
    assert.equal(premium.llaveDe, null);
  }
  assert.equal(estado.hechos.length, 0);
});

test("el padre: media de las veces al azar, siempre si va a buscar al que peor va", () => {
  assert.equal(aparecePadre({ azar: () => 0.2 }), true);
  assert.equal(aparecePadre({ azar: () => 0.8 }), false);
  assert.equal(aparecePadre({ azar: () => 0.9, forzado: true }), true);
  assert.equal(aparecePadre({ azar: () => 0.1, forzado: true, yaVisitado: true }), false);
});

test("los dichos hablan del reparto y nunca de una sala con nombre (R31)", () => {
  const { salas } = repartir({
    semilla: 12345,
    dia: 1,
    cofres: Array.from({ length: 15 }, (_, i) => ({ numero: i + 1 })),
    llaves: Array.from({ length: 15 }, (_, i) => ({ numero: i + 1 })),
  });

  const dichos = dichosDelDia(salas);
  assert.ok(dichos.length > 0);
  for (const dicho of dichos) {
    assert.equal(typeof dicho, "string");
    assert.ok(dicho.length > 10);
    for (const sala of salas) assert.equal(dicho.includes(sala.nombre), false, `el dicho nombra ${sala.nombre}`);
  }
});

test("el reparto es determinista y el mapa no se mueve de un día a otro (R112)", () => {
  const cofres = Array.from({ length: 16 }, (_, i) => ({ numero: i + 1 }));
  const llaves = Array.from({ length: 16 }, (_, i) => ({ numero: i + 1 }));

  const uno = repartir({ semilla: 4242, dia: 3, cofres, llaves });
  const dos = repartir({ semilla: 4242, dia: 3, cofres, llaves });
  assert.deepEqual(
    uno.salas.map((s) => [s.tipo, s.contenido, s.franjas]),
    dos.salas.map((s) => [s.tipo, s.contenido, s.franjas])
  );

  /* R112: al amanecer todo vuelve a su misma sala —precios, cajas, llaves y
     escondites—, así que se puede volver a una sala a por lo que faltaba. */
  const mapa = (x) => x.salas.map((s) => [s.nombre, s.premium, s.coste, s.contenido, s.huecos]);
  const otro = repartir({ semilla: 4242, dia: 4, cofres, llaves });
  assert.deepEqual(mapa(otro), mapa(uno), "el mapa cambió de un día a otro");
  assert.deepEqual(otro.reserva, uno.reserva, "la reserva de la casa cambió de sitio");

  /* R91: lo que sí cambia con el día es el tipo, pero solo en las puertas que
     tienen más de un cuerpo. Las de un solo cuerpo son siempre del mismo: el
     repertorio cerrado manda (El Tártaro siempre pulso, el Eliseo siempre eco). */
  const mutables = CUERPOS_POR_SALA.flatMap((cuerpos, i) => (cuerpos.length > 1 ? [i] : []));
  assert.ok(mutables.length > 0, "alguna puerta tiene que tener más de un cuerpo");
  for (const i of mutables) {
    const vistos = new Set(
      Array.from(
        { length: 30 },
        (_, k) => repartir({ semilla: 4242, dia: k + 1, cofres, llaves }).salas[i].tipo
      )
    );
    assert.ok(vistos.size > 1, `la sala ${i + 1} sale siempre del mismo cuerpo`);
  }
});

test("vistaPublica no filtra nada de dentro", () => {
  const { salas } = repartir({
    semilla: 7,
    dia: 1,
    cofres: Array.from({ length: 14 }, (_, i) => ({ numero: i + 1 })),
    llaves: Array.from({ length: 14 }, (_, i) => ({ numero: i + 1 })),
  });
  const vista = vistaPublica(salas[0]);
  assert.equal("tipo" in vista, false);
  assert.equal("contenido" in vista, false);
  assert.equal("franjas" in vista, false);
});
