import { Injectable } from '@angular/core';

export interface ZipEntry {
  filename: string;
  data: Uint8Array;
}

/**
 * Lightweight standard ZIP (STORE / method 0) builder for already-compressed
 * binary assets such as PNG images. Zero external dependencies.
 */
@Injectable({
  providedIn: 'root',
})
export class ZipService {
  private readonly crcTable = this.buildCrcTable();

  createZipBlob(entries: ZipEntry[]): Blob {
    const bytes = this.createZipBytes(entries);
    return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/zip' });
  }

  createZipBytes(entries: ZipEntry[]): Uint8Array {
    const encoder = new TextEncoder();
    const localParts: Uint8Array[] = [];
    const centralParts: Uint8Array[] = [];
    let offset = 0;

    const now = new Date();
    const dosTime =
      ((now.getHours() & 0x1f) << 11) |
      ((now.getMinutes() & 0x3f) << 5) |
      ((now.getSeconds() >> 1) & 0x1f);
    const dosDate =
      (((Math.max(now.getFullYear(), 1980) - 1980) & 0x7f) << 9) |
      (((now.getMonth() + 1) & 0x0f) << 5) |
      (now.getDate() & 0x1f);

    for (const entry of entries) {
      const nameBytes = encoder.encode(entry.filename);
      const data = entry.data;
      const crc = this.crc32(data);

      // Local file header (30 bytes + filename)
      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lhView = new DataView(localHeader.buffer);
      lhView.setUint32(0, 0x04034b50, true); // signature
      lhView.setUint16(4, 20, true); // version needed (2.0)
      lhView.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lhView.setUint16(8, 0, true); // compression method: STORE
      lhView.setUint16(10, dosTime, true);
      lhView.setUint16(12, dosDate, true);
      lhView.setUint32(14, crc, true);
      lhView.setUint32(18, data.length, true); // compressed size
      lhView.setUint32(22, data.length, true); // uncompressed size
      lhView.setUint16(26, nameBytes.length, true);
      lhView.setUint16(28, 0, true); // extra field length
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, data);

      // Central directory header (46 bytes + filename)
      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const chView = new DataView(centralHeader.buffer);
      chView.setUint32(0, 0x02014b50, true); // signature
      chView.setUint16(4, 20, true); // version made by
      chView.setUint16(6, 20, true); // version needed
      chView.setUint16(8, 0x0800, true); // UTF-8 filename flag
      chView.setUint16(10, 0, true); // compression method: STORE
      chView.setUint16(12, dosTime, true);
      chView.setUint16(14, dosDate, true);
      chView.setUint32(16, crc, true);
      chView.setUint32(20, data.length, true);
      chView.setUint32(24, data.length, true);
      chView.setUint16(28, nameBytes.length, true);
      chView.setUint16(30, 0, true); // extra length
      chView.setUint16(32, 0, true); // comment length
      chView.setUint16(34, 0, true); // disk number start
      chView.setUint16(36, 0, true); // internal file attrs
      chView.setUint32(38, 0, true); // external file attrs
      chView.setUint32(42, offset, true); // relative offset of local header
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + data.length;
    }

    const centralDirSize = centralParts.reduce((sum, part) => sum + part.length, 0);

    // End of central directory record (22 bytes)
    const eocd = new Uint8Array(22);
    const eocdView = new DataView(eocd.buffer);
    eocdView.setUint32(0, 0x06054b50, true); // signature
    eocdView.setUint16(4, 0, true); // disk number
    eocdView.setUint16(6, 0, true); // central dir start disk
    eocdView.setUint16(8, entries.length, true);
    eocdView.setUint16(10, entries.length, true);
    eocdView.setUint32(12, centralDirSize, true);
    eocdView.setUint32(16, offset, true);
    eocdView.setUint16(20, 0, true); // comment length

    const allParts = [...localParts, ...centralParts, eocd];
    const totalLength = allParts.reduce((sum, part) => sum + part.length, 0);
    const output = new Uint8Array(totalLength);
    let cursor = 0;
    for (const part of allParts) {
      output.set(part, cursor);
      cursor += part.length;
    }

    return output;
  }

  private buildCrcTable(): Uint32Array {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      table[n] = c >>> 0;
    }
    return table;
  }

  private crc32(data: Uint8Array): number {
    let crc = 0xffffffff;
    for (let i = 0; i < data.length; i++) {
      crc = this.crcTable[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
}
