/* Linaje e insignias de Olimpo: R1–R7.

   Cinco dioses sorteados por la mesa, hermanos cuando hay más de cinco
   jugadores, linaje secreto y un farol público que puede ser la insignia real
   o una falsa de otro dios. La falsa solo engaña: no cambia nada mecánico. */

import test from "node:test";
import assert from "node:assert/strict";

import olimpo from "../juego/olimpo.js";

/* Estas pruebas corren con las reglas de verdad: turnos y noche. */
olimpo.taller(false);
import { sortearLinajes } from "../juego/olimpo/linaje.js";
import { DIOSES } from "../juego/olimpo/matriz.js";

const mesa = (n) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `Jugador ${i + 1}` }));

/* Enciende un farol por la vía legal: la acción tiene que estar en `legales`. */
function encender(estado, id, dios) {
  const accion = olimpo.legales(estado, id).find((a) => a.tipo === "farol" && a.dios === dios);
  assert.ok(accion, `${id} no puede encender la insignia de ${dios}`);
  return olimpo.aplicar(estado, id, accion);
}

/* Cierra el día por la vía legal: todos eligen caseta y el monstruo pasa. */
function dormir(estado) {
  for (const id of estado.orden) {
    const accion = olimpo.legales(estado, id).find((a) => a.tipo === "esconderse");
    assert.ok(accion, `${id} no puede elegir caseta`);
    olimpo.aplicar(estado, id, accion);
  }
}

/* El clan es el grupo de hermanos que comparte dios. */
function clanesDe(estado) {
  const clanes = new Map();
  for (const id of estado.orden) {
    const dios = estado.linaje[id];
    clanes.set(dios, (clanes.get(dios) ?? 0) + 1);
  }
  return clanes;
}

test("el reparto va por clanes: nunca un dios por cabeza y siempre sobran dioses", () => {
  for (let n = 3; n <= 8; n++) {
    for (let vuelta = 0; vuelta < 4; vuelta++) {
      const estado = olimpo.crear({ jugadores: mesa(n) });
      const clanes = clanesDe(estado);

      for (const id of estado.orden) {
        assert.ok(DIOSES.includes(estado.linaje[id]), `linaje inventado: ${estado.linaje[id]}`);
      }

      const tamanos = [...clanes.values()];
      assert.equal(tamanos.reduce((a, b) => a + b, 0), n);
      for (const tam of tamanos) assert.ok(tam <= 3, `clan de ${tam} con ${n} jugadores`);
      assert.ok(tamanos.filter((t) => t === 1).length <= 1, `más de un suelto con ${n} jugadores`);

      /* Lo que de verdad importa: sobran dioses, así que contar faroles no
         delata a nadie y una insignia de un dios ausente no se desmiente. */
      assert.ok(clanes.size < DIOSES.length, `con ${n} jugadores no sobra ningún dios`);
    }
  }
});

test("cuatro jugadores: dos parejas de hermanos y tres dioses fuera de la mesa", () => {
  for (let vuelta = 0; vuelta < 10; vuelta++) {
    const estado = olimpo.crear({ jugadores: mesa(4) });
    const clanes = clanesDe(estado);

    assert.equal(clanes.size, 2, "con cuatro jugadores salen dos clanes");
    for (const tam of clanes.values()) assert.equal(tam, 2);
    assert.equal(DIOSES.length - clanes.size, 3, "sobran tres dioses sin mesa");

    /* Cada uno tiene exactamente un hermano, y lo sabe. */
    for (const id of estado.orden) {
      assert.equal(olimpo.vista(estado, id).hermanos.length, 1);
    }
  }
});

test("cinco jugadores: dos linajes o tres, pero nunca cinco", () => {
  for (let vuelta = 0; vuelta < 10; vuelta++) {
    const estado = olimpo.crear({ jugadores: mesa(5) });
    const clanes = clanesDe(estado);
    assert.ok(clanes.size === 2 || clanes.size === 3, `han salido ${clanes.size} linajes con cinco jugadores`);
    assert.ok([...clanes.values()].filter((t) => t === 1).length <= 1);
  }
});

