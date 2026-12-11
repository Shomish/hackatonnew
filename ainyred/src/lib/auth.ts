"use client";

/**
 * Demo credential helpers.
 *
 * Passwords are derived with PBKDF2-SHA256 (120k iterations) using WebCrypto
 * before being stored. Sessions use a random token cookie. This is still a
 * browser-only demonstration: production authentication must run on Supabase
 * Auth (bcrypt/argon2 server-side, HttpOnly cookies, rate limiting, MFA).
 */

export const DEMO_PASSWORD = "Ainyred2026!";
export const PBKDF2_ITERATIONS = 120000;

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function base64ToBytes(value: string) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export function createSalt() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToBase64(bytes);
}

export async function hashPassword(password: string, saltBase64?: string) {
  if (!globalThis.crypto?.subtle) {
    throw new Error("WebCrypto no está disponible en este navegador.");
  }
  const salt = saltBase64 ?? createSalt();
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: base64ToBytes(salt),
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256"
    },
    key,
    256
  );
  return { salt, hash: bytesToBase64(new Uint8Array(derived)) };
}

export async function verifyPassword(password: string, salt: string, expectedHash: string) {
  const { hash } = await hashPassword(password, salt);
  if (hash.length !== expectedHash.length) return false;
  let mismatch = 0;
  for (let index = 0; index < hash.length; index += 1) {
    mismatch |= hash.charCodeAt(index) ^ expectedHash.charCodeAt(index);
  }
  return mismatch === 0;
}

export function createSessionToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return `ay_${bytesToBase64(bytes).replace(/[+/=]/g, "").slice(0, 32)}`;
}
