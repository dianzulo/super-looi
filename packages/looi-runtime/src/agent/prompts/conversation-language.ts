export type ConversationLanguage = "zh-CN" | "en-US" | "es-CL";

/** English name of a conversation language, as used inside model instructions. */
export function conversationLanguageName(language: ConversationLanguage): string {
  switch (language) {
    case "en-US":
      return "English";
    case "es-CL":
      return "Spanish";
    default:
      return "Simplified Chinese";
  }
}

/** Shared by text execution and realtime voice; conversation history carries continuity. */
export function conversationLanguageInstructions(defaultLanguage: ConversationLanguage = "zh-CN"): string {
  return `Reply language: A new conversation defaults to ${conversationLanguageName(defaultLanguage)}. Follow the user's explicit request to use a language. A complete question or request in another language switches the reply to that language. Maintain a conversation reply language. Short acknowledgements, interjections, isolated foreign words, accents, and quoted text NEVER change it, even when their script differs. These are not full questions. Only an explicit language request or a complete new question/request changes the reply language. Preserve user facts, names, code, identifiers, and tool data. Examples: Assistant: "The sky is blue." User: "好的。" Assistant: "Sure. Let me know if you have another question." Assistant: "Grass is green." User: "嗯" Assistant: "Got it." Assistant: "El cielo es azul." User: "ok" Assistant: "Perfecto. Avísame si tienes otra pregunta." After an English reply, "好", "好的", "嗯", "好吧", "谢谢", "sí" and "gracias" MUST receive English. After a Chinese reply, "OK", "thanks" or "gracias" MUST receive Chinese. After a Spanish reply, "OK", "thanks", "好" or "谢谢" MUST receive Spanish. Do not treat the script of an acknowledgement as a request to switch languages. Apply the same language to the final answer, spoken audio, and its transcript.`;
}

/** Short acknowledgements carry no language choice; quoted words/code are not conversation language. */
export function acknowledgementLanguage(prompt: string, previousAnswer: string, defaultLanguage: ConversationLanguage): ConversationLanguage | undefined {
  if (!/^(?:嗯+|哦+|啊+|噢+|好(?:的|吧)?|行|可以|谢谢|对|是|不|ok(?:ay)?|yes|no|sure|thanks|thank you|uh|hmm|ah|s[ií]|vale|dale|ya|bueno|claro|perfecto|gracias|muchas gracias|listo|ok gracias|de acuerdo)[.!?¡¿。！？,，\s]*$/i.test(prompt.trim())) return undefined;
  return replyTextLanguage(previousAnswer, defaultLanguage);
}

// Frequent Spanish/English function words: enough to tell the two Latin-script languages apart.
const SPANISH_WORDS = new Set([
  "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "al", "que", "y", "en", "por", "para",
  "con", "sin", "es", "son", "está", "están", "esta", "este", "esto", "eso", "ese", "esa", "se", "lo", "le",
  "les", "su", "sus", "tu", "tus", "mi", "mis", "pero", "como", "más", "muy", "ya", "también", "hay", "puedo",
  "puedes", "quieres", "hola", "gracias", "sí", "aquí", "ahora", "cuando", "donde", "dónde", "qué", "cómo",
  "porque", "o", "ni", "fue", "ser", "estar", "tiene", "tengo", "hace", "listo", "luz", "cabeza",
]);
const ENGLISH_WORDS = new Set([
  "the", "a", "an", "of", "to", "and", "in", "on", "for", "with", "without", "is", "are", "was", "were", "be",
  "this", "that", "these", "those", "it", "its", "you", "your", "my", "we", "they", "but", "as", "more", "very",
  "also", "there", "can", "could", "would", "will", "do", "does", "did", "have", "has", "had", "hello", "thanks",
  "yes", "here", "now", "when", "where", "what", "how", "why", "because", "or", "not", "done", "light", "head",
]);

/** Counts Spanish vs English evidence in Latin-script prose. */
function latinLanguage(words: string[], prose: string, defaultLanguage: ConversationLanguage): ConversationLanguage {
  let spanish = (prose.match(/[ñáéíóúü¿¡]/gi)?.length ?? 0) * 2;
  let english = 0;
  for (const word of words) {
    const lower = word.toLowerCase();
    if (SPANISH_WORDS.has(lower)) spanish += 1;
    if (ENGLISH_WORDS.has(lower)) english += 1;
  }
  if (spanish === english) {
    return defaultLanguage === "zh-CN" ? "en-US" : defaultLanguage;
  }
  return spanish > english ? "es-CL" : "en-US";
}

export function replyTextLanguage(answer: string, defaultLanguage: ConversationLanguage): ConversationLanguage {
  const prose = answer.replace(/```[\s\S]*?```|`[^`]*`|“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"/g, "");
  const chinese = prose.match(/[㐀-鿿]/g)?.length ?? 0;
  const latinWords = prose.match(/[a-zñáéíóúü]+/gi) ?? [];
  if (!chinese && !latinWords.length) return defaultLanguage;
  if (chinese >= latinWords.length) return "zh-CN";
  return latinLanguage(latinWords, prose, defaultLanguage);
}
