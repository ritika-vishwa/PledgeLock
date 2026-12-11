export function formatINR(value: number): string { return `₹${value.toLocaleString('en-IN')}`; }
export function formatTimestamp(value?: string): string { return value ? new Date(value).toLocaleString('en-IN') : '—'; }
export function shortHash(value?: string, length = 12): string { return value ? `${value.slice(0, length)}…${value.slice(-Math.min(8, length))}` : '—'; }
