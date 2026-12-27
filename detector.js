// Meet no siempre pone signos: sin "?" solo cuentan interrogativos con tilde, los que sin tilde casi siempre preguntan ("que es…") y frases típicas de clase.
const INICIO_PREGUNTA =
  /^(?:(?:entonces|bueno|bien|listo|a ver|y|pero|o sea|joven|jóvenes|muchach[oa]s?|chic[oa]s),?\s+)*(?:(?:a|de|en|con|para|por)\s+)?(?:qué|cuál(?:es)?|cómo|cuándo|dónde|quién(?:es)?|cuánt[oa]s?|(?:que|quien(?:es)?|cual(?:es)?)\s+(?:es|son|fue|fueron|significa)|como\s+se\s+(?:llama|define|calcula)n?|por\s+que|alguien\s+(?:sabe|me|puede|recuerda)|me\s+pueden?\s+decir|(?:díganme|dime)\s+(?:qué|cuál|cómo|por))(?=\s)/i;

// Encargos del profesor: "tienen 10 minutos para…", "escriban…", "quiero que planteen…".
const ACTIVIDAD =
  /(?<!\p{L})(?:(?:tienen|tienes|les doy|le doy|te doy)\s+\S+\s+minutos|tiene\s+\S+\s+minutos\s+para|^\S+\s+minutos\s+para\s+\p{L}+r(?:l[oae]s?|me|se)?|(?:quiero|necesito)\s+que\s+(?:me\s+)?\p{L}+n|(?:me\s+)?(?:escriban|planteen|respondan|contesten|realicen|elaboren|redacten|expliquen|mencionen|propongan|definan|resuelvan|investiguen)(?:l[oae]s?|me)?|(?:escríban|respóndan|plantéen)\p{L}+)(?!\p{L})/iu;

// "10 minutos para terminar la clase" dice cuánto falta, no encarga nada; "para terminar el taller" sí.
const FIN_DE_CLASE =
  /\s+(?:minut\p{L}+|hora)\s+para\s+(?:terminar|acabar|finalizar|cerrar|concluir)\s+(?:con\s+)?(?:(?:la|esta|nuestra)\s+)?(?:clase|sesión|reunión)(?!\p{L})/giu;
const sinFinDeClase = (frase) => frase.replace(FIN_DE_CLASE, "");

// Meet muchas veces no cierra una frase, pero empieza la siguiente con mayúscula: "…cuando el sol calienta Alguien me puede decir…".
const CORTE =
  /(?<=[.?!…])\s+|(?<=[\p{L}\d])\s+(?=¿?(?:Qué|Cuál(?:es)?|Cómo|Cuándo|Dónde|Quién(?:es)?|Cuánt[oa]s?|Por\s+qué|Alguien|Entonces|Bueno|Bien|Listo|A\s+ver|Ahora|Muchach[oa]s|Jóvenes|Chic[oa]s|Para)(?!\p{L}))/u;
const frasesDe = (texto) => texto.replace(/\s+/g, " ").trim().split(CORTE);

// Lo que sigue al nombre cuando le preguntan a alguien. Meet a veces quita la tilde: "Tomás que pasa con…".
const TRAS_NOMBRE =
  /^(?:(?:y|a\s+ver|entonces|por\s+favor|tú|usted),?\s+)*(?:(?:para\s+|por\s+)?que(?!\s+(?:les?|te|nos|l[oa]s?|el|se)(?!\p{L}))|cual|quien|dime|dinos|dígame|díganos|explíca(?:me|nos)|explica|cuénta(?:me|nos)|responde|contesta|(?:me|nos)\s+puedes?|puedes?|podrías?|sabes?)\s+\p{L}/iu;
// Letra por letra, para que las posiciones sean las del texto original.
const sinTildes = (texto) => texto.split("").map((c) => c.normalize("NFD")[0]).join("").toLowerCase();

