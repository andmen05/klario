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

const frasesDe = (texto) => texto.replace(/\s+/g, " ").trim().split(/(?<=[.?!…])\s+/);

// Devuelve [{ texto, espera }]: espera = ms que debe seguir igual en pantalla antes de responder.
function detectarPreguntas(texto) {
  return frasesDe(texto)
    .flatMap((frase) => {
      if (frase.split(" ").length < 3) return [];
      if (frase.endsWith("?")) return [{ texto: frase, espera: 700 }];
      if (frase.includes("¿")) return [{ texto: frase, espera: 1800 }];
      if (frase.split(" ").length >= 4 && !frase.endsWith("!") && INICIO_PREGUNTA.test(frase))
        return [{ texto: frase, espera: 1800 }];
      if (ACTIVIDAD.test(sinFinDeClase(frase))) return [{ texto: frase, espera: 3000 }];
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

const normalizar = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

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

if (typeof module !== "undefined") module.exports = { detectarPreguntas, crearSeguimiento, minutosDe, detectarTiempos, detectarPendientes, crearVigia };
