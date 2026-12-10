/* La noche de Olimpo: el campamento, el monstruo y el saqueo (R41, R108–R110).

   Lo que se comprueba:
   · que el campamento es otro sitio, un plano cuadrado de 4×4 con doce casetas
     alrededor de un patio de 2×2, y que no se confunde con las diez salas;
   · que el monstruo entra en dos o tres casetas distintas, sin reemplazo y sin
     mirar dónde duerme nadie;
   · que se lleva una sola cosa por bolsa, la primera según R27;
   · que el día no amanece hasta que todo el mundo elige caseta, y que el
     escondite es secreto: la mesa nunca ve dónde duerme cada uno;
   · que lo robado sale de la bolsa, no del estante, y vuelve a la mesa al
     amanecer (R81, R83). */

import test from "node:test";
import assert from "node:assert/strict";

import olimpo from "../juego/olimpo.js";

/* Estas pruebas corren con las reglas de verdad: turnos y noche. */
olimpo.taller(false);
import {
  ALTO,
  ANCHO,
  CASETAS,
  MONSTRUOS,
  PATIO,
  plano,
  saquear,
  sortearNoche,
} from "../juego/olimpo/noche.js";

const mesa = (n) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `Jugador ${i + 1}` }));

function conDia(n = 2) {
  const estado = olimpo.crear({ jugadores: mesa(n) });
  for (const id of estado.orden) {
    const accion = olimpo.legales(estado, id).find((a) => a.tipo === "farol");
    assert.ok(accion);
    olimpo.aplicar(estado, id, accion);
  }
  assert.equal(estado.fase, "dia");
  return estado;
}

function ahorrar(estado) {
  for (const id of estado.orden) {
    const accion = olimpo.legales(estado, id).find((a) => a.tipo === "ahorrar");
    assert.ok(accion, `${id} no puede ahorrar`);
    olimpo.aplicar(estado, id, accion);
  }
}

function esconder(estado, id, caseta) {
  const accion = olimpo.legales(estado, id).find((a) => a.tipo === "esconderse" && a.caseta === caseta);
  assert.ok(accion, `${id} no puede dormir en ${caseta}`);
  olimpo.aplicar(estado, id, accion);
}

test("el campamento es un plano cuadrado de 4×4 con doce casetas y un patio 2×2", () => {
  assert.equal(ANCHO, 4);
  assert.equal(ALTO, 4);
  assert.equal(CASETAS.length, 12);
  assert.equal(new Set(CASETAS.map((c) => c.id)).size, 12);

  const patio = new Set(PATIO.map((p) => `${p.col},${p.fila}`));
  assert.equal(patio.size, 4);
  assert.equal(new Set(CASETAS.map((c) => `${c.col},${c.fila}`)).size, 12, "dos casetas en la misma casilla");

  for (const c of CASETAS) {
    assert.ok(c.col >= 0 && c.col < ANCHO && c.fila >= 0 && c.fila < ALTO, `${c.nombre} se sale del plano`);
    assert.equal(patio.has(`${c.col},${c.fila}`), false, `${c.nombre} ocupa el patio`);
    assert.ok(c.nombre.length > 3);
  }

  /* El plano público es el mismo y no lleva a nadie dentro. */
  const publico = plano();
  assert.deepEqual(publico.casetas.map((c) => c.id), CASETAS.map((c) => c.id));
  assert.equal(JSON.stringify(publico).includes("escondite"), false);
});

test("el monstruo entra en dos o tres casetas distintas y no mira dónde duerme nadie", () => {
  for (let dia = 1; dia <= 30; dia++) {
    const { monstruo, visita } = sortearNoche({ semilla: 4242, dia });
    assert.ok(MONSTRUOS.includes(monstruo), `monstruo inventado: ${monstruo}`);
    assert.ok(visita.length === 2 || visita.length === 3, `visita de ${visita.length}`);
    assert.equal(new Set(visita).size, visita.length, "entra dos veces en la misma caseta");
    for (const id of visita) assert.ok(CASETAS.some((c) => c.id === id));
  }

  assert.deepEqual(sortearNoche({ semilla: 99, dia: 4 }), sortearNoche({ semilla: 99, dia: 4 }));

  const noches = new Set(
    Array.from({ length: 20 }, (_, i) => JSON.stringify(sortearNoche({ semilla: 7, dia: i + 1 }).visita))
  );
  assert.ok(noches.size > 3, "todas las noches son la misma visita");
});

test("el monstruo se lleva una sola cosa por bolsa, en el orden de R27", () => {
  const conTodo = saquear({ bolsa: { cofres: [4], llaves: [4], objetos: ["manos"] }, dracmas: 5 });
  assert.deepEqual(conTodo.robado.cofres, [4]);
  assert.deepEqual(conTodo.bolsa.llaves, [4]);
  assert.equal(conTodo.robado.dracmas, 0);
  assert.equal(conTodo.dracmas, 5);

  const sinCofre = saquear({ bolsa: { cofres: [], llaves: [4], objetos: ["manos"] }, dracmas: 5 });
  assert.deepEqual(sinCofre.robado.llaves, [4]);
  assert.deepEqual(sinCofre.bolsa.objetos, ["manos"]);
  assert.equal(sinCofre.dracmas, 5);

  const soloDinero = saquear({ bolsa: { cofres: [], llaves: [], objetos: ["manos"] }, dracmas: 5 });
  assert.equal(soloDinero.robado.dracmas, 1, "de los dracmas se lleva uno");
  assert.equal(soloDinero.dracmas, 4);

  const soloObjeto = saquear({ bolsa: { cofres: [], llaves: [], objetos: ["manos"] }, dracmas: 0 });
  assert.deepEqual(soloObjeto.robado.objetos, ["manos"]);
  assert.deepEqual(soloObjeto.bolsa.objetos, []);

  const vacia = saquear({ bolsa: { cofres: [], llaves: [], objetos: [] }, dracmas: 0 });
  assert.deepEqual(vacia.robado, { cofres: [], llaves: [], dracmas: 0, objetos: [] });
});

