// Ejecutar: node redaccion.test.js
const assert = require("node:assert");
const { partir, armarNota, leerQuiz } = require("./redaccion.js");

assert.deepEqual(partir("Es una meta clara.\n[entender]\nSe puede medir."), { decir: "Es una meta clara.", entender: "Se puede medir." });
assert.deepEqual(partir("Es una meta.\n[Entender]: Porque sí."), { decir: "Es una meta.", entender: "Porque sí." });
assert.deepEqual(partir("[entender]\nHablan de metas."), { decir: "", entender: "Hablan de metas." });
assert.deepEqual(partir("Es una meta.\n[ente"), { decir: "Es una meta.", entender: "" }); // marca a medio llegar
assert.deepEqual(partir("Usa a[0] siempre."), { decir: "Usa a[0] siempre.", entender: "" });

const { archivo, nota, texto } = armarNota({ clase: "abc-defg-hij-2026-12-21", materia: 'Física: "ondas" / II', texto: "## Resumen\nOndas." });
assert.equal(archivo, "2026-12-21 - Física ondas II - Resumen de clase"); // sin caracteres que Windows u Obsidian rechazan
assert.ok(nota.startsWith('---\ntipo: recurso\nproyecto: "Física: \\"ondas\\" / II"\nfecha: 2026-12-21\n'));
assert.ok(nota.includes("## Resumen\nOndas.") && nota.includes("abc-defg-hij\n"));
assert.ok(texto.startsWith("# Física") && nota.endsWith(texto)); // el mismo texto, sin las propiedades de Obsidian
assert.ok(armarNota({ clase: "abc-defg-hij-2026-12-21", materia: "", texto: "x" }).archivo.includes(" - Clase - "));

const buena = { pregunta: "¿Qué es una onda?", correcta: "Energía que viaja", incorrectas: ["Un sólido", "Un color"], porque: "Lleva energía." };
assert.deepEqual(leerQuiz("Aquí va:\nP: ¿Qué es una onda?\n+ Energía que viaja\n- Un sólido\n- Un color\nE: Lleva energía.\n"), [buena]);
assert.deepEqual(leerQuiz("P: Dos correctas\n+ a\n+ b\n- c\n- d\n\nP: Sin opciones\nE: nada"), []);
assert.deepEqual(leerQuiz("No se habló de ningún tema."), []);
console.log("ok");