test("los dioses de los clanes son al azar: no hay clanes fijos por número de jugadores", () => {
  /* La forma del reparto sí es fija (con cuatro, 2+2), pero qué dioses caen
     cambia en cada mesa: la primera versión del sorteo repartía siempre los
     mismos y eso dejaba el juego leído antes de empezar. */
  const parejas = new Set();
  const primeros = new Map();
  const ids = ["a", "b", "c", "d"];

  for (let s = 1; s <= 300; s++) {
    const linaje = sortearLinajes(ids, s * 7919);
    const dioses = [...new Set(ids.map((id) => linaje[id]))].sort();
    parejas.add(dioses.join(" + "));
    primeros.set(linaje.a, (primeros.get(linaje.a) ?? 0) + 1);
  }

  assert.equal(parejas.size, 10, `con cuatro jugadores solo salen ${parejas.size} combinaciones de dioses`);
  for (const [dios, veces] of primeros) {
    assert.ok(veces < 120, `el primer clan es ${dios} en ${veces} de 300 mesas`);
  }
});

test("el clan lo pone la semilla: misma semilla, mismo reparto", () => {
  const ids = ["x", "y", "z", "w"];
  assert.deepEqual(sortearLinajes(ids, 4242), sortearLinajes(ids, 4242));

  const repartos = new Set([4242, 4243, 4244, 4245, 4246].map((s) => JSON.stringify(sortearLinajes(ids, s))));
  assert.ok(repartos.size > 1, "la semilla no cambia el reparto");
});

test("los hermanos son el clan entero, y como mucho uno se queda suelto", () => {
  for (let n = 4; n <= 8; n++) {
    const estado = olimpo.crear({ jugadores: mesa(n) });
    const clanes = clanesDe(estado);
    let sueltos = 0;

    for (const id of estado.orden) {
      const { hermanos } = olimpo.vista(estado, id);
      if (!hermanos.length) sueltos += 1;
      assert.equal(hermanos.length, clanes.get(estado.linaje[id]) - 1);
      for (const h of hermanos) {
        assert.notEqual(h.id, id);
        assert.equal(estado.linaje[h.id], estado.linaje[id]);
      }
    }
    assert.ok(sueltos <= 1, `con ${n} jugadores hay ${sueltos} sueltos`);
  }
});

test("nadie empieza con farol: la mesa espera a que cada uno encienda el suyo", () => {
  const estado = olimpo.crear({ jugadores: mesa(3) });

  assert.equal(estado.fase, "farol");
  assert.equal(olimpo.turno(estado), null, "el reparto de faroles no tiene turnos");
  assert.equal(olimpo.publica(estado).turno, null);

  for (const id of estado.orden) {
    assert.equal(estado.farol[id], null);
    const acciones = olimpo.legales(estado, id);
    const casas = [...new Set(Object.values(estado.linaje))];
    const faroles = acciones.filter((a) => a.tipo === "farol");
    assert.equal(faroles.length, casas.length, "solo las casas con hijos");
    for (const a of faroles) {
      assert.ok(casas.includes(a.dios), `casa vacía ofrecida: ${a.dios}`);
    }
    /* En la misma pantalla se elige el nombre griego con el que te verá la
       mesa; no es una jugada y no sustituye a los faroles. */
    assert.ok(acciones.some((a) => a.tipo === "apodo"));
  }

  /* Nadie puede entrar en una sala antes de encender el farol. */
  const conSala = olimpo.aplicar(estado, "j0", { tipo: "entrar_sala", sala: estado.salas[0].id });
  assert.equal(conSala.estado.fase, "farol");
  assert.equal(conSala.estado.jugadores.j0.dracmas, 3);
});

