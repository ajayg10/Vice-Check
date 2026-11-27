import { afterEach, describe, expect, it, vi } from "vitest";
import { FlagsmithAdmin } from "@/receipts/flagsmith-admin";

type Call = { url: string; method: string; body?: unknown; auth?: string };

function mockFlagsmith(opts: { v2: boolean; enabled: boolean }) {
  const calls: Call[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const headers = init.headers as Record<string, string>;
    calls.push({ url, method: init.method ?? "GET", body: init.body ? JSON.parse(String(init.body)) : undefined, auth: headers.Authorization });
    let json: unknown = {};
    if (url.includes("/featurestates/?feature_name=")) {
      json = {
        results: [
          { id: 99, feature: 7, enabled: true, feature_state_value: null, identity: 5, feature_segment: null },
          { id: 11, feature: 7, enabled: opts.enabled, feature_state_value: null, identity: null, feature_segment: null },
        ],
      };
    } else if (/environments\/env-key\/$/.test(url)) {
      json = { id: 42, use_v2_feature_versioning: opts.v2 };
    }
    return new Response(JSON.stringify(json), { status: 200 });
  });
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("FlagsmithAdmin", () => {
  it("reads the environment default, not an identity override", async () => {
    mockFlagsmith({ v2: false, enabled: false });
    const state = await new FlagsmithAdmin("key", "env-key").getFeatureState("kill");
    expect(state).toMatchObject({ id: 11, enabled: false });
  });

  it("toggles with PATCH on classic environments and sends the Api-Key header", async () => {
    const calls = mockFlagsmith({ v2: false, enabled: false });
    const res = await new FlagsmithAdmin("abc", "env-key").setEnabled("kill", true);
    expect(res).toEqual({ before: false, after: true });
    const patch = calls.find((c) => c.method === "PATCH");
    expect(patch?.url).toBe("https://api.flagsmith.com/api/v1/environments/env-key/featurestates/11/");
    expect(patch?.body).toEqual({ enabled: true, feature: 7 });
    expect(patch?.auth).toBe("Api-Key abc");
  });

  it("publishes a new version on feature-versioning v2 environments", async () => {
    const calls = mockFlagsmith({ v2: true, enabled: false });
    await new FlagsmithAdmin("abc", "env-key").setEnabled("kill", true);
    const post = calls.find((c) => c.method === "POST");
    expect(post?.url).toBe("https://api.flagsmith.com/api/v1/environments/42/features/7/versions/");
    expect(post?.body).toMatchObject({ publish_immediately: true, feature_states_to_update: [{ feature_segment: null, enabled: true }] });
  });

  it("does nothing when the flag is already in the wanted state", async () => {
    const calls = mockFlagsmith({ v2: false, enabled: true });
    await new FlagsmithAdmin("abc", "env-key").setEnabled("kill", true);
    expect(calls.filter((c) => c.method !== "GET")).toHaveLength(0);
  });
});
