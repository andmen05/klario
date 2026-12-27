importScripts("detector.js", "memoria.js");
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
// La clave de API vive en storage.local: que no la lean los scripts inyectados en Meet.
chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });

// Se guarda aquí y no en el panel para no perder la clase si el panel está cerrado.
chrome.runtime.onMessage.addListener((m, origen, contestar) => {
  if (m.tipo === "lineas")
    chrome.storage.local.set(Object.fromEntries(m.lineas.map((l) => [`linea:${m.clase}:${l.id}`, l])));
  if (m.tipo === "llamado") avisarNombre(m.texto, origen.tab?.id);
  if (m.tipo === "nombrado" || (m.tipo === "pregunta" && m.directa)) avisarPregunta(m.pregunta, origen.tab?.id);
  if (m.tipo === "probar") mostrarPregunta("Así se verá cuando el profe te pregunte.", {});
  if (m.tipo === "visto") quitarAvisos();
  if (m.tipo === "tiempo") ponerTiempo(m);
  if (m.tipo === "pendiente") guardarPendiente(m.texto);
  if (m.tipo === "estado") {
    chrome.storage.local.get({ nombre: "", sonido: true }).then(contestar);
    return true; // la respuesta llega después
  }
});

// Notificación del sistema: se ve aunque el panel esté cerrado o haya otra ventana encima.
const avisar = (titulo, body) => self.registration.showNotification(titulo, { body, tag: titulo, renotify: true });

// Lo más llamativo que permite el sistema: se queda en pantalla y deja una marca en el icono. El color y el tamaño los pone Windows.
// No lleva la respuesta sugerida: el estudiante puede estar compartiendo pantalla.
const DE_NOMBRE = "nombre"; // el mismo sitio para los dos avisos: la pregunta reemplaza a «Te nombraron»
let avisada = { texto: "", hora: 0 };

async function avisarNombre(texto, pestana) {
  const { sonido } = await chrome.storage.local.get({ sonido: true });
  if (Date.now() - avisada.hora < 10_000) return; // ya se está avisando su pregunta
  await self.registration.showNotification("Te nombraron en clase", { body: texto, tag: DE_NOMBRE, renotify: true, silent: !sonido, data: { pestana }, icon: "iconos/128.png" });
}

function avisarPregunta(texto, pestana) {
  // Si Meet la corrige o el profe la completa, cambia el texto sin volver a saltar.
  const repetida = Date.now() - avisada.hora < 60_000 && sigueLaPregunta(avisada.texto, texto);
  if (repetida && avisada.texto === texto) return;
  avisada = { texto, hora: Date.now() };
  return mostrarPregunta(texto, { pestana }, !repetida);
}

async function mostrarPregunta(texto, data, renotify = true) {
  chrome.action.setBadgeBackgroundColor({ color: "#d92d20" });
  chrome.action.setBadgeText({ text: "!" });
  chrome.alarms.create("marca", { delayInMinutes: 1 });
  // El sonido lo pone contenido.js; con el de Windows serían dos a la vez.
  await self.registration.showNotification("🔴 ¡Te preguntaron a ti!", {
    body: texto, tag: DE_NOMBRE, renotify, silent: true, requireInteraction: true, data, icon: "iconos/128.png",
    actions: [{ action: "ir", title: "Ir a la clase" }],
  });
}

async function quitarAvisos() {
  chrome.action.setBadgeText({ text: "" });
  for (const aviso of await self.registration.getNotifications({ tag: DE_NOMBRE })) aviso.close();
}

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  if (e.notification.tag === DE_NOMBRE) e.waitUntil(irAClase(e.notification.data?.pestana));
});
self.addEventListener("notificationclose", (e) => {
  if (e.notification.tag === DE_NOMBRE) chrome.action.setBadgeText({ text: "" });
});

async function irAClase(pestana) {
  chrome.action.setBadgeText({ text: "" });
  if (pestana === undefined) return;
  const { windowId } = await chrome.tabs.update(pestana, { active: true }).catch(() => ({})); // la pestaña ya se cerró
  if (windowId !== undefined) await chrome.windows.update(windowId, { focused: true });
}

async function ponerTiempo({ texto, minutos }) {
  const fin = Date.now() + minutos * 60_000;
  await chrome.storage.local.set({ temporizador: { fin, texto } });
  await chrome.alarms.create("tiempo", { when: minutos > 1 ? fin - 60_000 : fin });
}

chrome.alarms.onAlarm.addListener(async ({ name }) => {
  if (name === "marca") return chrome.action.setBadgeText({ text: "" });
  const { temporizador } = await chrome.storage.local.get("temporizador");
  if (!temporizador) return;
  const falta = temporizador.fin - Date.now() > 5000;
  if (falta) await chrome.alarms.create("tiempo", { when: temporizador.fin });
  await avisar(falta ? "Queda 1 minuto" : "Se acabó el tiempo", temporizador.texto);
});

// Meet corrige y recorta: si una frase contiene a la otra es el mismo pendiente, y queda la más larga.
async function guardarPendiente(texto) {
  const guardado = Object.entries(await chrome.storage.local.get(null)).filter(([llave]) => llave.startsWith("pendiente:"));
  const igual = guardado.find(([, p]) => p.texto.includes(texto) || texto.includes(p.texto));
  if (igual?.[1].texto.includes(texto)) return;
  // Solo cuenta como repetido lo de la última semana: "el viernes" cambia.
  if (guardado.some(([, p]) => Date.now() - p.hora < 7 * 86_400_000 && yaPedido(texto, p.texto))) return;
  const [llave, previo] = igual ?? [`pendiente:${crypto.randomUUID()}`, { hora: Date.now() }];
  await chrome.storage.local.set({ [llave]: { ...previo, texto } });
}

async function borrarVencidas() {
  await chrome.storage.local.remove(vencidas(Object.keys(await chrome.storage.local.get(null)), Date.now()));
}
chrome.runtime.onStartup.addListener(() => {}); // despierta este archivo al abrir el navegador
borrarVencidas();