test("el farol puede ser el real o uno falso, y el linaje no cambia", () => {
  /* Con cuatro jugadores hay siempre dos casas con hijos: se puede mentir. */
  const estado = olimpo.crear({ jugadores: mesa(4) });
  const [a, b, c] = estado.orden;
  const suyo = estado.linaje[a];
  /* La mentira se elige contra el linaje de b, no contra el de a: si no, la
     prueba depende de que el sorteo no le dé a b justo esa insignia. */
  const mentira = [...new Set(Object.values(estado.linaje))].find((d) => d !== estado.linaje[b]);

  encender(estado, a, suyo);
  encender(estado, b, mentira);
  encender(estado, c, estado.linaje[c]);

  const va = olimpo.vista(estado, a);
  const vb = olimpo.vista(estado, b);

  assert.equal(va.insignia, suyo);
  assert.equal(va.insigniaFalsa, false);
  assert.equal(vb.insignia, mentira);
  assert.equal(vb.insigniaFalsa, true, "llevar la insignia de otro dios es mentir");
  /* El linaje es lo que eres, no lo que llevas: no cambia por mentir. */
  assert.equal(vb.linaje, estado.linaje[b]);
  assert.equal(vb.linaje === mentira, false);

  /* R7: la insignia falsa no toca nada mecánico. */
  assert.equal(estado.jugadores[b].dracmas, 3);
  assert.equal(estado.jugadores[b].abiertos.length, 0);
});

test("la mesa abre el día 1 cuando están todos, y el reparto de faroles se cierra", () => {
  const estado = olimpo.crear({ jugadores: mesa(2) });
  const [a, b] = estado.orden;

  encender(estado, a, estado.linaje[a]);
  assert.equal(estado.fase, "farol", "con un farol sin encender la mesa no arranca");

  encender(estado, b, estado.linaje[b]);
  assert.equal(estado.fase, "dia");
  /* La plataforma deja actuar a cualquiera (abrir cofres no gasta turno); el
     turno del día es el que se publica en la mesa. */
  assert.equal(olimpo.turno(estado), null);
  assert.equal(olimpo.publica(estado).turno, a);
  assert.ok(olimpo.legales(estado, a).some((x) => x.tipo === "entrar_sala"));

  /* El reparto ya está hecho: las acciones de farol no vuelven, y una acción
     de farol inventada no enciende nada. Cambiar de insignia es otra cosa
     (`cambiar_farol`), y esa sí se puede, una vez al día. */
  assert.equal(olimpo.legales(estado, a).some((x) => x.tipo === "farol"), false);
  const suyo = estado.farol[a];
  const ajeno = DIOSES.find((d) => d !== suyo);
  olimpo.aplicar(estado, a, { tipo: "farol", dios: ajeno });
  assert.equal(estado.farol[a], suyo, "el farol no se enciende dos veces");
});