// Posición del nombre si justo después viene una pregunta, o -1. Salta los apellidos: "Tomás Alejandro qué pasa…".
function nombreQuePregunta(frase, nombres) {
  const plana = sinTildes(frase);
  const inicios = nombres.split(",").map((n) => sinTildes(n.trim())).filter(Boolean).flatMap((nombre) => {
    const lugares = [];
    for (let i = plana.indexOf(nombre); i >= 0; i = plana.indexOf(nombre, i + 1)) {
      const fin = i + nombre.length;
      if (/\p{L}/u.test(`${frase[i - 1] ?? ""}${frase[fin] ?? ""}`)) continue; // parte de otra palabra
      let resto = frase.slice(fin).replace(/^[\s,¿]+/, "");
      for (let apellidos = 0; apellidos < 3 && !esInicio(resto) && /^\p{Lu}\p{L}+[\s,]/u.test(resto); apellidos++) resto = resto.replace(/^\p{L}+[\s,¿]+/u, "");
      if (esInicio(resto)) lugares.push(i);
    }
    return lugares;
  });
  return inicios.length ? Math.min(...inicios) : -1;
}
const esInicio = (resto) => INICIO_PREGUNTA.test(resto) || TRAS_NOMBRE.test(resto);

// Como frasesDe, pero una pregunta con el nombre del estudiante empieza en su nombre.
const frasesConNombre = (texto, nombres) =>
  frasesDe(texto).flatMap((frase) => {
    const i = nombreQuePregunta(frase, nombres);
    return i > 0 ? [frase.slice(0, i).trim(), frase.slice(i)] : [frase];
  });

// Frases para saber si el grupo sigue ahí, no preguntas de la clase. Se comparan sin tildes ni signos.
const MULETILLA =
  /^(?:(?:listo|bueno|bien|entonces|y|pero|a ver|hasta ahi|hasta aqui|muchach[oa]s|chic[oa]s|jovenes) )*(?:(?:si |ya )?(?:todos )?me (?:escuchan|oyen|ven|entienden|copian|explico|hago entender)(?: .*)?|alguien me (?:escucha|oye|ve|copia)(?: .*)?|(?:alguien )?(?:tiene|tienen|hay|quedan?)(?: alguna?s?)? (?:dudas?|preguntas?)(?: .*)?|algunas? (?:dudas?|preguntas?)(?: .*)?|como (?:van|vamos|estan)(?: .*)?|(?:si |ya )?se (?:entiende|entendio|escucha|oye|ve|alcanza a ver)(?: (?:bien|ya|todo|algo|ahi|hasta ahi|hasta aqui|la idea|(?:la|mi) pantalla|mas|o|no|todavia|si|verdad|cierto))*)$/;
const esMuletilla = (frase) => MULETILLA.test(normalizar(sinTildes(frase)));

// Una pregunta con "qué", "cómo", "alguien me puede decir"… siempre se contesta: la IA no puede descartarla.
const esPreguntaClara = (texto) => INICIO_PREGUNTA.test(texto) || INICIO_PREGUNTA.test(texto.slice(texto.lastIndexOf("¿") + 1));

// Devuelve [{ texto, espera }]: espera = ms que debe seguir igual en pantalla antes de responder.
function detectarPreguntas(texto, nombres = "") {
  return frasesConNombre(texto, nombres)
    .flatMap((frase) => {
      if (frase.split(" ").length < 3) return [];
      if (esMuletilla(frase)) return [];
      if (frase.endsWith("?")) return [{ texto: frase, espera: 700 }];
      if (frase.includes("¿")) return [{ texto: frase, espera: 1800 }];
      if (frase.split(" ").length >= 4 && !frase.endsWith("!") && (INICIO_PREGUNTA.test(frase) || nombreQuePregunta(frase, nombres) === 0))
        return [{ texto: frase, espera: 1800 }];
      // Una tarea para otro día va a Pendientes: no hay que responderla ahora.
      if (ACTIVIDAD.test(sinFinDeClase(frase)) && !PENDIENTE.test(frase)) return [{ texto: frase, espera: 3000 }];
      return [];
    });
}

