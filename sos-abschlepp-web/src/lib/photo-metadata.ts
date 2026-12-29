export interface ExtractedPhotoMeta {
  gpsLat?: number;
  gpsLng?: number;
  capturedAt?: string;
}

function parseExifDateString(raw: string): string | undefined {
  // Format: "YYYY:MM:DD HH:MM:SS"
  const m = raw.trim().match(/^(\d{4}):(\d{2}):(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/);
  if (!m) return undefined;
  const isoLocal = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`;
  const d = new Date(isoLocal);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

function readAscii(view: DataView, offset: number, length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    if (offset + i >= view.byteLength) break;
    const code = view.getUint8(offset + i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out;
}

function readRational(view: DataView, offset: number, little: boolean): number {
  if (offset + 8 > view.byteLength) return NaN;
  const num = view.getUint32(offset, little);
  const den = view.getUint32(offset + 4, little);
  return den === 0 ? NaN : num / den;
}

function readDms(view: DataView, offset: number, little: boolean): number {
  const deg = readRational(view, offset, little);
  const min = readRational(view, offset + 8, little);
  const sec = readRational(view, offset + 16, little);
  if (!Number.isFinite(deg) || !Number.isFinite(min) || !Number.isFinite(sec)) {
    return NaN;
  }
  return deg + min / 60 + sec / 3600;
}

export async function extractJpegExifMetadata(file: File): Promise<ExtractedPhotoMeta> {
  try {
    const slice = await file.slice(0, 128 * 1024).arrayBuffer();
    const view = new DataView(slice);
    if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) {
      return {};
    }

    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset, false);
      offset += 2;
      if (marker === 0xffe1) {
        const size = view.getUint16(offset, false);
        const exifHeader = readAscii(view, offset + 2, 4);
        if (exifHeader === "Exif") {
          const tiffStart = offset + 8;
          if (tiffStart + 8 > view.byteLength) break;
          const endian = readAscii(view, tiffStart, 2);
          const little = endian === "II";
          const firstIfdRel = view.getUint32(tiffStart + 4, little);
          const ifd0 = tiffStart + firstIfdRel;

          let exifIfdOffset: number | null = null;
          let gpsIfdOffset: number | null = null;
          let dateStr: string | undefined;

          if (ifd0 + 2 <= view.byteLength) {
            const entries = view.getUint16(ifd0, little);
            for (let i = 0; i < entries; i++) {
              const e = ifd0 + 2 + i * 12;
              if (e + 12 > view.byteLength) break;
              const tag = view.getUint16(e, little);
              const count = view.getUint32(e + 4, little);
              const valOrOff = view.getUint32(e + 8, little);
              if (tag === 0x8769) exifIfdOffset = tiffStart + valOrOff;
              if (tag === 0x8825) gpsIfdOffset = tiffStart + valOrOff;
              if (tag === 0x0132 && count > 4 && !dateStr) {
                dateStr = parseExifDateString(
                  readAscii(view, tiffStart + valOrOff, count)
                );
              }
            }
          }

          if (exifIfdOffset && exifIfdOffset + 2 <= view.byteLength) {
            const entries = view.getUint16(exifIfdOffset, little);
            for (let i = 0; i < entries; i++) {
              const e = exifIfdOffset + 2 + i * 12;
              if (e + 12 > view.byteLength) break;
              const tag = view.getUint16(e, little);
              const count = view.getUint32(e + 4, little);
              const valOrOff = view.getUint32(e + 8, little);
              if (tag === 0x9003 && count > 4) {
                const parsed = parseExifDateString(
                  readAscii(view, tiffStart + valOrOff, count)
                );
                if (parsed) dateStr = parsed;
              }
            }
          }

          let latRef = "N";
          let lngRef = "E";
          let lat = NaN;
          let lng = NaN;

          if (gpsIfdOffset && gpsIfdOffset + 2 <= view.byteLength) {
            const entries = view.getUint16(gpsIfdOffset, little);
            for (let i = 0; i < entries; i++) {
              const e = gpsIfdOffset + 2 + i * 12;
              if (e + 12 > view.byteLength) break;
              const tag = view.getUint16(e, little);
              const valOrOff = view.getUint32(e + 8, little);
              if (tag === 1) {
                latRef = String.fromCharCode(view.getUint8(e + 8));
              } else if (tag === 2) {
                lat = readDms(view, tiffStart + valOrOff, little);
              } else if (tag === 3) {
                lngRef = String.fromCharCode(view.getUint8(e + 8));
              } else if (tag === 4) {
                lng = readDms(view, tiffStart + valOrOff, little);
              }
            }
          }

          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            if (latRef === "S") lat = -lat;
            if (lngRef === "W") lng = -lng;
            return { gpsLat: lat, gpsLng: lng, capturedAt: dateStr };
          }
          return { capturedAt: dateStr };
        }
        offset += size;
      } else if ((marker & 0xff00) !== 0xff00) {
        break;
      } else {
        if (offset + 2 > view.byteLength) break;
        const size = view.getUint16(offset, false);
        offset += size;
      }
    }
  } catch {
    return {};
  }
  return {};
}
