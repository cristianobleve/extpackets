import { AuditEvent, AuditEventType } from '../types';
import { computeEventHash, generateEnvelopeId } from './crypto';

const GENESIS_HASH = '0'.repeat(64);

export class AuditTrail {
  public readonly envelopeId: string;
  public readonly createdAt: string;
  private events: AuditEvent[] = [];
  private ipAddress: string;
  private userAgent: string;
  private ipResolved = false;

  constructor(initialIp?: string) {
    this.envelopeId = generateEnvelopeId();
    this.createdAt = new Date().toISOString();
    this.ipAddress = initialIp || 'pending';
    this.userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown';
    if (initialIp) {
      this.ipResolved = true;
    }
  }

  public getIpAddress(): string {
    return this.ipAddress;
  }

  public getUserAgent(): string {
    return this.userAgent;
  }

  public setIpAddress(ip: string): void {
    this.ipAddress = ip;
    this.ipResolved = true;
  }

  public async resolveClientIp(endpoint?: string | null): Promise<string> {
    if (this.ipResolved || endpoint === null) {
      return this.ipAddress;
    }

    const url = endpoint || 'https://api.ipify.org?format=json';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    try {
      const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { ip?: string };
      if (data?.ip && typeof data.ip === 'string') {
        this.ipAddress = data.ip;
        this.ipResolved = true;
        return this.ipAddress;
      }
    } catch {
      this.ipAddress = 'client-unverified';
      this.ipResolved = true;
    } finally {
      clearTimeout(timer);
    }

    return this.ipAddress;
  }

  public async record(
    type: AuditEventType,
    actor: string,
    documentHash: string,
    detail: string
  ): Promise<AuditEvent> {
    const previousEventHash = this.events.length > 0
      ? this.events[this.events.length - 1].eventHash
      : GENESIS_HASH;

    const base: Omit<AuditEvent, 'eventHash'> = {
      id: `evt_${(this.events.length + 1).toString().padStart(3, '0')}`,
      type,
      timestamp: new Date().toISOString(),
      actor: actor || 'Anonymous Signer',
      ipAddress: this.ipAddress,
      userAgent: this.userAgent,
      documentHash,
      previousEventHash,
      detail
    };

    const eventHash = await computeEventHash(base);
    const fullEvent: AuditEvent = { ...base, eventHash };
    this.events.push(fullEvent);
    return fullEvent;
  }

  public getEvents(): AuditEvent[] {
    return this.events.map((e) => ({ ...e }));
  }

  public reset(initialIp?: string): void {
    this.events = [];
    if (initialIp) {
      this.ipAddress = initialIp;
      this.ipResolved = true;
    }
  }
}
