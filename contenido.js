const seguir = crearSeguimiento();
const seguirTiempos = crearSeguimiento();
const seguirPendientes = crearSeguimiento();
const seguirNombrados = crearSeguimiento();
const vigilar = crearVigia();
let nombre = ""; // lo entrega fondo.js, igual que `sonido`: este script no puede leer los ajustes
let sonido = false;
let sonada = { texto: "", hora: 0 }; // la última pregunta que sonó
let leer = crearRegistro();

// Se busca por etiqueta accesible: las clases CSS de Meet cambian con cada versión.
function buscarSubtitulos() {
  return [...document.querySelectorAll('[role="region"][aria-label]')].find((r) =>
    /^(subt[ií]tulos|captions)/i.test(r.getAttribute("aria-label").trim()),
  );
}

function textosDe(nodo) {
  const recorrido = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT);
  const textos = [];
  while (recorrido.nextNode()) {
    const t = recorrido.currentNode;
    if (t.data.trim() && !t.parentElement.closest("button, i, style, script")) textos.push(t.data.trim());
  }
  return textos;
}

// Cada intervención trae un avatar: su bloque es el mayor ancestro con una sola imagen.
function leerBloques(region) {
  const imagenes = [...region.querySelectorAll("img")];
  if (!imagenes.length) return [{ nodo: region, quien: "", texto: textosDe(region).join(" ") }];
  return imagenes.map((img) => {
    let bloque = img;
    while (bloque.parentElement !== region && bloque.parentElement.querySelectorAll("img").length === 1)
      bloque = bloque.parentElement;
    const [quien = "", ...resto] = textosDe(bloque);
    return { nodo: bloque, quien, texto: resto.join(" ") };
  });
}

// shortcut: se toma el video más grande; si nadie presenta puede ser una cámara. Distinguirlos si Meet da una señal estable.
function buscarPresentacion() {
  const area = (v) => v.clientWidth * v.clientHeight;
  return [...document.querySelectorAll("video")]
    .filter((v) => v.videoWidth && v.readyState >= 2 && area(v) && v.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
    .sort((a, b) => area(b) - area(a))[0];
}

function fotografiar(video) {
  if (!video) return "";
  const escala = Math.min(1, 1568 / Math.max(video.videoWidth, video.videoHeight));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(video.videoWidth * escala);
  lienzo.height = Math.round(video.videoHeight * escala);
  lienzo.getContext("2d").drawImage(video, 0, 0, lienzo.width, lienzo.height);
  return lienzo.toDataURL("image/jpeg", 0.85);
}

chrome.runtime.onMessage.addListener((m, _origen, contestar) => {
  if (m.tipo === "diapositiva") contestar(fotografiar(buscarPresentacion()));
});

// Suena una vez por pregunta, aunque Meet la corrija o el profe la complete.
function avisarConSonido(pregunta, ahora) {
  const repetida = ahora - sonada.hora < 60_000 && sigueLaPregunta(sonada.texto, pregunta);
  sonada = { texto: pregunta, hora: ahora };
  if (sonido && !repetida) sonar();
}

const enviar = (mensaje) => chrome.runtime.sendMessage(mensaje).catch(() => {}); // panel cerrado

let clase = "";
const sinEnviar = new Map();
let ultimoEnvio = 0;
function enviarLineas() {
  ultimoEnvio = Date.now();
  if (!sinEnviar.size) return;
  const lineas = [...sinEnviar.values()].map(({ id, quien, texto, marcas }) => ({ id, quien, texto, marcas }));
  sinEnviar.clear();
  enviar({ tipo: "lineas", clase, lineas });
}

// shortcut: una clase que cruza la medianoche queda en dos; guardar la fecha de inicio si molesta.
const claseActual = () => `${location.pathname.split("/")[1]}-${new Date().toLocaleDateString("sv")}`;

let ultimoEstado = 0;
const reloj = setInterval(() => {
  if (!chrome.runtime?.id) return clearInterval(reloj); // la extensión se recargó
  const region = buscarSubtitulos();
  const ahora = Date.now();
  if (region && clase !== claseActual()) {
    enviarLineas();
    clase = claseActual();
    leer = crearRegistro();
  }
  const bloques = region ? leerBloques(region) : [];
  for (const linea of leer(bloques, ahora)) sinEnviar.set(linea.id, linea);
  if (ahora - ultimoEnvio > 5000) enviarLineas();
  if (ahora - ultimoEstado > 2000) {
    ultimoEstado = ahora;
    enviar({ tipo: "estado", subtitulos: Boolean(region), clase, video: Boolean(buscarPresentacion()) }).then((r) => {
      nombre = r?.nombre ?? nombre;
      sonido = r?.sonido ?? sonido;
    });
  }

  const ajenos = bloques.filter((b) => !/^(tú|you)$/i.test(b.quien));
  const preguntas = ajenos.flatMap((b) => detectarPreguntas(b.texto, nombre).map((p) => ({ ...p, directa: vaDirigida(b.texto, p.texto, nombre) })));
  for (const pregunta of seguir(preguntas, ahora)) {
    enviarLineas(); // el panel necesita lo último que se dijo para responder
    const directa = preguntas.some((p) => p.texto === pregunta && p.directa);
    enviar({ tipo: "pregunta", pregunta: pregunta.slice(-500), directa });
    if (directa) avisarConSonido(pregunta, ahora);
  }
  // El profe a veces pregunta primero y nombra después. La espera deja ver si el nombre empieza otra pregunta.
  for (const pregunta of seguirNombrados(preguntas.filter((p) => p.directa).map((p) => ({ ...p, espera: 2000 })), ahora)) {
    enviar({ tipo: "nombrado", pregunta: pregunta.slice(-500) });
    avisarConSonido(pregunta, ahora);
  }

  const llamado = vigilar(ajenos.map((b) => b.texto).join(". "), nombre, ahora);
  if (llamado) enviar({ tipo: "llamado", texto: llamado });
  for (const texto of seguirTiempos(ajenos.flatMap((b) => detectarTiempos(b.texto)), ahora))
    enviar({ tipo: "tiempo", texto, minutos: minutosDe(texto) });
  for (const texto of seguirPendientes(ajenos.flatMap((b) => detectarPendientes(b.texto)), ahora))
    enviar({ tipo: "pendiente", texto });
}, 300);

addEventListener("pagehide", () => chrome.runtime?.id && enviarLineas());