test("la noche es obligatoria: cierra el día y nadie actúa hasta elegir caseta", () => {
  const estado = conDia(2);
  ahorrar(estado);

  assert.equal(estado.fase, "escondite");
  assert.equal(estado.dia, 1, "el día no amanece hasta que pasa la noche");
  assert.equal(olimpo.publica(estado).turno, null, "el escondite es simultáneo");

  const [a] = estado.orden;
  const legales = olimpo.legales(estado, a);
  assert.equal(legales.length, CASETAS.length);
  for (const accion of legales) assert.equal(accion.tipo, "esconderse");
  assert.equal(legales.some((x) => x.tipo === "entrar_sala"), false, "de noche no se busca");

  const publico = olimpo.publica(estado);
  assert.equal(publico.campamento.casetas.length, 12);
  assert.equal(publico.noche, null);
  for (const j of publico.jugadores) {
    assert.equal("escondite" in j, false, "la mesa no ve dónde duerme nadie");
    assert.equal("caseta" in j, false);
  }
  assert.equal(JSON.stringify(publico.jugadores).includes("caseta"), false);

  /* Elegir una caseta no amanece ni gasta el día por sí solo. */
  esconder(estado, a, CASETAS[0].id);
  assert.equal(estado.fase, "escondite");
  assert.equal(estado.dia, 1);
  assert.equal(olimpo.legales(estado, a).length, 0, "ya ha elegido y no cambia de idea");
  olimpo.aplicar(estado, a, { tipo: "esconderse", caseta: CASETAS[1].id });
  assert.equal(estado.jugadores[a].escondite, CASETAS[0].id);
});

test("quien duerme en la caseta del monstruo pierde una cosa y el estante no se toca", () => {
  const estado = conDia(2);
  const [a, b] = estado.orden;
  estado.jugadores[a].bolsa.cofres.push(1);
  estado.jugadores[a].bolsa.llaves.push(1);
  estado.jugadores[a].estante.cofres.push(2);

  ahorrar(estado);

  const { monstruo, visita } = sortearNoche({ semilla: estado.cuadro.semilla, dia: estado.dia });
  const fuera = CASETAS.find((c) => !visita.includes(c.id)).id;
  esconder(estado, b, fuera);
  esconder(estado, a, visita[0]);

  assert.equal(estado.dia, 2);
  assert.equal(estado.fase, "dia");
  assert.equal(estado.noche.monstruo, monstruo);
  assert.deepEqual(estado.noche.visita, visita);
  assert.equal(olimpo.publica(estado).noche.dia, 1, "la mesa sabe en qué casetas entró");

  const noche = olimpo.vista(estado, a).noche;
  assert.equal(noche.enTuCaseta, true);
  assert.deepEqual(noche.robado.cofres, [1], "lo primero es la caja (R27)");

  assert.equal(estado.jugadores[a].bolsa.cofres.includes(1), false);
  assert.equal(estado.jugadores[a].estante.cofres.includes(1), false, "lo robado no llega al estante");
  assert.equal(estado.jugadores[a].estante.cofres.includes(2), true, "el estante es seguro (R83)");
  assert.ok(estado.jugadores[a].estante.llaves.includes(1), "la llave sobrevive en el estante");

  /* b durmió fuera: el monstruo no pasó por su caseta. */
  assert.equal(olimpo.vista(estado, b).noche.enTuCaseta, false);
  assert.equal(estado.jugadores[b].dracmas, 3);
});

test("los dracmas robados vuelven a la mesa al amanecer (R81)", () => {
  const estado = conDia(2);
  const [a, b] = estado.orden;
  const totalAntes = estado.salas.reduce((n, s) => n + s.contenido.dracmas, 0);

  ahorrar(estado);
  const { visita } = sortearNoche({ semilla: estado.cuadro.semilla, dia: estado.dia });
  const libre = CASETAS.find((c) => !visita.includes(c.id)).id;

  esconder(estado, b, libre);
  assert.equal(estado.jugadores[a].dracmas, 3);
  esconder(estado, a, visita[0]);

  assert.equal(estado.jugadores[a].dracmas, 2, "el monstruo se lleva un dracma");
  assert.equal(estado.mesa.dracmas, 0, "al amanecer se vacía la mesa");
  const totalDespues = estado.salas.reduce((n, s) => n + s.contenido.dracmas, 0);
  assert.equal(totalDespues, totalAntes + 1, "el dracma robado vuelve a una sala");
});
