// Ejecutar: node detector.test.js
const assert = require("node:assert");
const { detectarPreguntas, crearSeguimiento, minutosDe, detectarTiempos, detectarPendientes, crearVigia } = require("./detector.js");
const textos = (t) => detectarPreguntas(t).map((p) => p.texto);

assert.deepEqual(textos("Hoy vemos Roma. ¿Quién fue Julio César? Bien."), ["¿Quién fue Julio César?"]);
assert.deepEqual(textos("Entonces, ¿cuánto es 3.5 por 2?"), ["Entonces, ¿cuánto es 3.5 por 2?"]);
assert.equal(textos("qué es la fotosíntesis").length, 1);
assert.equal(textos("Alguien sabe cuál es la capital de Perú").length, 1);
assert.equal(textos("por qué cae la manzana").length, 1);
assert.equal(textos("Entonces háganle tienen 10 minutos para eso.").length, 1);
assert.equal(textos("Quiero que planteen un objetivo SMART.").length, 1);
assert.equal(textos("Escríbanlo por el chat, por favor.").length, 1);
for (const no of ["Las empresas tienen muchos objetivos.", "", "¿Sí?", "Como vimos ayer en la clase.", "Cuando llegamos a Roma todo cambió.", "¡Qué buena respuesta la tuya!"])
  assert.deepEqual(textos(no), [], no);
// Tal como lo escribe Meet: sin "¿?", sin tilde y hablándole a uno solo.
for (const si of ["Que es una base de datos relacional.", "Joven, que es una base de datos", "Bien muchachos qué es una base de datos relacional", "Cual es la capital de Perú", "Como se llama ese proceso", "Por que cae la manzana", "Joven tiene 10 minutos para escribir un ejemplo.", "Te doy 5 minutos para eso.", "10 minutos para resumir un ejemplo, por favor"])
  assert.equal(textos(si).length, 1, si);
for (const no of ["Que les vaya bien a todos.", "Como les dije la clase pasada.", "Como se ve en la gráfica.", "Cuando terminen me avisan todos.", "El video tiene 10 minutos.", "10 minutos para que termine la clase.", "10 minutos dura el video.", "10 minutos para terminar la clase.", "Tenemos 10 minutos para acabar la sesión.", "Media hora para terminar la clase.", "Tres minutos dura el video.", "Hace 10 minutos para acá llovía.", "Muchachos, que les vaya bien."])
  assert.deepEqual([...textos(no), ...detectarTiempos(no)], [], no);
for (const si of ["Joven tiene 10 minutos para escribir un ejemplo.", "Le doy diez minutos.", "Te quedan 10 minutos.", "10 minutos para terminar el taller.", "Tienen 10 minutos para terminar la clasificación.", "10 minutos para resumir un ejemplo, por favor"])
  assert.deepEqual(detectarTiempos(si).map((t) => minutosDe(t.texto)), [10], si);

const seguir = crearSeguimiento();
const p = detectarPreguntas("¿Qué es un átomo?");
assert.deepEqual(seguir(p, 0), []);
assert.deepEqual(seguir(p, 800), ["¿Qué es un átomo?"]);
assert.deepEqual(seguir(p, 1200), []); // no se repite
assert.deepEqual(seguir([], 70_000), []);
seguir(p, 71_000);
assert.equal(seguir(p, 72_000).length, 1); // repetida mucho después

for (const [texto, minutos] of [
  ["Listo, tienen 10 minutos para eso.", 10], ["les doy cinco minuticos", 5], ["Tienen más o menos 10 o 15 minutos", 10],
  ["Les voy a dar media hora.", 30], ["Les quedan dos minutos", 2],
  ["Hace 10 minutos empezamos.", 0], ["En 5 minutos terminamos.", 0], ["Tienen que leer 10 páginas.", 0],
])
  assert.equal(minutosDe(texto), minutos, texto);
// La clave no cambia aunque la frase siga creciendo.
assert.equal(detectarTiempos("Bueno, tienen 10 minutos para")[0].texto, detectarTiempos("Bueno, tienen 10 minutos para hacer el taller.")[0].texto);

for (const si of ["Para la próxima clase traigan el libro.", "Esto es para el lunes, por favor.", "La tarea es leer el capítulo dos.", "El parcial será el 15 de marzo.", "Lo entregan antes del viernes sin falta."])
  assert.equal(detectarPendientes(si).length, 1, si);
for (const no of ["El lunes vimos las células.", "¿Lo quieren para el lunes?", "La próxima clase es virtual.", "Sirve para la vida."])
  assert.deepEqual(detectarPendientes(no), [], no);
const largo = detectarPendientes(`${"bla ".repeat(200)}para mañana lean ${"bla ".repeat(200)}`)[0].texto;
assert.ok(largo.includes("para mañana lean") && largo.length < 300);

const vigilar = crearVigia();
assert.equal(vigilar("Hola a todos.", "Andrés, Juan Pablo", 0), "");
assert.equal(vigilar("Hola a todos. A ver, andres", "Andrés, Juan Pablo", 300), "A ver, andres");
assert.equal(vigilar("Hola a todos. A ver, Andrés, dinos", "Andrés, Juan Pablo", 600), ""); // la misma mención
assert.equal(vigilar("A ver, Andrés, dinos. Gracias. Juan Pablo, sigue.", "Andrés, Juan Pablo", 30_000), "Juan Pablo, sigue.");
assert.equal(crearVigia()("Andresito llegó", "Andrés", 0), "");
assert.equal(crearVigia()("Hola", " , ", 0), "");
console.log("ok");