const NUMEROS = { un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12, quince: 15, veinte: 20, veinticinco: 25, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60 };
const NUMERO = `\\d{1,3}|${Object.keys(NUMEROS).join("|")}`;
// Solo tiempo que se da para algo: "hace 10 minutos" o "en 10 minutos terminamos" no cuentan.
const TIEMPO = new RegExp(
  `(?:^|(?<!\\p{L})(?:tienen?|tienes|tenemos|(?:l[eo]s|le|te)\\s+(?:doy|dejo|quedan|voy\\s+a\\s+dar))\\s+)(?:(?:unos|como|solo|máximo|más\\s+o\\s+menos|aproximadamente)\\s+)*(?:(${NUMERO})(?:\\s+[oa]\\s+(?:${NUMERO}))?\\s+minut(?:os?|icos?|itos?)|(media\\s+hora)|(una\\s+hora))(?!\\p{L})`,
  "iu",
);

// Minutos que da el profesor en un texto, o 0.
function minutosDe(texto) {
  const [, numero, media, hora] = TIEMPO.exec(texto) ?? [];
  return media ? 30 : hora ? 60 : numero ? Number(numero) || NUMEROS[numero.toLowerCase()] || 0 : 0;
}

const detectarTiempos = (texto) =>
  frasesDe(texto).map(sinFinDeClase).flatMap((f) => {
    if (!minutosDe(f)) return [];
    const { 0: hallado, index } = TIEMPO.exec(f);
    const resto = f.slice(index + hallado.length);
    // "El video tiene 10 minutos" no da tiempo a nadie: en singular debe seguir "para".
    if (/^tiene\s/i.test(hallado) && !/^\s+para\s/i.test(resto)) return [];
    // Sin "tiene" ("10 minutos para resumir…") cuenta solo si sigue un verbo.
    if (!/^(?:t[ie]|l[eo])/i.test(hallado) && !/^\s+para\s+\p{L}+r(?:l[oae]s?|me|se)?(?!\p{L})/iu.test(resto)) return [];
    return [{ texto: hallado, espera: 1500 }];
  });

// Tareas, entregas y fechas: "para la próxima clase…", "la tarea es…", "el parcial será…".
const PENDIENTE =
  /(?<!\p{L})(?:(?:para|antes\s+de)\s*l?\s+(?:(?:la\s+)?(?:próxima|siguiente|otra)\s+(?:clase|semana|sesión)|(?:el\s+)?(?:próximo\s+)?(?:lunes|martes|miércoles|jueves|viernes|sábado|domingo)|mañana|(?:el\s+)?\d{1,2}\s+de\s+\p{L}+)|de\s+tarea|la\s+tarea\s+(?:es|será|va\s+a\s+ser)|fecha\s+(?:límite|de\s+entrega)|(?:tienen|hay)\s+que\s+(?:entregar|traer)|entreguen|traigan|(?:examen|parcial|quiz|exposición|entrega)\s+(?:es|será|va\s+a\s+ser|queda)\s+(?:para\s+)?(?:el|la|mañana))(?!\p{L})/iu;

// Sin puntos, una frase puede ser todo un discurso: se recorta alrededor de lo detectado.
function detectarPendientes(texto) {
  return frasesDe(texto).flatMap((frase) => {
    const hallado = PENDIENTE.exec(frase);
    if (!hallado || frase.endsWith("?") || frase.split(" ").length < 4) return [];
    const inicio = hallado.index > 100 ? frase.indexOf(" ", hallado.index - 100) + 1 : 0;
    const fin = frase.indexOf(" ", hallado.index + 160);
    return [{ texto: frase.slice(inicio, fin < 0 ? undefined : fin), espera: 3000 }];
  });
}

