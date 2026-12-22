// La IA escribe primero lo que se dice en voz alta y, tras esta marca, la explicación.
const MARCA = "[entender]";

// Sirve también a mitad de la respuesta: no deja ver una marca que aún está llegando.
function partir(texto) {
  let [decir, ...resto] = texto.split(/\[entender\]:?/i);
  const corte = decir.lastIndexOf("[");
  if (corte >= 0 && MARCA.startsWith(decir.slice(corte).toLowerCase())) decir = decir.slice(0, corte);
  return { decir: decir.trim(), entender: resto.join(" ").trim() };
}

// La clase como nota de Obsidian y como texto suelto, con el nombre de archivo que le toca.
function armarNota({ clase, materia, texto }) {
  const [codigo, fecha] = [clase.slice(0, -11), clase.slice(-10)];
  const proyecto = materia || "Clase";
  const cuerpo = `# ${proyecto}, clase del ${fecha}\n\n${texto}\n\nSala de Meet: ${codigo}\n`;
  return {
    archivo: `${fecha} - ${proyecto.replace(/[\\/:*?"<>|#^[\]]/g, " ").replace(/\s+/g, " ").trim() || "Clase"} - Resumen de clase`,
    nota: `---\ntipo: recurso\nproyecto: ${JSON.stringify(proyecto)}\nfecha: ${fecha}\ntags: [clase]\n---\n\n${cuerpo}`,
    texto: cuerpo,
  };
}

// Lee el formato que pide QUIZ en panel.js. Se descarta la pregunta que llegue sin una única correcta o sin dos incorrectas.
function leerQuiz(texto) {
  return texto
    .split(/^\s*P:/m)
    .slice(1)
    .map((bloque) => {
      const [pregunta, ...lineas] = bloque.split("\n").map((l) => l.trim());
      const con = (inicio) => lineas.filter((l) => l.startsWith(inicio)).map((l) => l.slice(inicio.length).trim()).filter(Boolean);
      return { pregunta: pregunta.trim(), correctas: con("+"), incorrectas: con("-"), porque: con("E:").join(" ") };
    })
    .filter((q) => q.pregunta && q.correctas.length === 1 && q.incorrectas.length >= 2)
    .map(({ correctas, ...q }) => ({ ...q, correcta: correctas[0] }));
}

if (typeof module !== "undefined") module.exports = { partir, armarNota, leerQuiz };
