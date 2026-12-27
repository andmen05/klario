// Ejecutar: node memoria.test.js
const assert = require("node:assert");
const { unir, crearRegistro, trozosDe, vencidas, porResumir, trocear, relevantes, yaPedido } = require("./memoria.js");

assert.equal(unir("hoy vamos a ver los", "Hoy vamos a ver los objetivos."), "Hoy vamos a ver los objetivos.");
assert.equal(unir("hoy vamos a ver los objetivo es", "hoy vamos a ver los objetivos"), "hoy vamos a ver los objetivos");
assert.equal(unir("uno dos tres cuatro cinco seis siete", "cuatro cinco seis siete ocho"), "uno dos tres cuatro cinco seis siete ocho");
assert.equal(unir("la clase de hoy trata de Roma", "mañana tienen que entregar el taller"), null);
const largo = Array.from({ length: 40 }, (_, i) => `p${i}`).join(" ");
assert.equal(unir(largo, "p0 p1 p2 p3 p4"), null); // nunca borra mucho texto

const M = 60_000;
const leer = crearRegistro();
const [a, b, c] = [{}, {}, {}];
const guardadas = new Map();
const paso = (bloques, t) => leer(bloques, t).forEach((l) => guardadas.set(l.id, l));
const texto = () => trozosDe(guardadas.values()).map((x) => x.texto).join(" | ");
paso([{ nodo: a, quien: "Profe", texto: "Hola" }], 0);
paso([{ nodo: a, quien: "Profe", texto: "Hola a todos, bienvenidos a clase." }], 1000);
assert.deepEqual(leer([{ nodo: a, quien: "Profe", texto: "Hola a todos, bienvenidos a clase." }], 1300), []);
paso([{ nodo: a, quien: "Profe", texto: "Hola a todos, bienvenidos a clase. Hoy vemos objetivos SMART." }], 2 * M);
assert.equal(texto(), "Hola a todos, bienvenidos a clase. | Hoy vemos objetivos SMART.");
assert.deepEqual(trozosDe(guardadas.values()).map((x) => x.hora), [0, 2 * M]);
// Meet recorta el inicio
paso([{ nodo: a, quien: "Profe", texto: "a clase. Hoy vemos objetivos SMART. Tomen nota." }], 2 * M + 1000);
assert.equal(texto(), "Hola a todos, bienvenidos a clase. | Hoy vemos objetivos SMART. Tomen nota.");
// los nodos se reutilizan: el texto de b pasa a a
paso([{ nodo: b, quien: "Ana", texto: "Profe, tengo una duda con eso" }], 3 * M);
paso([{ nodo: a, quien: "Ana", texto: "Profe, tengo una duda con eso" }, { nodo: b, quien: "Profe", texto: "Claro, dime qué duda tienes" }], 3 * M + 500);
// el bloque reaparece en un nodo nuevo
paso([{ nodo: c, quien: "Profe", texto: "Claro, dime qué duda tienes tú" }], 3 * M + 900);
assert.equal(guardadas.size, 3);
// una frase repetida en otro bloque visible no pisa la anterior
const antes = guardadas.size;
paso([{ nodo: c, quien: "Profe", texto: "Claro, dime qué duda tienes tú" }, { nodo: {}, quien: "Profe", texto: "Otra vez, dime qué duda tienes tú con esto" }], 4 * M);
assert.equal(guardadas.size, antes + 1);

const notas = trocear(`${"La célula es la unidad de la vida. ".repeat(30)}\n\nObjetivo SMART: específico y medible.`);
assert.ok(notas.length > 1 && notas.every((t) => t.length <= 1200));
assert.deepEqual(relevantes(["Roma cayó en 476.", "Los objetivos deben ser medibles."], "¿qué es un objetivo medible?", 500), ["Los objetivos deben ser medibles."]);
assert.deepEqual(relevantes(["Roma cayó en 476."], "fotosíntesis", 500), []);

const DIA = 86_400_000;
assert.deepEqual(vencidas(["linea:abc:1000-0", `linea:abc:${2 * DIA}-1`, "resumen:abc", "clave"], 8 * DIA), ["linea:abc:1000-0"]);
const repasos = ["repaso:a-2026-01-01", "repaso:b-2026-01-01", "guardada:b-2026-01-01", "repaso:a-2026-01-09"];
assert.deepEqual(vencidas(repasos, Date.parse("2026-01-10")), ["repaso:a-2026-01-01"]); // la clase guardada conserva su repaso

const dichos = [0, 4, 9, 12, 30].map((m) => ({ hora: m * M }));
assert.equal(porResumir(dichos, 0, 10 * M, 10 * M), null); // aún puede cambiar
assert.deepEqual(porResumir(dichos, 0, 10 * M, 11 * M), { hasta: 10 * M, trozos: dichos.slice(0, 3) });
assert.deepEqual(porResumir(dichos, 10 * M, 10 * M, 60 * M), { hasta: 22 * M, trozos: [dichos[3]] });
assert.equal(porResumir(dichos, 40 * M, 10 * M, 60 * M), null);

const dibujo = "Para el viernes me entregan un dibujo del ciclo del agua con sus etapas.";
assert.equal(yaPedido("Listo muchachos, eso es todo por hoy no olviden el dibujo para el viernes.", dibujo), true);
for (const no of ["No olviden el dibujo para el lunes.", "No olviden el dibujo y el libro para el viernes.", "Para el viernes traigan el dibujo.", "No olviden eso."])
  assert.equal(yaPedido(no, dibujo), false, no);
console.log("ok");
