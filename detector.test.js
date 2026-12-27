// Ejecutar: node detector.test.js
const assert = require("node:assert");
const { detectarPreguntas, crearSeguimiento, minutosDe, detectarTiempos, detectarPendientes, crearVigia, vaDirigida, esPreguntaClara, mismaPregunta, sigueLaPregunta } = require("./detector.js");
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
assert.equal(vigilar("Hola a todos.", "Tomás, Juan Pablo", 0), "");
assert.equal(vigilar("Hola a todos. A ver, tomas", "Tomás, Juan Pablo", 300), "A ver, tomas");
assert.equal(vigilar("Hola a todos. A ver, Tomás, dinos", "Tomás, Juan Pablo", 600), ""); // la misma mención
assert.equal(vigilar("A ver, Tomás, dinos. Gracias. Juan Pablo, sigue.", "Tomás, Juan Pablo", 30_000), "Juan Pablo, sigue.");
assert.equal(crearVigia()("Tomasito llegó", "Tomás", 0), "");
assert.equal(crearVigia()("Hola", " , ", 0), "");

const dirigida = (texto, nombres = "Ana") => vaDirigida(texto, textos(texto).at(-1), nombres);
for (const si of ["Ana, ¿qué es un átomo?", "Muy bien. A ver, ana. ¿Qué es un átomo?", "¿Qué es un átomo? Ana, dinos."])
  assert.equal(dirigida(si), true, si);
for (const no of ["¿Qué es un átomo?", "Gracias, Ana. Eso era todo. ¿Qué es un átomo?", "Mañana, ¿qué es lo que toca?"])
  assert.equal(dirigida(no), false, no);
assert.equal(dirigida("Ana, ¿qué es un átomo?", ""), false); // sin nombre en Ajustes

// Subtítulos reales de Meet: sin signos, con el nombre delante y dos preguntas pegadas.
const conNombre = (t) => detectarPreguntas(t, "Tomás, Rojas").map((p) => [p.texto, vaDirigida(t, p.texto, "Tomás, Rojas")]);
const tarea = "Para el viernes me entregan un dibujo del ciclo del agua con sus etapas y una explicación de media página es en parejas.";
const paraTomas = "Tomás qué pasa con el agua cuando el sol calienta";
assert.deepEqual(conNombre(`${tarea} ${paraTomas}`), [[paraTomas, true]]); // la tarea va a Pendientes
assert.deepEqual(conNombre(`${tarea} ${paraTomas} Alguien me puede decir cómo se forman las nubes?`), [
  [paraTomas, true], ["Alguien me puede decir cómo se forman las nubes?", false],
]);
assert.deepEqual(conNombre("Eso es en parejas tomas que pasa con el agua"), [["tomas que pasa con el agua", true]]);
assert.deepEqual(conNombre("Tomás Alejandro qué pasa con el agua"), [["Tomás Alejandro qué pasa con el agua", true]]);
assert.deepEqual(conNombre("Tomás Qué pasa con el agua"), [["Qué pasa con el agua", true]]);
assert.deepEqual(detectarPendientes(`${tarea} ${paraTomas}`).map((p) => p.texto), [tarea]);
assert.deepEqual(textos("Para la próxima clase investiguen el ciclo del agua."), []);
assert.deepEqual(conNombre("Tomás explícanos el ciclo del agua").length, 1);
assert.deepEqual(conNombre("¿Qué es un átomo? Tomás qué pasa con el agua"), [["¿Qué es un átomo?", false], ["Tomás qué pasa con el agua", true]]);
for (const no of ["Tomás que les vaya muy bien", "Muy bien Tomás gracias por participar", "Los tomasitos qué pasa con ellos ahora", "Listo muchachos, eso es todo por hoy no olviden el dibujo para el viernes."])
  assert.deepEqual(conNombre(no), [], no);

// Lo que la IA no puede descartar, y las muletillas que ni se le mandan.
const noche = "Alguien me puede decir porque existe el día y la noche?";
assert.deepEqual(conNombre(`Tomás cuánto se demora la tierra en darle la vuelta al Sol ${noche} ${noche}`).map(([t]) => t), ["Tomás cuánto se demora la tierra en darle la vuelta al Sol", noche, noche]);
for (const si of [noche, "¿Qué es un átomo?", "En el ciclo del agua, ¿qué pasa primero?"]) assert.equal(esPreguntaClara(si), true, si);
for (const no of ["¿La Tierra gira o no gira?", "Escriban un ejemplo por favor."]) assert.equal(esPreguntaClara(no), false, no);
for (const no of ["¿Sí me escuchan todos?", "¿Alguien tiene alguna duda?", "Hasta ahí, ¿alguna duda muchachos?", "¿Se entiende más o todavía no?", "¿Se ve la pantalla?", "¿Cómo van con eso?"])
  assert.deepEqual(textos(no), [], no);
assert.equal(textos("¿Se ve afectada la Tierra por el Sol?").length, 1);

const estaciones = "Alguien me puede decir porque hay estaciones del año?";
for (const si of ["Alguien me puede decir porque hay estaciones en el año?", "Alguien me puede decir por que hay estaciones del año".replace("por que", "porque"), "Alguien me puede decir porque hay estacione del año?"])
  assert.equal(mismaPregunta(estaciones, si), true, si);
for (const [a, b] of [["¿Qué es el sol?", "¿Qué es el mar?"], ["¿Cuál es el planeta más grande?", "¿Cuál es el planeta más pequeño?"], ["¿Cuánto pesa la Luna?", "¿Cuánto pesa la Tierra?"], ["¿Quién fue primero?", "¿Quién no fue primero?"]])
  assert.equal(mismaPregunta(a, b), false, b);
assert.equal(sigueLaPregunta("Tomás qué pasa con el agua", "Tomás qué pasa con el agua cuando el sol calienta"), true);
assert.equal(sigueLaPregunta("Tomás qué pasa con el agua", "Tomás qué pasa con la Luna"), false);
console.log("ok");
