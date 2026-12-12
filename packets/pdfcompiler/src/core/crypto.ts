import { AuditEvent, EvidenceBundle } from '../types';

function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Computes a real SHA-256 hex digest using the Web Crypto API.
 */
export async function sha256Hex(input: Uint8Array | ArrayBuffer | string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API (subtle) is unavailable in this environment. Use HTTPS or localhost.');
  }

  let data: BufferSource;
  if (typeof input === 'string') {
    data = new TextEncoder().encode(input);
  } else if (input instanceof Uint8Array) {
    data = input.slice().buffer as ArrayBuffer;
  } else {
    data = input;
  }

  const digest = await subtle.digest('SHA-256', data);
  return bufferToHex(digest);
}

/**
 * Canonical serialization for deterministic event hashing.
 */
export function canonicalEventPayload(event: Omit<AuditEvent, 'eventHash'>): string {
  return JSON.stringify({
    id: event.id,
    type: event.type,
    timestamp: event.timestamp,
    actor: event.actor,
    ipAddress: event.ipAddress,
    userAgent: event.userAgent,
    documentHash: event.documentHash,
    previousEventHash: event.previousEventHash,
    detail: event.detail
  });
}

export async function computeEventHash(event: Omit<AuditEvent, 'eventHash'>): Promise<string> {
  return sha256Hex(canonicalEventPayload(event));
}

export async function generateEphemeralSigningKeyPair(): Promise<CryptoKeyPair | null> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return null;
  try {
    return await subtle.generateKey(
      { name: 'ECDSA', namedCurve: 'P-256' },
      true,
      ['sign', 'verify']
    );
  } catch {
    return null;
  }
}

export async function signPayloadWithEcdsa(
  keyPair: CryptoKeyPair,
  payload: string
): Promise<{ signatureBase64: string; publicKeyJwk: JsonWebKey }> {
  const data = new TextEncoder().encode(payload);
  const sig = await crypto.subtle.sign(
    { name: 'ECDSA', hash: { name: 'SHA-256' } },
    keyPair.privateKey,
    data
  );
  const publicKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  return {
    signatureBase64: bufferToBase64(sig),
    publicKeyJwk
  };
}

/**
 * Independently verifies the hash chain integrity of an exported EvidenceBundle.
 */
export async function verifyEvidenceBundle(bundle: EvidenceBundle): Promise<{
  valid: boolean;
  brokenEventIndex: number | null;
  reason?: string;
}> {
  if (!bundle || !Array.isArray(bundle.auditTrail) || bundle.auditTrail.length === 0) {
    return { valid: false, brokenEventIndex: 0, reason: 'Audit trail is empty or malformed.' };
  }

  let expectedPrevHash = '0'.repeat(64);
  for (let i = 0; i < bundle.auditTrail.length; i++) {
    const evt = bundle.auditTrail[i];
    if (evt.previousEventHash !== expectedPrevHash) {
      return {
        valid: false,
        brokenEventIndex: i,
        reason: `Broken previousEventHash link at event #${i + 1} (${evt.id}).`
      };
    }

    const recomputed = await computeEventHash({
      id: evt.id,
      type: evt.type,
      timestamp: evt.timestamp,
      actor: evt.actor,
      ipAddress: evt.ipAddress,
      userAgent: evt.userAgent,
      documentHash: evt.documentHash,
      previousEventHash: evt.previousEventHash,
      detail: evt.detail
    });

    if (recomputed !== evt.eventHash) {
      return {
        valid: false,
        brokenEventIndex: i,
        reason: `Hash mismatch at event #${i + 1} (${evt.id}). Payload was modified.`
      };
    }

    expectedPrevHash = evt.eventHash;
  }

  return { valid: true, brokenEventIndex: null };
}

export function generateEnvelopeId(): string {
  const randomBytes = new Uint8Array(8);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(randomBytes);
  } else {
    for (let i = 0; i < randomBytes.length; i++) {
      randomBytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(randomBytes).map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `ENV-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}
