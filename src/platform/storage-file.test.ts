import { describe, expect, it } from 'vitest';
import { createDoc } from '@/model/factory';
import { SIZE_PRESETS } from '@/model/presets';
import { exportAtelierFile, parseAtelierFile } from './fileIO';

describe('Atelier File Packaging & Storage', () => {
  it('exports and parses .atelier ZIP files cleanly', async () => {
    const doc = createDoc(SIZE_PRESETS[0]!);
    doc.title = 'Test Export Design';

    const blob = await exportAtelierFile(doc);
    expect(blob.type).toBe('application/x-atelier');
    expect(blob.size).toBeGreaterThan(0);

    const file = new File([blob], 'design.atelier', { type: 'application/x-atelier' });
    const imported = await parseAtelierFile(file);

    expect(imported.id).toBe(doc.id);
    expect(imported.title).toBe('Test Export Design');
    expect(imported.pages).toHaveLength(1);
  });
});
