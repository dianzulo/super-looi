import test from "node:test";
import assert from "node:assert/strict";
import { zh, en } from "../i18n/catalog.ts";
import { extraZh, extraEn } from "../i18n/extra-catalog.ts";
import { pluginsZh, pluginsEn } from "../i18n/plugins-catalog.ts";
import { runtimeZh, runtimeEn } from "../i18n/runtime-catalog.ts";
import { es, extraEs, pluginsEs, runtimeEs } from "../i18n/es-catalog.ts";
import {
  bindLocale,
  contentLocale,
  isAppLocale,
  resolveLocale,
  t,
  translateMessage,
} from "../i18n/index.ts";

const placeholders = (value: string) =>
  (value.match(/\{\{?\s*\w+\s*\}?\}/g) ?? []).sort();

test("Spanish catalogs cover every key with the same placeholders", () => {
  for (const [name, source, english, spanish] of [
    ["catalog", zh, en, es],
    ["extra", extraZh, extraEn, extraEs],
    ["plugins", pluginsZh, pluginsEn, pluginsEs],
    ["runtime", runtimeZh, runtimeEn, runtimeEs],
  ] as const) {
    for (const key of Object.keys(source)) {
      const value = (spanish as Record<string, string>)[key];
      assert.equal(typeof value, "string", `${name}.${key} missing in es`);
      assert.ok(value.length > 0 || (english as Record<string, string>)[key] === "", `${name}.${key} empty`);
      assert.deepEqual(
        placeholders(value),
        placeholders((english as Record<string, string>)[key]),
        `${name}.${key} placeholders`,
      );
    }
  }
});

test("es-CL locale resolves, translates, pluralises, and maps content to English", () => {
  assert.equal(resolveLocale("system", "es-CL"), "es-CL");
  assert.equal(resolveLocale("system", "es-419"), "es-CL");
  assert.equal(resolveLocale("system", "en-GB"), "en-US");
  assert.equal(resolveLocale("system", "zh-Hans-CN"), "zh-CN");
  assert.equal(resolveLocale("es-CL", "en-US"), "es-CL");
  assert.ok(isAppLocale("es-CL"));
  assert.ok(!isAppLocale("es"));
  assert.equal(contentLocale("es-CL"), "en-US");
  assert.equal(contentLocale("zh-CN"), "zh-CN");

  bindLocale(() => "es-CL");
  try {
    assert.equal(t("send"), "Enviar");
    assert.equal(t("language"), "Idioma");
    assert.equal(t("taskCount", { count: 1 }), "1 acción pasada y registro del agente");
    assert.equal(t("taskCount", { count: 3 }), "3 acciones pasadas y registros del agente");
    assert.equal(t("wheelVectorLive", { speed: 40, turn: -10 }), "Velocidad 40 · Giro -10");
    assert.equal(translateMessage("@looi:runtimeAnthropicOfficialApi"), "API oficial (Anthropic)");
    assert.equal(
      translateMessage('@looi:runtimeVoiceStageFailed|{"provider":"OpenAI","stage":"connect","detail":"503"}'),
      "Falló la voz de OpenAI (connect): 503",
    );
  } finally {
    bindLocale(() => "zh-CN");
  }
});
