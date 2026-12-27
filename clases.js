// Clases guardadas y copia de seguridad. Usa partir() de redaccion.js, que se carga antes.

const CLASE = /^.+-\d{4}-\d{2}-\d{2}$/;
const DESTINOS = ["copiar", "descargar", "obsidian"];

const enLinea = (texto) => texto.replace(/\s+/g, " ").trim();

// Texto único del que salen la vista, la copia, la descarga y la nota de Obsidian.
function textoDeClase({ texto, preguntas = [], quiz = [] }) {
  const partes = [texto.trim()];
  if (preguntas.length) {
    const respuestas = preguntas.map(({ pregunta, respuesta }) => {
      const { decir, entender } = partir(respuesta);
      return [`### ${enLinea(pregunta)}`, decir, entender].filter(Boolean).join("\n\n");
    });
    partes.push(`## Preguntas y respuestas\n\n${respuestas.join("\n\n")}`);
  }
  if (quiz.length) {
    const items = quiz.map(({ pregunta, correcta, incorrectas, porque }) => {
      const opciones = [correcta, ...incorrectas].sort((a, b) => a.localeCompare(b, "es")).map((o) => `- ${o}`);
      return `### ${pregunta}\n\n${opciones.join("\n")}\n\nRespuesta: ${correcta}${porque ? `\n\n${porque}` : ""}`;
    });
    partes.push(`## Quiz de repaso\n\n${items.join("\n\n")}`);
  }
  return partes.join("\n\n");
}

// [{ materia, clases: [{ clase, fecha }] }], con lo más reciente primero.
function porMateria(guardado) {
  const grupos = new Map();
  Object.keys(guardado)
    .filter((k) => k.startsWith("guardada:"))
    .map((k) => ({ clase: k.slice(9), fecha: k.slice(-10), materia: guardado[k].materia || "Sin materia" }))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || a.clase.localeCompare(b.clase))
    .forEach(({ materia, ...c }) => grupos.set(materia, [...(grupos.get(materia) ?? []), c]));
  return [...grupos].map(([materia, clases]) => ({ materia, clases }));
}

const esTexto = (v) => typeof v === "string";
const esObjeto = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const sonTextos = (v) => esObjeto(v) && Object.values(v).every(esTexto);
const esLista = (v, valida) => Array.isArray(v) && v.every((x) => esObjeto(x) && valida(x));
const esPregunta = (p) => esTexto(p.pregunta) && esTexto(p.respuesta);
const esQuiz = (q) => esTexto(q.pregunta) && esTexto(q.correcta) && esTexto(q.porque) && Array.isArray(q.incorrectas) && q.incorrectas.every(esTexto);

// Lo que entra en la copia. La clave de API no está, así que ni se guarda ni se restaura.
const AJUSTES = {
  nombre: esTexto,
  apuntes: esTexto,
  tono: esTexto,
  sonido: (v) => typeof v === "boolean",
  cada: (v) => [0, 5, 10, 20].includes(v),
  modo: (v) => ["todo", "actividades", "yo"].includes(v),
  destino: (v) => DESTINOS.includes(v),
  materias: sonTextos,
  salas: sonTextos,
};
const REGISTROS = {
  "guardada:": (v) => esObjeto(v) && esTexto(v.materia) && esTexto(v.texto),
  "repaso:": (v) => esObjeto(v) && esLista(v.preguntas, esPregunta) && esLista(v.quiz, esQuiz),
  "resumen:": (v) => esObjeto(v) && Number.isFinite(v.hasta) && esLista(v.partes, (p) => Number.isFinite(p.hora) && esTexto(p.texto)),
  "pendiente:": (v) => esObjeto(v) && Number.isFinite(v.hora) && esTexto(v.texto),
};
const prefijoDe = (llave) => Object.keys(REGISTROS).find((p) => llave.startsWith(p));

// Van solo las llaves conocidas: ni la clave, ni las transcripciones, que se borran a los 7 días.
function hacerCopia(guardado) {
  const datos = Object.fromEntries(Object.entries(guardado).filter(([k]) => Object.hasOwn(AJUSTES, k) || prefijoDe(k)));
  return JSON.stringify({ klario: 1, datos }, null, 2);
}

// Devuelve lo que se puede guardar, o lanza un Error que se puede mostrar. Con un solo dato dañado no se restaura nada.
function leerCopia(json) {
  let copia;
  try {
    copia = JSON.parse(json);
  } catch {
    throw new Error("El archivo no es una copia de Klario o está incompleto.");
  }
  if (!esObjeto(copia) || !("klario" in copia)) throw new Error("El archivo no es una copia de Klario.");
  if (copia.klario !== 1) throw new Error("La copia es de otra versión de Klario. Actualiza la extensión y vuelve a intentarlo.");
  if (!esObjeto(copia.datos)) throw new Error("La copia está dañada.");
  const datos = {};
  for (const [k, v] of Object.entries(copia.datos)) {
    const prefijo = prefijoDe(k);
    const valida = prefijo ? REGISTROS[prefijo] : Object.hasOwn(AJUSTES, k) && AJUSTES[k];
    if (!valida) continue;
    const llaveBien = !prefijo || prefijo === "pendiente:" || CLASE.test(k.slice(prefijo.length));
    if (!llaveBien || !valida(v)) throw new Error(`La copia está dañada en «${k}».`);
    datos[k] = v;
  }
  if (!Object.keys(datos).length) throw new Error("La copia está vacía.");
  return datos;
}

// El texto va por el portapapeles: Windows corta los enlaces largos.
const enlaceObsidian = (archivo) => `obsidian://new?name=${encodeURIComponent(archivo)}&clipboard`;

if (typeof module !== "undefined") module.exports = { textoDeClase, porMateria, hacerCopia, leerCopia, enlaceObsidian };
