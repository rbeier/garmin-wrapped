import { ZipService } from './zip.service';

describe('ZipService', () => {
  it('builds a valid ZIP archive with local headers, central directory, and EOCD', () => {
    const service = new ZipService();
    const encoder = new TextEncoder();
    const entries = [
      { filename: '01-intro.txt', data: encoder.encode('Hello Garmin 2026') },
      { filename: '02-recap.txt', data: encoder.encode('210 Activities') },
    ];

    const bytes = service.createZipBytes(entries);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    // First local header signature PK\x03\x04
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    // EOCD signature PK\x05\x06 at the end (22 bytes)
    expect(view.getUint32(bytes.length - 22, true)).toBe(0x06054b50);
    // Entry count in EOCD = 2
    expect(view.getUint16(bytes.length - 12, true)).toBe(2);

    const blob = service.createZipBlob(entries);
    expect(blob.type).toBe('application/zip');
    expect(blob.size).toBe(bytes.length);
  });
});
