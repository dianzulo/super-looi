import test from "node:test";
import assert from "node:assert/strict";
import { acknowledgementLanguage } from "../src/agent/prompts/conversation-language.js";

test("acknowledgements retain the answer language rather than quoted words", () => {
  assert.equal(acknowledgementLanguage("嗯", "Grass is green.", "zh-CN"), "en-US");
  assert.equal(acknowledgementLanguage("嗯", 'The Chinese word for hello is “你好”.', "zh-CN"), "en-US");
  assert.equal(acknowledgementLanguage("OK", "太阳从东方升起。", "en-US"), "zh-CN");
  assert.equal(acknowledgementLanguage("thanks", "这个变量叫 `helloWorld`，用于保存问候内容。", "en-US"), "zh-CN");
  assert.equal(acknowledgementLanguage("嗯", "已启用 Home Assistant。", "en-US"), "zh-CN");
  assert.equal(acknowledgementLanguage("嗯", "", "en-US"), "en-US");
  assert.equal(acknowledgementLanguage("Please answer in English", "你好。", "zh-CN"), undefined);
  assert.equal(acknowledgementLanguage("请用中文回答", "Hello.", "en-US"), undefined);
});

test("Spanish is recognised as its own conversation language", async () => {
  const { replyTextLanguage, conversationLanguageInstructions, conversationLanguageName } = await import(
    "../src/agent/prompts/conversation-language.js"
  );
  // Spanish vs English in Latin script.
  assert.equal(replyTextLanguage("Listo, encendí la luz del escritorio.", "zh-CN"), "es-CL");
  assert.equal(replyTextLanguage("¿Quieres que mueva la cabeza un poco más arriba?", "en-US"), "es-CL");
  assert.equal(replyTextLanguage("I turned on the desk light.", "es-CL"), "en-US");
  // Chinese still wins when it dominates.
  assert.equal(replyTextLanguage("已打开台灯。", "es-CL"), "zh-CN");
  // No evidence keeps the default.
  assert.equal(replyTextLanguage("", "es-CL"), "es-CL");
  assert.equal(replyTextLanguage("LOOI", "es-CL"), "es-CL");

  // Acknowledgements keep the previous reply's language, in any script.
  assert.equal(acknowledgementLanguage("gracias", "Listo, ya quedó la luz al 50 %.", "zh-CN"), "es-CL");
  assert.equal(acknowledgementLanguage("ok", "La batería está al 80 por ciento.", "en-US"), "es-CL");
  assert.equal(acknowledgementLanguage("sí", "Grass is green.", "es-CL"), "en-US");
  assert.equal(acknowledgementLanguage("好的", "El cielo es azul.", "zh-CN"), "es-CL");
  assert.equal(acknowledgementLanguage("¿Puedes encender la luz?", "Hola.", "es-CL"), undefined);

  assert.equal(conversationLanguageName("es-CL"), "Spanish");
  assert.match(conversationLanguageInstructions("es-CL"), /defaults to Spanish/);
});

test("turn addendum asks for Spanish on a Spanish acknowledgement", async () => {
  const { buildAgentTurnSystemAddendum } = await import("../src/agent/prompts/task-prompts.js");
  const { addendum, acknowledgement } = buildAgentTurnSystemAddendum({
    prompt: "gracias",
    defaultLanguage: "es-CL",
    restoredMessages: [
      { role: "assistant", content: [{ type: "text", text: "Listo, giré a la izquierda." }] } as never,
    ],
  } as never);
  assert.equal(acknowledgement, "es-CL");
  assert.match(addendum, /reply only in Spanish/);
  assert.match(addendum, /defaults to Spanish/);
});
