// Ejecutar: node clases.test.js
const assert = require("node:assert");
Object.assign(globalThis, require("./redaccion.js")); // en el panel, partir() es global
const { textoDeClase, porMateria, hacerCopia, leerCopia, enlaceObsidian } = require("./clases.js");

const quiz = [{ pregunta: "¿Qué es?", correcta: "Una onda", incorrectas: ["Un gas", "Un color"], porque: "Viaja." }];
assert.equal(textoDeClase({ texto: "## Resumen\nOndas.\n" }), "## Resumen\nOndas.");
assert.equal(
  textoDeClase({ texto: "R", preguntas: [{ pregunta: "¿Qué\nes?", respuesta: "Una onda.\n[entender]\nLleva energía." }], quiz }),
  "R\n\n## Preguntas y respuestas\n\n### ¿Qué es?\n\nUna onda.\n\nLleva energía.\n\n## Quiz de repaso\n\n### ¿Qué es?\n\n- Un color\n- Un gas\n- Una onda\n\nRespuesta: Una onda\n\nViaja.",
);

const [vieja, nueva, suelta] = ["abc-defg-hij-2026-12-01", "abc-defg-hij-2026-12-20", "xyz-defg-hij-2026-12-10"];
const guardado = {
  clave: "sk-secreta",
  nombre: "Ana",
  cada: 10,
  materias: { Física: "apuntes" },
  temporizador: { hasta: 1 },
  [`linea:${nueva}:1`]: { texto: "lo que se dijo" },
  [`guardada:${vieja}`]: { materia: "Física", texto: "a" },
  [`guardada:${suelta}`]: { materia: "", texto: "b" },
  [`guardada:${nueva}`]: { materia: "Física", texto: "c" },
  [`repaso:${nueva}`]: { preguntas: [{ pregunta: "p", respuesta: "r" }], quiz },
  [`resumen:${nueva}`]: { hasta: 5, partes: [{ hora: 1, texto: "x" }] },
  "pendiente:1": { hora: 1, texto: "taller" },
};
assert.deepEqual(porMateria(guardado), [
  { materia: "Física", clases: [{ clase: nueva, fecha: "2026-12-20" }, { clase: vieja, fecha: "2026-12-01" }] },
  { materia: "Sin materia", clases: [{ clase: suelta, fecha: "2026-12-10" }] },
]);
assert.deepEqual(porMateria({}), []);

const copia = hacerCopia(guardado);
assert.ok(!copia.includes("sk-secreta") && !copia.includes("lo que se dijo") && !copia.includes("temporizador"));
const { clave, temporizador, [`linea:${nueva}:1`]: linea, ...esperado } = guardado;
assert.deepEqual(leerCopia(copia), esperado); // lo que sale vuelve igual

const con = (datos) => JSON.stringify({ klario: 1, datos });
assert.deepEqual(leerCopia(con({ nombre: "Ana", clave: "sk-ajena", otra: 1, toString: 1 })), { nombre: "Ana" }); // ni claves ni llaves desconocidas
for (const mala of [
  "no es json",
  "null",
  "[]",
  "{}",
  '{"klario":2,"datos":{}}',
  '{"klario":1}',
  con({}),
  con({ cada: 7 }),
  con({ nombre: 3 }),
  con({ materias: { Física: 1 } }),
  con({ "guardada:sin-fecha": { materia: "", texto: "" } }),
  con({ [`guardada:${nueva}`]: null }),
  con({ [`repaso:${nueva}`]: { preguntas: [null], quiz: [] } }),
  con({ [`resumen:${nueva}`]: { hasta: "5", partes: [] } }),
  con({ nombre: "Ana", "pendiente:1": { texto: "sin hora" } }),
])
  assert.throws(() => leerCopia(mala), (e) => e.constructor === Error, mala); // un TypeError saldría como fallo de conexión

assert.equal(enlaceObsidian("2026-12-20 - Física & más"), "obsidian://new?name=2026-12-20%20-%20F%C3%ADsica%20%26%20m%C3%A1s&clipboard");
console.log("ok");