test("R79: el farol se cambia una vez al día, al empezar el turno, y no gasta la jugada", () => {
  const estado = olimpo.crear({ jugadores: mesa(2) });
  const [a, b] = estado.orden;
  encender(estado, a, estado.linaje[a]);
  encender(estado, b, estado.linaje[b]);

  /* El reparto ya cuenta como el cambio del día 1: ese día no hay otro. */
  assert.equal(olimpo.legales(estado, a).some((x) => x.tipo === "cambiar_farol"), false);

  /* Día 1: los dos ahorran y amanece el día 2. */
  olimpo.aplicar(estado, a, olimpo.legales(estado, a).find((x) => x.tipo === "ahorrar"));
  olimpo.aplicar(estado, b, olimpo.legales(estado, b).find((x) => x.tipo === "ahorrar"));
  dormir(estado);
  assert.equal(estado.dia, 2);

  const turno = olimpo.publica(estado).turno;
  const cambios = olimpo.legales(estado, turno).filter((x) => x.tipo === "cambiar_farol");
  assert.equal(cambios.length, new Set(Object.values(estado.linaje)).size - 1, "solo las casas con hijos");
  assert.equal(cambios.some((x) => x.dios === estado.farol[turno]), false, "te ofrece la que ya llevas");

  /* Fuera de tu turno no se cambia nada. */
  const otro = estado.orden.find((id) => id !== turno);
  assert.equal(olimpo.legales(estado, otro).some((x) => x.tipo === "cambiar_farol"), false);

  const antes = estado.farol[turno];
  /* Con dos jugadores solo hay otra casa con hijos a la que cambiar. */
  const accion = cambios[0];
  olimpo.aplicar(estado, turno, accion);

  assert.equal(estado.farol[turno], accion.dios);
  assert.notEqual(estado.farol[turno], antes);
  assert.equal(olimpo.vista(estado, turno).insigniaFalsa, true);
  /* Queda apuntado desde qué día lleva puesta esta insignia: es lo que
     necesitará un mínimo de jornadas si algún día se cierra R80. */
  assert.equal(olimpo.vista(estado, turno).farolDesde, estado.dia);
  /* El linaje no se toca: cambias de máscara, no de padre. */
  assert.equal(estado.linaje[turno], olimpo.vista(estado, turno).linaje);
  /* Y sigue siendo su turno: la jugada no se ha gastado. */
  assert.equal(olimpo.publica(estado).turno, turno);
  assert.equal(estado.hechos.includes(turno), false);
  assert.ok(olimpo.legales(estado, turno).some((x) => x.tipo === "entrar_sala"));

  /* Una vez al día: el segundo intento no hace nada. */
  assert.equal(olimpo.legales(estado, turno).some((x) => x.tipo === "cambiar_farol"), false);
  const guardado = estado.farol[turno];
  olimpo.aplicar(estado, turno, { tipo: "cambiar_farol", dios: DIOSES.find((d) => d !== guardado) });
  assert.equal(estado.farol[turno], guardado);

  /* El cambio se ve en la mesa. */
  assert.equal(olimpo.publica(estado).jugadores.find((j) => j.id === turno).insignia, guardado);
});

test("R79: al día siguiente el farol vuelve a estar disponible", () => {
  const estado = olimpo.crear({ jugadores: mesa(2) });
  const [a, b] = estado.orden;
  encender(estado, a, estado.linaje[a]);
  encender(estado, b, estado.linaje[b]);

  /* Día 1: a cambia el farol y luego ahorra; b ahorra. */
  olimpo.aplicar(estado, a, olimpo.legales(estado, a).find((x) => x.tipo === "cambiar_farol"));
  olimpo.aplicar(estado, a, olimpo.legales(estado, a).find((x) => x.tipo === "ahorrar"));
  olimpo.aplicar(estado, b, olimpo.legales(estado, b).find((x) => x.tipo === "ahorrar"));
  dormir(estado);

  assert.equal(estado.dia, 2);
  const quien = olimpo.publica(estado).turno;
  assert.ok(quien);
  assert.ok(
    olimpo.legales(estado, quien).some((x) => x.tipo === "cambiar_farol"),
    "al amanecer el farol tiene que volver a poder cambiarse"
  );
});

test("el linaje es secreto: `publica` solo enseña el farol", () => {
  const estado = olimpo.crear({ jugadores: mesa(3) });
  const casa = estado.linaje[estado.orden[0]];
  for (const id of estado.orden) encender(estado, id, casa);

  const publico = olimpo.publica(estado);
  assert.ok(!JSON.stringify(publico).includes("linaje"), "la mesa ha publicado linajes");
  for (const j of publico.jugadores) {
    assert.equal(j.insignia, casa);
    assert.equal("linaje" in j, false);
  }

  /* Y en la vista de cada uno, su linaje de verdad está. */
  for (const id of estado.orden) {
    assert.equal(olimpo.vista(estado, id).linaje, estado.linaje[id]);
  }
});
