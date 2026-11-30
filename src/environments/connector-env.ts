import type { ConnectorVerificationKey } from "../../shared/connector-authorization";
import type { ConnectorAuthorizationConfig } from "./connector-authorizations";

/** Deployment config for connector tickets. The private key is a Worker secret;
 * the local connector only receives the public verification key. */
interface ConnectorEnvConfig {
  origin: string;
  policyVersion: string;
  signingKey: { keyId: string; privateJwk: JsonWebKey };
  verificationKeys: readonly { keyId: string; publicJwk: JsonWebKey }[];
}

const cache = new Map<string, Promise<ConnectorAuthorizationConfig | undefined>>();

export async function connectorConfigFromEnv(value: string | undefined): Promise<ConnectorAuthorizationConfig | undefined> {
  if (value === undefined || value.trim() === "") return undefined;
  const cached = cache.get(value);
  if (cached) return cached;
  const pending = (async () => {
    let parsed: ConnectorEnvConfig;
    try { parsed = JSON.parse(value) as ConnectorEnvConfig; } catch { return undefined; }
    if (!parsed || typeof parsed.origin !== "string" || typeof parsed.policyVersion !== "string"
      || typeof parsed.signingKey?.keyId !== "string" || !parsed.signingKey.privateJwk
      || !Array.isArray(parsed.verificationKeys)) return undefined;
    try {
      const privateKey = await crypto.subtle.importKey("jwk", parsed.signingKey.privateJwk, { name: "Ed25519" }, false, ["sign"]);
      const verificationKeys: ConnectorVerificationKey[] = [];
      for (const key of parsed.verificationKeys) {
        if (typeof key?.keyId !== "string" || !key.publicJwk) return undefined;
        verificationKeys.push({
          keyId: key.keyId,
          publicKey: await crypto.subtle.importKey("jwk", key.publicJwk, { name: "Ed25519" }, false, ["verify"]),
        });
      }
      return { origin: parsed.origin, policyVersion: parsed.policyVersion, signingKey: { keyId: parsed.signingKey.keyId, privateKey }, verificationKeys };
    } catch { return undefined; }
  })();
  cache.set(value, pending);
  return pending;
}
