/**
 * Minimal Flagsmith Management API client: read and toggle one flag in one environment.
 *
 * Only on/off is written, never a flag's value, because toggling `enabled` is the documented, stable part
 * of the API. That is why shipping a winner uses one boolean "ship" flag per variant instead of
 * rewriting a value.
 *
 * Classic environments: PATCH /environments/{key}/featurestates/{id}/ { enabled }.
 * Environments with feature versioning v2: a new version is created and published with the change.
 * Server-side only: the API key can change every flag in the organisation.
 */

export type FeatureState = {
  id: number;
  feature: number;
  enabled: boolean;
  value: string | number | boolean | null;
};

type RawFeatureState = {
  id: number;
  feature: number;
  enabled: boolean;
  feature_state_value: string | number | boolean | null;
  identity: unknown;
  feature_segment: unknown;
};

export class FlagsmithAdmin {
  private readonly base: string;

  constructor(
    private readonly apiKey: string,
    /** The environment's key: the same one the client SDK uses. */
    private readonly environmentKey: string,
    apiUrl = "https://api.flagsmith.com/api/v1/",
  ) {
    this.base = apiUrl.endsWith("/") ? apiUrl : `${apiUrl}/`;
  }

  get configured(): boolean {
    return Boolean(this.apiKey && this.environmentKey);
  }

  private async call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const auth = this.apiKey.includes(" ") ? this.apiKey : `Api-Key ${this.apiKey}`;
    const res = await fetch(`${this.base}${path}`, {
      ...init,
      headers: { Authorization: auth, "Content-Type": "application/json", Accept: "application/json", ...init.headers },
      cache: "no-store",
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`Flagsmith ${init.method ?? "GET"} ${path} → ${res.status}: ${text.slice(0, 300)}`);
    return (text ? JSON.parse(text) : null) as T;
  }

  /** The environment default for a flag (not an identity or segment override). */
  async getFeatureState(featureName: string): Promise<FeatureState> {
    const env = encodeURIComponent(this.environmentKey);
    const page = await this.call<{ results: RawFeatureState[] }>(
      `environments/${env}/featurestates/?feature_name=${encodeURIComponent(featureName)}`,
    );
    const raw = page.results.find((s) => !s.identity && !s.feature_segment);
    if (!raw) throw new Error(`Flag "${featureName}" not found in this environment. Create it in Flagsmith first.`);
    return { id: raw.id, feature: raw.feature, enabled: raw.enabled, value: raw.feature_state_value };
  }

  /** Turn a flag on or off. Returns the state it had before. */
  async setEnabled(featureName: string, enabled: boolean): Promise<{ before: boolean; after: boolean }> {
    const state = await this.getFeatureState(featureName);
    if (state.enabled === enabled) return { before: enabled, after: enabled };

    const env = encodeURIComponent(this.environmentKey);
    const environment = await this.call<{ id: number; use_v2_feature_versioning?: boolean }>(`environments/${env}/`);

    if (environment.use_v2_feature_versioning) {
      await this.call(`environments/${environment.id}/features/${state.feature}/versions/`, {
        method: "POST",
        body: JSON.stringify({
          publish_immediately: true,
          description: `${enabled ? "Enable" : "Disable"} ${featureName} (Experiment Receipts)`,
          feature_states_to_update: [
            { feature_segment: null, enabled, feature_state_value: toWritableValue(state.value) },
          ],
        }),
      });
    } else {
      await this.call(`environments/${env}/featurestates/${state.id}/`, {
        method: "PATCH",
        body: JSON.stringify({ enabled, feature: state.feature }),
      });
    }
    return { before: state.enabled, after: enabled };
  }
}

/** Reads return plain values; writes take a typed object. Keep the value as it is. */
function toWritableValue(value: FeatureState["value"]) {
  if (typeof value === "boolean") return { type: "bool", boolean_value: value };
  if (typeof value === "number") return { type: "int", integer_value: value };
  return { type: "unicode", string_value: value ?? "" };
}
