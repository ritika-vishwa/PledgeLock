import { useEffect, useState } from 'react';
import { computeGenesisHashClient } from './browserHash';

export function useLiveHash(fields: Parameters<typeof computeGenesisHashClient>[0] | null): string { 
  const [hash, setHash] = useState('');
  useEffect(() => { if (!fields) { setHash(''); return; } void computeGenesisHashClient(fields).then(setHash); }, [fields?.receiptNumber, fields?.warehouseId, fields?.commodity, fields?.quantityMT]);
  return hash;
}
