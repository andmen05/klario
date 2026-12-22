importScripts("memoria.js");
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
// La clave de API vive en storage.local: que no la lean los scripts inyectados en Meet.
chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });

// Se guarda aquí y no en el panel para no perder la clase si el panel está cerrado.
chrome.runtime.onMessage.addListener((m, _origen, contestar) => {
  if (m.tipo === "lineas")
    chrome.storage.local.set(Object.fromEntries(m.lineas.map((l) => [`linea:${m.clase}:${l.id}`, l])));
  if (m.tipo === "llamado") avisar("Te nombraron en clase", m.texto);
  if (m.tipo === "tiempo") ponerTiempo(m);
  if (m.tipo === "pendiente") guardarPendiente(m.texto);
  if (m.tipo === "estado") {
    chrome.storage.local.get({ nombre: "" }).then(contestar);
    return true; // la respuesta llega después
  }
});

// Notificación del sistema: se ve aunque el panel esté cerrado o haya otra ventana encima.
const avisar = (titulo, body) => self.registration.showNotification(titulo, { body, tag: titulo, renotify: true });

async function ponerTiempo({ texto, minutos }) {
  const fin = Date.now() + minutos * 60_000;
  await chrome.storage.local.set({ temporizador: { fin, texto } });
  await chrome.alarms.create("tiempo", { when: minutos > 1 ? fin - 60_000 : fin });
}

chrome.alarms.onAlarm.addListener(async () => {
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
  const [llave, previo] = igual ?? [`pendiente:${crypto.randomUUID()}`, { hora: Date.now() }];
  await chrome.storage.local.set({ [llave]: { ...previo, texto } });
}

async function borrarVencidas() {
  await chrome.storage.local.remove(vencidas(Object.keys(await chrome.storage.local.get(null)), Date.now()));
}
chrome.runtime.onStartup.addListener(() => {}); // despierta este archivo al abrir el navegador
borrarVencidas();
