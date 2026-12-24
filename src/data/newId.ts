/** `randomUUID` only exists on https and localhost, not on a phone visiting a LAN address. */
export const newId = (): string => crypto.randomUUID?.()
  ?? `${Date.now().toString(36)}-${Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) => n.toString(36)).join('')}`;