const plano = (t) => ` ${normalizar(t.normalize("NFD").replace(/\p{M}/gu, ""))} `;
const contarNombre = (texto, nombres) =>
  nombres.split(",").map(plano).filter((n) => n.trim()).reduce((total, n) => total + plano(texto).split(n).length - 1, 0);

// Devuelve la frase cuando aparece una mención nueva. Meet corrige lo ya escrito: no avisa dos veces en 20 segundos.
function crearVigia() {
  let antes = 0;
  let ultimo = -Infinity;
  return (texto, nombres, ahora) => {
    const veces = contarNombre(texto, nombres);
    const nueva = veces > antes && ahora - ultimo > 20_000;
    antes = veces;
    if (!nueva) return "";
    ultimo = ahora;
    return (frasesDe(texto).findLast((f) => contarNombre(f, nombres)) ?? texto).slice(-200);
  };
}

// Dice si una pregunta es para el estudiante: su nombre está en ella, justo antes ("A ver, Ana. ¿Qué es…?") o justo después.
// Si la frase de al lado es otra pregunta, el nombre es de esa.
function vaDirigida(texto, pregunta, nombres) {
  const frases = frasesConNombre(texto, nombres);
  const i = frases.lastIndexOf(pregunta);
  if (i < 0) return false;
  const [antes, despues] = [frases[i - 1] ?? "", frases[i + 1] ?? ""].map((f) => (detectarPreguntas(f, nombres).length ? "" : f));
  return contarNombre([antes.slice(-80), pregunta, despues.slice(0, 80)].join(" "), nombres) > 0;
}

const normalizar = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// Meet corrige lo ya escrito: "estaciones en el año" pasa a "estaciones del año". Es la misma pregunta si solo cambian
// artículos o preposiciones, o una letra de una palabra larga. "¿Qué es el sol?" y "¿Qué es el mar?" son distintas.
const VACIAS = new Set("a al de del el en la las lo los un una y".split(" "));
const palabrasDe = (texto) => normalizar(sinTildes(texto)).split(" ").filter((p) => !VACIAS.has(p));
function casiIguales(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  const [ra, rb] = [a.slice(i), b.slice(i)];
  return ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1);
}
function mismaPregunta(una, otra) {
  const [a, b] = [palabrasDe(una), palabrasDe(otra)];
  return a.length > 0 && a.length === b.length && a.every((p, i) => casiIguales(p, b[i])) && a.filter((p, i) => p !== b[i]).length <= 1;
}
// También si una es el comienzo de la otra: el profe hizo una pausa y siguió.
const sigueLaPregunta = (una, otra) => mismaPregunta(una, otra) || normalizar(otra).startsWith(normalizar(una));

// Recibe lo visible en cada lectura y devuelve solo las preguntas nuevas y ya estables.
function crearSeguimiento() {
  const pendientes = new Map();
  const respondidas = new Map();
  return (preguntas, ahora) => {
    const visibles = new Map(preguntas.map((p) => [normalizar(p.texto), p]));
    for (const clave of pendientes.keys()) if (!visibles.has(clave)) pendientes.delete(clave);
    // Tras un minuto fuera de pantalla, la misma pregunta puede volver a responderse.
    for (const [clave, vista] of respondidas) if (ahora - vista > 60_000) respondidas.delete(clave);

    const nuevas = [];
    for (const [clave, { texto, espera }] of visibles) {
      if (respondidas.has(clave)) {
        respondidas.set(clave, ahora);
        continue;
      }
      if (!pendientes.has(clave)) pendientes.set(clave, ahora);
      if (ahora - pendientes.get(clave) < espera) continue;
      pendientes.delete(clave);
      respondidas.set(clave, ahora);
      nuevas.push(texto);
    }
    return nuevas;
  };
}

if (typeof module !== "undefined") module.exports = { detectarPreguntas, crearSeguimiento, minutosDe, detectarTiempos, detectarPendientes, crearVigia, vaDirigida, esPreguntaClara, mismaPregunta, sigueLaPregunta };
