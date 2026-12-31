import assert from "node:assert/strict";
import { test } from "node:test";

import { CLASSIC_HOME, type ProfileHome } from "./profile-home";
import { entriesSetInArrange, ownDesignParts, themeOf } from "./own-design";

test("a theme's own colors aren't called the writer's", () => {
  const zine = themeOf("zine");
  const design = {
    profile_theme: "zine",
    profile_background_color: zine.vars["--profile-bg"].toUpperCase(),
    profile_accent_color: zine.vars["--profile-accent"],
    profile_foreground_color: zine.vars["--profile-foreground"],
    profile_css: ".x { color: red }",
    profile_home: { ...CLASSIC_HOME, look: "fresh", pattern: "lines" } as ProfileHome,
  };
  assert.deepEqual(ownDesignParts(design, true), [`${zine.name} theme`, "Lines wallpaper", "custom CSS"]);
  assert.deepEqual(ownDesignParts({ ...design, profile_accent_color: "#123456" }, true)[1], "your own colors");
});

test("what only shows with Plus isn't listed without it", () => {
  const design = { profile_theme: null, profile_background_color: "#123456", profile_background_url: "/x", profile_effect: "snow", profile_css: "a{}", profile_font: "courier" };
  assert.deepEqual(ownDesignParts(design, false), [`${themeOf(null).name} theme`]);
  assert.equal(ownDesignParts(design, true).length, 6);
});

test("an unknown theme is the default one", () => {
  assert.equal(themeOf("no-such-theme").id, "default");
});

test("Arrange's own setting for the entries is noticed", () => {
  assert.deepEqual(entriesSetInArrange(CLASSIC_HOME), { display: false, limit: null });
  const home = structuredClone(CLASSIC_HOME);
  home.sections[3].columns[0].blocks[0].config = { display: "full", limit: 3 };
  assert.deepEqual(entriesSetInArrange(home), { display: true, limit: 3 });
  assert.deepEqual(entriesSetInArrange(null), { display: false, limit: null });
});
