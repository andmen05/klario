<p align="center"><img src="iconos/128.png" width="112" alt="Logo de Klario"></p>

<h1 align="center">Klario</h1>

<p align="center">Escucha tu clase de Google Meet y te dice qué responder cuando el profe pregunta.</p>

**Contenido:** [Instalar](#instalar) · [Qué hace](#qué-hace) · [Tus datos](#tus-datos) ·
[Desarrollo](#desarrollo) · [Límites conocidos](#límites-conocidos)

## Instalar

Necesitas Chrome o Brave (versión 116 o posterior) y una clave de API de
[Gemini](https://aistudio.google.com/apikey) o de [Claude](https://platform.claude.com/settings/keys).

1. Descarga este repositorio y descomprímelo.
2. Abre `chrome://extensions` (o `brave://extensions`) y activa **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta.
4. Abre tu clase en Google Meet y activa los subtítulos.
5. Pulsa el icono de Klario, luego **Empezar**, y pega tu clave.

Si Meet ya estaba abierto, recarga la pestaña.

## Qué hace

- **Responde**: detecta preguntas y actividades, y separa lo que puedes decir de lo que
  conviene entender. También puedes escribirle tus propias preguntas.
- **Avisa**: notificación cuando dicen tu nombre, temporizador y lista de pendientes.
- **Te pone al día**: resúmenes automáticos, «Me perdí» y «¿Qué pidió el profe?».
- **Explica la diapositiva** que se está presentando, solo cuando lo pulsas.
- **Ayuda a repasar**: quiz y apuntes por materia.
- **Guarda tus clases**: «Guardar clase» junta el resumen, los pendientes, tus preguntas con
  sus respuestas y el quiz. Las encuentras por materia y puedes copiarlas, descargarlas como
  texto o enviarlas a Obsidian.
- **Copia de seguridad**: en Ajustes, descarga todo en un archivo y restáuralo cuando quieras.

## Tus datos

- La clave, lo dicho en clase y los apuntes se guardan en tu navegador.
- Lo dicho en clase se borra a los 7 días, igual que las preguntas y el quiz de una clase que
  no guardaste. Las clases guardadas se conservan hasta que las borres, y los pendientes hasta
  que los marques como listos. Los resúmenes automáticos también se conservan.
- La copia de seguridad no incluye la clave de API ni lo que se dijo palabra por palabra.
- Para responder y resumir se envía a la IA que elegiste una parte de la clase, tus mensajes
  de ejemplo, el nombre de la materia y sus apuntes. Guardar la clase y hacer el quiz
  envían la clase completa.
- «Explicar la diapositiva» envía una foto del video más grande de Meet. Si nadie está
  presentando, puede ser la cámara de alguien.

## Desarrollo

Extensión Manifest V3 en JavaScript, sin dependencias ni compilación.

| Archivo | Qué hace |
|---|---|
| `contenido.js` | Lee los subtítulos de Meet y fotografía la diapositiva |
| `detector.js` | Detecta preguntas, actividades y avisos |
| `memoria.js` | Une y ordena lo dicho en clase |
| `clases.js` | Arma las clases guardadas y la copia de seguridad |
| `redaccion.js` | Da formato a respuestas, nota final y quiz |
| `fondo.js` | Guarda la clase y lanza los avisos |
| `panel.html`, `panel.js` | Panel lateral y llamadas a la IA |

Pruebas, con Node:

```
node clases.test.js
node detector.test.js
node memoria.test.js
node redaccion.test.js
```

## Límites conocidos

- Una clase que cruza la medianoche queda partida en dos.
- La IA puede equivocarse: revisa la respuesta antes de decirla.
