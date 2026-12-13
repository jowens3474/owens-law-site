// Seals a verification record so it can sit in the public repository without
// being readable there. A fresh AES-256-GCM key encrypts the record, and that
// key is encrypted to the records public key (RSA-OAEP with SHA-256). Only the
// publisher's Mac holds the private key. scripts/growth/verify-records.mjs opens
// these files there; keep the two formats in step.
import { constants, createCipheriv, createDecipheriv, privateDecrypt, publicEncrypt, randomBytes } from "node:crypto";

export const SEAL_VERSION = 1;
export const SEAL_ALG = "RSA-OAEP-256/A256GCM";

export function seal(value, publicKeyPem) {
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  const wrapped = publicEncrypt({ key: publicKeyPem, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" }, key);
  return {
    v: SEAL_VERSION,
    alg: SEAL_ALG,
    key: wrapped.toString("base64"),
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    data: data.toString("base64"),
  };
}

export function open(sealed, privateKeyPem) {
  if (!sealed || sealed.v !== SEAL_VERSION || sealed.alg !== SEAL_ALG) throw new Error("unknown sealed record format");
  const key = privateDecrypt(
    { key: privateKeyPem, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" },
    Buffer.from(sealed.key, "base64"),
  );
  // authTagLength: refuse truncated tags, which Node otherwise accepts.
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(sealed.iv, "base64"), { authTagLength: 16 });
  decipher.setAuthTag(Buffer.from(sealed.tag, "base64"));
  const text = Buffer.concat([decipher.update(Buffer.from(sealed.data, "base64")), decipher.final()]).toString("utf8");
  return JSON.parse(text);
}
