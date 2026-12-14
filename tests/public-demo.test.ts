import assert from "node:assert/strict";
import test from "node:test";
import { POST as chat } from "../src/app/api/chat/route";
import { POST as infer } from "../src/app/api/playbook/infer-persona/route";
import { POST as roadmap } from "../src/app/api/playbook/roadmap/route";

function request(data: unknown) {
  return new Request("http://localhost/", { method: "POST", body: JSON.stringify(data) });
}

const persona = {
  stage: "Starting", sector: "Technology", region: "Utah",
  communities: [], goal: "Just exploring", revenue: "",
};

test("a configured Anthropic key alone cannot run chat, inference, or roadmap generation", async (t) => {
  const env = process.env;
  process.env = {
    ...env, ENABLE_LIVE_CLAUDE: "", ANTHROPIC_API_KEY: "unused-test-key",
    NEXT_PUBLIC_SUPABASE_URL: "https://catalog.invalid", SUPABASE_SERVICE_ROLE_KEY: "test",
  };
  t.after(() => { process.env = env; });
  let cached = false;
  const requests: string[] = [];
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    requests.push(url.host + url.pathname);
    if (url.host !== "catalog.invalid") throw new Error("Unexpected network request");
    return Response.json(cached ? [{ body_json: { summary: "Saved plan", plan: [] } }] : []);
  });

  for (const response of [
    await chat(request({ messages: [{ role: "user", parts: [{ type: "text", text: "Utah grants" }] }] })),
    await infer(request({ text: "A Utah business" })),
    await roadmap(request({ persona })),
  ]) {
    assert.equal(response.status, 403);
    assert.match((await response.json()).error, /API key/);
  }

  cached = true;
  const saved = await roadmap(request({ persona }));
  assert.equal(saved.status, 200);
  const plan = await saved.json();
  assert.equal(plan.fromCache, true);
  assert.equal(plan.summary, "Saved plan");
  assert.deepEqual(requests, Array(2).fill("catalog.invalid/rest/v1/playbook_roadmap"));
});
