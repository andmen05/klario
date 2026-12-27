// Memoria de la clase: une los subtítulos que Meet va corrigiendo decide qué resumir y borrar, y busca en los apuntes.
const CADA_MARCA = 30_000;
const DIAS_GUARDADOS = 7;
const limpiar = (p) => p.toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "");

// Une dos lecturas del mismo bloque: Meet corrige el final y a veces recorta el inicio.
// Devuelve null si no se parecen o si unirlas borraría texto: mejor repetir que perder.
function unir(viejo, nuevo, minimo = 4) {
  const [crudasV, crudasN] = [viejo.split(" "), nuevo.split(" ")];
  const [v, n] = [crudasV.map(limpiar), crudasN.map(limpiar)];
  for (let i = 0; i <= Math.min(n.length - minimo, 30); i++) {
    let mejor = { largo: 0 };
    for (let j = 0; j <= v.length - minimo; j++) {
      let largo = 0;
      while (i + largo < n.length && j + largo < v.length && v[j + largo] === n[i + largo]) largo++;
      if (largo > mejor.largo) mejor = { j, largo };
    }
    if (mejor.largo < minimo) continue;
    const inicio = Math.max(0, mejor.j - i);
    if (v.length - inicio - n.length > 15) return null;
    return [...crudasV.slice(0, inicio), ...crudasN].join(" ");
  }
  return null;
}

// leer() recibe [{ nodo, quien, texto }] y devuelve las líneas nuevas o modificadas.
function crearRegistro() {
  let recientes = [];
  let contador = 0;
  const porNodo = new WeakMap();
  return function leer(bloques, ahora) {
    const visibles = new Set(bloques.map((b) => porNodo.get(b.nodo)));
    const cambiadas = [];
    for (const { nodo, quien, texto: crudo } of bloques) {
      const texto = crudo.replace(/\s+/g, " ").trim();
      if (!texto) continue;
      let linea = porNodo.get(nodo);
      if (linea?.quien === quien && linea.crudo === texto) continue;

      let unido = linea?.quien === quien ? unir(linea.texto, texto) ?? (linea.texto.length < 40 ? texto : null) : null;
      if (unido === null) {
        // Meet pudo mover el texto a otro nodo: se busca antes de crear una línea repetida.
        linea = recientes.findLast(
          (l) => l.quien === quien && l.crudo.split(" ").length >= 4 && texto.startsWith(l.crudo),
        );
        if (linea) unido = unir(linea.texto, texto);
        else
          linea = recientes.findLast(
            (l) => l.quien === quien && !visibles.has(l) && (unido = unir(l.texto, texto, 6)) !== null,
          );
      }
      if (!linea || unido === null) {
        linea = { id: `${ahora}-${contador++}`, quien, texto: "", marcas: [[ahora, 0]] };
        recientes = [...recientes, linea].slice(-20);
        unido = texto;
      }
      porNodo.set(nodo, linea);
      linea.crudo = texto;
      if (linea.texto === unido) continue;
      if (ahora - linea.marcas.at(-1)[0] >= CADA_MARCA) linea.marcas.push([ahora, linea.texto.length]);
      linea.marcas = linea.marcas.filter(([, posicion]) => posicion <= unido.length);
      linea.texto = unido;
      cambiadas.push(linea);
    }
    return cambiadas;
  };
}

// Parte las líneas en trozos con su hora: una sola intervención puede durar muchos minutos.
function trozosDe(lineas) {
  return [...lineas]
    .flatMap(({ quien, texto, marcas }) =>
      marcas.map(([hora, posicion], i) => ({ hora, quien, texto: texto.slice(posicion, marcas[i + 1]?.[1]).trim() })),
    )
    .filter((t) => t.texto)
    .sort((a, b) => a.hora - b.hora);
}

const hhmm = (hora) => new Date(hora).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit", hour12: false });
const escribir = (trozos) => trozos.map((t) => `[${hhmm(t.hora)}] ${t.quien}: ${t.texto}`).join("\n");

// Claves que ya cumplieron los días guardados: "linea:<clase>:<hora>-<n>", y "repaso:<clase>" si la clase no se guardó.
// Los resúmenes se conservan. La clase termina en su fecha, y cuenta desde el final de ese día.
const vencidas = (claves, ahora) =>
  claves.filter((c) => {
    const [tipo, clase, hora] = c.split(":");
    if (tipo === "linea") return ahora - parseInt(hora) > DIAS_GUARDADOS * 86_400_000;
    return tipo === "repaso" && !claves.includes(`guardada:${clase}`) && ahora - Date.parse(clase.slice(-10)) > (DIAS_GUARDADOS + 1) * 86_400_000;
  });

// Siguiente tramo por resumir, o null si aún no se completa. El margen deja que Meet termine de corregirlo.
function porResumir(trozos, hasta, cada, ahora) {
  const pendientes = trozos.filter((t) => t.hora >= hasta);
  if (!pendientes.length) return null;
  const fin = pendientes[0].hora + cada;
  return ahora < fin + CADA_MARCA ? null : { hasta: fin, trozos: pendientes.filter((t) => t.hora < fin) };
}

// Agrupa los renglones de un texto en trozos de unos 600 caracteres.
function trocear(texto) {
  const trozos = [""];
  for (const parte of texto.match(/[^\n]{1,600}(?:\s|$)|[^\n]{1,600}/g) ?? []) {
    if (trozos.at(-1).length + parte.length > 600) trozos.push("");
    trozos[trozos.length - 1] += `${parte.trim()}\n`;
  }
  return trozos.map((t) => t.trim()).filter(Boolean);
}

// Raíz aproximada para que "objetivos" encuentre "objetivo".
const raices = (texto) => new Set(texto.split(/\s+/).map(limpiar).filter((p) => p.length > 3).map((p) => p.slice(0, 6)));

// "No olviden el dibujo para el viernes" repite un pendiente si todo lo que nombra ya está en él. Con algo nuevo, se guarda aparte.
const RECORDAR = /(?<!\p{L})(?:no\s+(?:se\s+(?:les\s+)?)?olvid\p{L}+|recuerden|acuérdense)\s+(.+)/iu;
function yaPedido(texto, anterior) {
  const recordado = RECORDAR.exec(texto)?.[1];
  const nombradas = [...raices(recordado ?? "")];
  const pedidas = raices(anterior);
  return nombradas.length > 1 && nombradas.every((r) => pedidas.has(r));
}

// Elige los textos que comparten más palabras poco comunes con la consulta, en su orden original.
// shortcut: compara palabras, no significados; pasar a embeddings si no encuentra sinónimos.
function relevantes(textos, consulta, maximo) {
  const buscadas = [...raices(consulta)];
  const conjuntos = textos.map(raices);
  const peso = new Map(
    buscadas.map((r) => [r, Math.log(1 + textos.length / (1 + conjuntos.filter((c) => c.has(r)).length))]),
  );
  let usado = 0;
  return textos
    .map((texto, i) => ({ texto, i, puntos: buscadas.reduce((s, r) => s + (conjuntos[i].has(r) ? peso.get(r) : 0), 0) }))
    .filter((t) => t.puntos > 0)
    .sort((a, b) => b.puntos - a.puntos)
    .filter((t) => usado + t.texto.length <= maximo && (usado += t.texto.length))
    .sort((a, b) => a.i - b.i)
    .map((t) => t.texto);
}

if (typeof module !== "undefined") module.exports = { unir, crearRegistro, trozosDe, vencidas, porResumir, trocear, relevantes, yaPedido };
