/* Cofres y llaves de Olimpo: la cadena pista → cofre → llave.

   Cada pista vive en un cofre, y cada cofre tiene su llave. Aquí se comprueba
   que son entidades separadas pero emparejadas por número, que cada cofre se
   distingue de los demás (color + sello) y que la mesa no enseña lo que hay
   dentro. */

import test from "node:test";
import assert from "node:assert/strict";

import olimpo from "../juego/olimpo.js";

/* Estas pruebas corren con las reglas de verdad: turnos y noche. */
olimpo.taller(false);

const jugadores = [
  { id: "a", nombre: "Ana" },
  { id: "b", nombre: "Bruno" },
  { id: "c", nombre: "Carla" },
];

test("cada pista tiene su cofre y su llave, con el mismo número", () => {
  const estado = olimpo.crear({ jugadores });
  const { pistas, cofres, llaves } = estado.cuadro;

  assert.equal(cofres.length, pistas.length);
  assert.equal(llaves.length, pistas.length);

  for (let i = 0; i < pistas.length; i++) {
    assert.equal(cofres[i].numero, i + 1);
    assert.equal(llaves[i].numero, i + 1);
    /* La llave hereda el color del cofre: al verla suelta se sabe qué abre. */
    assert.equal(llaves[i].color, cofres[i].color);
    assert.equal(llaves[i].hex, cofres[i].hex);
  }
});

test("no hay dos cofres iguales: color y sello identifican", () => {
  const { cofres } = olimpo.crear({ jugadores }).cuadro;
  const claves = cofres.map((c) => `${c.color}|${c.sello}`);
  assert.equal(new Set(claves).size, claves.length, "dos cofres con el mismo color y sello");
  /* La paleta tiene 18 tonos y una mesa no pasa de 17 pistas: ni el color se
     repite, así que el cofre se nombra solo por su color. */
  const colores = cofres.map((c) => c.color);
  assert.equal(new Set(colores).size, colores.length, "dos cofres del mismo color");
  for (const c of cofres) {
    assert.ok(c.color && c.hex && c.sello, `cofre sin identidad: ${JSON.stringify(c)}`);
  }
});

test("la mesa publica los cofres, pero no lo que hay dentro", () => {
  const estado = olimpo.crear({ jugadores });
  const publico = JSON.stringify(olimpo.publica(estado));

  assert.equal(olimpo.publica(estado).cofres.length, estado.cuadro.cofres.length);
  for (const pista of estado.cuadro.pistas) {
    assert.ok(!publico.includes(pista.texto), `se ha filtrado una pista: ${pista.texto}`);
  }
  assert.ok(!publico.includes("solucion"));
});
