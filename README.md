<p align="center"><img src="iconos/128.png" width="112" alt="Logo de Klario"></p>

<h1 align="center">Klario</h1>

<p align="center">Lee los subtítulos de tu clase en Google Meet, te explica lo que pregunta el profe<br>y te da una frase para responder cuando te pregunta a ti.</p>

<p align="center">
  <a href="../../releases/latest"><b>Descargar</b></a> ·
  <a href="#instalar-">Instalar</a> ·
  <a href="#tus-datos-">Tus datos</a> ·
  <a href="CHANGELOG.md">Cambios</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Chrome%20y%20Brave-116%2B-4285F4" alt="Chrome y Brave 116 o posterior">
  <img src="https://img.shields.io/badge/Manifest-V3-5A22C8" alt="Manifest V3">
  <img src="https://img.shields.io/badge/dependencias-0-2E7D32" alt="Sin dependencias">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT-2E7D32" alt="Licencia MIT"></a>
</p>

> Proyecto independiente, **no oficial**: ni Google ni Anthropic lo administran ni lo respaldan.

**Contenido:** [Instalar](#instalar-) · [La clave](#conseguir-la-clave-de-api-) · [Qué hace](#qué-hace-) ·
[Usarlo en clase](#usarlo-en-clase-) · [Tus datos](#tus-datos-) · [Detalles](#detalles-de-uso-) ·
[Límites](#límites-) · [Desarrollo](#para-desarrolladores-) · [Pruebas](#ejecutar-las-pruebas-) · [Versiones](#versiones-) · [Licencia](#licencia-)

## Instalar 🚀

Necesitas un computador con Chrome o Brave, versión 116 o posterior.

1. Descarga `klario-2.1.0.zip` desde [la última versión](../../releases/latest)
   y descomprímelo en una carpeta que no vayas a borrar.
2. Abre `chrome://extensions` en Chrome, o `brave://extensions` en Brave.
3. Activa **Modo de desarrollador**.
4. Pulsa **Cargar descomprimida** y elige la carpeta `klario`, la que tiene el archivo `manifest.json`.
5. Si ya tenías Meet abierto, recarga esa pestaña.

**Para actualizar:** descarga una copia de seguridad en Ajustes, reemplaza los archivos de la misma
carpeta por los nuevos y pulsa el botón de recargar de Klario en la página de extensiones. No quites
la extensión: al quitarla se borran tus clases.

## Conseguir la clave de API 🔑

Klario usa la IA que tú elijas, con tu propia clave:

| | Gemini | Claude |
|---|---|---|
| **Dónde se crea** | [Google AI Studio](https://aistudio.google.com/apikey) | [Claude Platform](https://platform.claude.com/settings/keys) |
| **Costo** | Tiene un plan gratuito con límite de uso | De pago |

1. Entra al enlace, crea una clave y cópiala.
2. Abre Klario con su icono, pulsa **Empezar**, pega la clave y pulsa **Guardar**.

La clave es como una contraseña: no la compartas ni la publiques. Google pide
[ser mayor de 18 años](https://ai.google.dev/gemini-api/terms) para usar la API de Gemini.

## Qué hace ✨

- **En vivo**: detecta las preguntas y actividades del profe y te las explica. Si dicen tu nombre,
  o si pulsas «Quiero participar», te da una frase para decir en voz alta.
- **Chat**: contesta tus propias preguntas sobre esa clase. También tiene los botones
  «¿Qué pidió el profe?», «Me perdí» y «Explicar la diapositiva».
- **Avisos**: una notificación y un sonido cuando te preguntan a ti, y un temporizador cuando el
  profe da minutos para algo.
- **Pendientes**: anota las tareas, entregas y fechas que menciona el profe.
- **Repaso**: resúmenes automáticos, resumen final y quiz. Las clases que guardas quedan ordenadas
  por materia, y puedes copiarlas, descargarlas como texto o enviarlas a Obsidian.
- **Cuidado de la API**: gasta como mucho tres llamadas por respuesta y contesta solo hasta cinco
  preguntas del grupo por minuto. En Ajustes ves lo que has gastado hoy.

## Usarlo en clase 🎧

1. Entra a tu clase en Google Meet y activa los subtítulos en español (tecla `C`).
2. Abre Klario con su icono. Arriba debe decir «Escuchando los subtítulos».
3. En **Ajustes → Más opciones** escribe tu nombre como lo dice el profe. Sin él, Klario no sabe
   cuándo te preguntan a ti.
4. Al terminar, abre **Repasar la clase** y pulsa **Guardar clase**.

## Tus datos 🔒

**Qué se guarda.** Todo queda en tu navegador; Klario no tiene servidor propio.

- Lo que se dijo en clase se borra a los 7 días, igual que las respuestas y el quiz de una clase
  que no guardaste.
- Las clases guardadas se conservan hasta que las borres, y los pendientes hasta que los marques
  como listos. Los resúmenes automáticos también se conservan.
- La copia de seguridad no incluye la clave de API ni lo que se dijo palabra por palabra.

**Qué se envía.** Va directo a Google o a Anthropic, según tu clave:

- Para responder y resumir: una parte de los subtítulos, **con el nombre de quien habló**, los
  resúmenes, lo último que preguntaste, el nombre de la materia, sus apuntes y tus mensajes de
  ejemplo, si los agregaste.
- «Guardar clase» y el quiz: los subtítulos de la clase completa.
- «Explicar la diapositiva»: una foto del video más grande de Meet. Si nadie está presentando,
  puede ser la cámara de alguien.

Con el plan gratuito de Gemini, Google puede usar lo que envías para mejorar sus productos, y puede
haber personas que lo revisen. Google pide no enviar información personal ni confidencial con ese plan.

En una clase también hablan otras personas. Avísales y revisa las reglas de tu institución antes de
usar Klario. No lo uses en exámenes ni donde no esté permitido.

## Detalles de uso 📖

<details>
<summary>Cuándo avisa exactamente</summary>

| Aviso | Cuándo |
|---|---|
| ¡Te preguntaron a ti! | El profe hace una pregunta con tu nombre. Trae sonido, si no lo apagas en Ajustes |
| Te nombraron en clase | Alguien dice tu nombre, aunque no sea una pregunta |
| Queda 1 minuto | Falta un minuto del tiempo que dio el profe |
| Se acabó el tiempo | Se cumple el tiempo que dio el profe |
| Nuevo pendiente | El profe deja una tarea, una entrega o una fecha. Sale dentro del panel |

</details>

<details>
<summary>Qué puedes cambiar en Ajustes</summary>

| Ajuste | Para qué sirve |
|---|---|
| Cuándo responder | Preguntas y actividades, solo actividades, o solo cuando tú preguntes |
| Tu nombre y apodos | Saber cuándo te hablan a ti |
| Sonar cuando me pregunten a mí | Apagar o encender el sonido |
| Tu forma de escribir | Que las frases para decir suenen a ti |
| Materia y apuntes | Que las respuestas usen tus apuntes de esa materia |
| Resumen automático | Cada 5, 10 o 20 minutos, o desactivado |
| Copia de seguridad | Descargar tus clases y ajustes, o restaurarlos |

</details>

## Límites 🚧

- La IA puede equivocarse: revisa la respuesta antes de decirla.
- Depende de los subtítulos de Meet. Si están apagados o entendieron mal, Klario también.
- Detecta preguntas en español, y Meet debe tener el menú en español o en inglés.
- Con el panel cerrado sigue guardando la clase y avisándote, pero no responde ni resume.
- Si Google cambia el diseño de Meet, puede dejar de funcionar hasta que salga una versión nueva.
- Una clase que cruza la medianoche queda partida en dos.

## Para desarrolladores 🔧

Extensión Manifest V3 en JavaScript, sin dependencias ni compilación: carga la carpeta del
repositorio con **Cargar descomprimida** y recárgala después de cada cambio.

### Estructura

| Archivo | Qué hace |
|---|---|
| `contenido.js` | Lee los subtítulos de Meet y fotografía la diapositiva |
| `detector.js` | Detecta preguntas, actividades y avisos |
| `memoria.js` | Une y ordena lo dicho en clase |
| `clases.js` | Arma las clases guardadas y la copia de seguridad |
| `sonido.js` | Suena cuando le preguntan al estudiante |
| `redaccion.js` | Da formato a respuestas, nota final y quiz |
| `fondo.js` | Guarda la clase y lanza los avisos |
| `panel.html`, `panel.js` | Panel lateral y llamadas a la IA |

## Ejecutar las pruebas 🧪

Necesitas Node. No hay que instalar nada más:

```bash
node clases.test.js
node detector.test.js
node memoria.test.js
node redaccion.test.js
```

## Versiones 📌

Los números siguen [SemVer](https://semver.org/lang/es/). Los cambios de cada versión están en
[CHANGELOG.md](CHANGELOG.md) y las descargas en [Releases](../../releases).

¿Algo falla o tienes una idea? [Abre un issue](../../issues), sin claves ni datos personales.

## Licencia 📄

El código tiene [licencia MIT](LICENSE).
