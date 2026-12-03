export function createId(): string {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.randomUUID) {
    throw new Error('crypto.randomUUID is unavailable in this runtime.');
  }
  return cryptoApi.randomUUID();
}
