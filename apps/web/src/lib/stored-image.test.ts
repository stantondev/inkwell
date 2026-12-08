// Deleted pictures must stop being served (npm run test:images -w apps/web).
import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchStoredImage } from "./stored-image";

// The API, with Next's data cache in front of `force-cache` requests: a 200 is
// kept and answered from then on, whatever the API says later.
function setup() {
  const api = { exists: true, up: true, sent: 0 };
  const kept = new Map<string, string>();

  const fetcher = async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    const copy = kept.get(url);
    if (init?.cache === "force-cache" && copy) return new Response(copy);
    if (!api.up) return new Response(null, { status: 503 });
    if (!api.exists) return new Response("{}", { status: 404 });
    const id = url.split("/").pop();
    if (new Headers(init?.headers).get("if-none-match") === `"${id}"`) return new Response(null, { status: 304 });
    api.sent += 1;
    if (init?.cache === "force-cache") kept.set(url, "picture");
    return new Response("picture");
  };

  return { api, get: () => fetchStoredImage("abc", fetcher) };
}

test("a picture that exists is sent by the API once, then from our copy", async () => {
  const { api, get } = setup();
  for (let i = 0; i < 3; i++) assert.equal(await (await get()).text(), "picture");
  assert.equal(api.sent, 1);
});

test("a deleted picture is gone at once, even with a copy kept", async () => {
  const { api, get } = setup();
  assert.equal((await get()).status, 200);
  api.exists = false;
  assert.equal((await get()).status, 404);
});

test("if the API can't say, the kept copy isn't served", async () => {
  const { api, get } = setup();
  await get();
  api.up = false;
  assert.equal((await get()).status, 503);
  api.up = true;
  assert.equal((await get()).status, 200);
});
