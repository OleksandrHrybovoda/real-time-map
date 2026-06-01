export type Timestamp = number & { readonly __brand: 'Timestamp' };

export const asTimestamp = (ms: number): Timestamp => ms as Timestamp;
