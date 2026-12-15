// Process-local OIDC fixture loaded only by Playwright's isolated Next server.
// Never contact Google or load real client credentials in an automated run.
import { createHash, generateKeyPairSync, sign } from "node:crypto";

const {
  AUTH_GOOGLE_ID: client,
  AUTH_GOOGLE_SECRET: secret,
  AUTH_URL: base,
} = process.env;
if (
  client !== "kine-e2e.invalid" ||
  !secret ||
  base !== "http://localhost:3100" ||
  !new URL(process.env.DATABASE_URL).pathname.endsWith("_test")
)
  throw Error("Only run the OIDC fixture in the isolated Playwright server");

const original = globalThis.fetch;
const issuer = "https://accounts.google.com";
const token = "https://oidc.invalid/token";
const json = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.href === issuer + "/.well-known/openid-configuration")
    return Response.json({
      issuer,
      token_endpoint: token,
      userinfo_endpoint: "https://oidc.invalid/userinfo",
      jwks_uri: "https://oidc.invalid/keys",
      id_token_signing_alg_values_supported: ["RS256"],
    });
  if (url.href === "https://oidc.invalid/keys")
    return Response.json({
      keys: [
        { ...publicKey.export({ format: "jwk" }), kid: "local", alg: "RS256" },
      ],
    });
  if (url.href === token) {
    const request = new Request(input, init);
    const body = new URLSearchParams(await request.text());
    const { sub, nonce, challenge, verified } = JSON.parse(
      Buffer.from(body.get("code"), "base64url"),
    );
    const proof = createHash("sha256")
      .update(body.get("code_verifier"))
      .digest("base64url");
    if (
      proof !== challenge ||
      body.get("redirect_uri") !== base + "/api/auth/callback/google" ||
      request.headers.get("authorization") !==
        "Basic " + btoa(client + ":" + secret)
    )
      return Response.json({ error: "invalid_grant" }, { status: 400 });
    const now = Math.floor(Date.now() / 1000);
    const claims = {
      sub,
      nonce,
      iss: issuer,
      aud: client,
      iat: now,
      exp: now + 60,
      name: "Minh",
      email: sub + "@test.invalid",
      email_verified: verified,
    };
    const unsigned = json({ alg: "RS256", kid: "local" }) + "." + json(claims);
    const signature = sign(
      "sha256",
      Buffer.from(unsigned),
      privateKey,
    ).toString("base64url");
    return Response.json({
      access_token: crypto.randomUUID(),
      token_type: "Bearer",
      id_token: unsigned + "." + signature,
      expires_in: 60,
    });
  }
  if (url.origin === issuer || url.hostname.endsWith(".googleapis.com"))
    throw Error("Unexpected external OAuth call");
  return original(input, init);
};
