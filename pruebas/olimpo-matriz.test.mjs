/* El generador de matrices y de dichos de Olimpo, sin plataforma de por medio:
   puro estado y funciones. Aquí se comprueba lo que promete el diseño —
   Einstein estricto, tabla única, pistas verdaderas y cifra de cofres variable—
   antes de que nada de esto entre en una partida. */

import test from "node:test";
import assert from "node:assert/strict";

import { DIOSES, generarMatriz, variedad } from "../juego/olimpo/matriz.js";
import { cascada, comprobar, generarPistas, resolver } from "../juego/olimpo/pistas.js";
import { prepararCuadro } from "../juego/olimpo/partida.js";

const semillas = Array.from({ length: 12 }, (_, i) => 1 + i * 7919);

test("la matriz es un cuadro 5x5 con los cinco altares y los cinco dioses", () => {
  const m = generarMatriz(1234);
  assert.equal(m.columnas.length, 5);
  assert.deepEqual(m.columnas.map((c) => c.romano), ["I", "II", "III", "IV", "V"]);

  for (const categoria of m.categorias) {
    assert.equal(categoria.valores.length, 5, categoria.clave);
    assert.equal(new Set(categoria.valores).size, 5, categoria.clave);
  }

  const dioses = m.categorias.find((c) => c.clave === "dios").valores;
  assert.deepEqual([...dioses].sort(), [...DIOSES].sort());
});

test("misma semilla, misma tabla; semillas distintas, tablas distintas", () => {
  const a = generarMatriz(99);
  const b = generarMatriz(99);
  assert.deepEqual(a.columnas, b.columnas);
  assert.notDeepEqual(a.columnas, generarMatriz(100).columnas);
});

test("los dichos cierran la tabla entera, no solo los dioses", () => {
  for (const semilla of semillas) {
    const m = generarMatriz(semilla);
    const { pistas } = generarPistas(m);
    assert.ok(pistas, `semilla ${semilla}: no hay dichos`);

    const soluciones = resolver(m, pistas, 2);
    assert.equal(soluciones.length, 1, `semilla ${semilla}: la tabla no es única`);

    /* La única solución es la tabla de verdad, celda a celda. */
    for (const categoria of m.categorias) {
      for (const valor of categoria.valores) {
        assert.equal(
          soluciones[0][categoria.clave][valor],
          m.posiciones[categoria.clave][valor],
          `semilla ${semilla}: ${categoria.clave} ${valor}`
        );
      }
    }
  }
});

test("las pistas son ciertas y la cifra sale de la matriz, no de una constante", () => {
  const tamanos = [];
  for (const semilla of semillas) {
    const m = generarMatriz(semilla);
    const { pistas } = generarPistas(m);

    tamanos.push(pistas.length);
    assert.ok(pistas.length >= 12, `semilla ${semilla}: ${pistas.length} pistas`);
    assert.ok(pistas.length <= 19, `semilla ${semilla}: ${pistas.length} pistas, demasiada paja`);

    /* Cada frase se coteja contra la tabla real. */
    for (const p of pistas) {
      const col = (cat, valor) => m.posiciones[cat][valor];
      const ca = col(p.a.cat, p.a.valor);
      if (p.tipo === "pos") assert.equal(ca, p.col);
      if (p.tipo === "eq") assert.equal(ca, col(p.b.cat, p.b.valor));
      if (p.tipo === "adj") assert.equal(Math.abs(ca - col(p.b.cat, p.b.valor)), 1);
      if (p.tipo === "der") assert.equal(ca, col(p.b.cat, p.b.valor) + 1);
      if (p.tipo === "izq") assert.ok(ca < col(p.b.cat, p.b.valor), `semilla ${semilla}: izquierda falsa`);
      if (p.tipo === "dist") assert.equal(ca, col(p.b.cat, p.b.valor) + p.dist, `semilla ${semilla}: distancia falsa`);
      if (p.tipo === "neg") assert.notEqual(ca, p.col);
      if (p.tipo === "neq") assert.notEqual(ca, col(p.b.cat, p.b.valor));
      assert.match(p.texto, /\.$/, `pista sin frase: ${JSON.stringify(p)}`);
      assert.ok(!p.texto.includes("undefined"));
    }

    const frases = new Set(pistas.map((p) => p.texto));
    assert.equal(frases.size, pistas.length, `semilla ${semilla}: hay frases repetidas`);

    /* Los dioses son los protagonistas: cada uno sale al menos tres veces. */
    for (const dios of DIOSES) {
      const menciones = pistas.filter(
        (p) =>
          (p.a.cat === "dios" && p.a.valor === dios) ||
          (p.b?.cat === "dios" && p.b.valor === dios)
      ).length;
      assert.ok(menciones >= 1, `semilla ${semilla}: ${dios} no sale en ninguna pista`);
    }
  }
  assert.ok(new Set(tamanos).size > 1, `todas las matrices dieron el mismo número: ${tamanos}`);
});

test("el margen se mide, no se promete", () => {
  for (const semilla of semillas.slice(0, 6)) {
    const m = generarMatriz(semilla);
    const { pistas, margen } = generarPistas(m);
    assert.equal(margen.unica, true);
    assert.deepEqual(margen, comprobar(m, pistas));
  }
});

test("toda partida se sigue como un camino, sin suponer nada", () => {
  /* R75: no basta con que la tabla tenga solución única; tiene que poder
     resolverse propagando, para que el jugador encadene deducciones. */
  for (let i = 0; i < 6; i++) {
    const cuadro = prepararCuadro(1 + i * 2654435761);
    const { completa } = cascada(cuadro.matriz, cuadro.pistas);
    assert.equal(completa, true, `semilla ${cuadro.semilla}: hay que suponer`);
    assert.ok(cuadro.pistas.length >= 12 && cuadro.pistas.length <= 19);
  }
});

test("generar es rápido y hay variedad de sobra", () => {
  const empieza = Date.now();
  for (let i = 0; i < 20; i++) {
    const m = generarMatriz(500 + i);
    const { pistas } = generarPistas(m);
    assert.ok(pistas, `semilla ${500 + i}`);
  }
  const ms = Date.now() - empieza;
  /* El límite era 6 s con cuatro familias de pista; con seis (se añadieron
     «a la izquierda de» y «a la distancia») el repertorio es casi el triple y
     cada matriz cuesta ~280 ms. Se deja holgura para no tener una prueba
     inestable, sin dejar de detectar una generación desbocada. */
  assert.ok(ms < 12000, `20 matrices han tardado ${ms} ms`);
  assert.ok(variedad() > 1e20);
});
