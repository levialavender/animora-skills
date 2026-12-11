/**
 * Levia Bypass — Local MP4 Quality + FPS Bypass Engine
 * Built by 7levia (@7levia on tiktok)
 *
 * Pure zero-dependency ISO BMFF MP4 processor for Node.js (v18+).
 * Preserves video stream, earlier audio, timing, and source sample rate.
 */

const textEncoder = new TextEncoder();

const CONTAINER_BOXES = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf']);
const UNSUPPORTED_BOXES = new Set([
  'mvex', 'pssh', 'senc', 'saio', 'saiz', 'iloc', 'encv', 'enca', 'tenc', 'sinf',
]);
const AAC_SAMPLE_RATES = [
  96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350,
];
const CMT_ATOM = Uint8Array.of(0xa9, 0x63, 0x6d, 0x74);
const TEAM_CREDIT = '@7levia on tiktok';

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function fourccToBytes(type) {
  if (type instanceof Uint8Array) return type.subarray(0, 4);
  const out = new Uint8Array(4);
  const str = String(type);
  for (let i = 0; i < 4; i++) {
    out[i] = i < str.length ? str.charCodeAt(i) & 0xff : 0x20;
  }
  return out;
}

function readU32(bytes, offset) {
  return new DataView(bytes.buffer, bytes.byteOffset + offset, 4).getUint32(0, false);
}

function readU64(bytes, offset) {
  return new DataView(bytes.buffer, bytes.byteOffset + offset, 8).getBigUint64(0, false);
}

function writeU32(value) {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value >>> 0, false);
  return out;
}

function writeU64(value) {
  const out = new Uint8Array(8);
  new DataView(out.buffer).setBigUint64(0, BigInt(value), false);
  return out;
}

function concatBytes(...chunks) {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  return out;
}

function u32List(...values) {
  return concatBytes(...values.map(writeU32));
}

function readFourCC(bytes, offset) {
  return String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3],
  );
}

function makeBox(type, payload) {
  return concatBytes(writeU32(payload.length + 8), fourccToBytes(type), payload);
}

function parseBoxHeader(bytes, maxSize) {
  assert(bytes.length >= 8, 'Truncated MP4 box header.');
  const size32 = readU32(bytes, 0);
  const headerLen = size32 === 1 ? 16 : 8;
  assert(bytes.length >= headerLen, 'Truncated extended MP4 box header.');
  const size = size32 === 1 ? Number(readU64(bytes, 8)) : size32 || maxSize;
  assert(
    Number.isSafeInteger(size) && size >= headerLen && size <= maxSize,
    'Invalid MP4 box size.',
  );
  return {
    name: readFourCC(bytes, 4),
    width: headerLen,
    size,
    zero: size32 === 0,
  };
}

function parseBoxTree(bytes, depth = 0, containerSet = CONTAINER_BOXES) {
  assert(depth < 16, 'Excessive MP4 box nesting.');
  const nodes = [];
  for (let offset = 0; offset < bytes.length;) {
    const hdr = parseBoxHeader(bytes.subarray(offset), bytes.length - offset);
    const raw = bytes.subarray(offset, offset + hdr.size);
    const data = raw.subarray(hdr.width);
    nodes.push({
      name: hdr.name,
      data,
      raw,
      children: containerSet.has(hdr.name) ? parseBoxTree(data, depth + 1, containerSet) : null,
    });
    offset += hdr.size;
  }
  return nodes;
}

function serializeBox(node) {
  if (node.children) {
    return makeBox(node.name, concatBytes(...node.children.map(serializeBox)));
  }
  return node.raw || makeBox(node.name, node.data);
}

function replaceBoxData(node, data) {
  node.data = data;
  node.raw = null;
}

function findChild(node, name) {
  return node.children?.find((c) => c.name === name);
}

function requireOneChild(node, name) {
  const matches = node.children?.filter((c) => c.name === name) ?? [];
  assert(matches.length === 1, `Expected exactly one '${name}' box.`);
  return matches[0];
}

function readDescriptor(bytes, offset) {
  assert(offset < bytes.length, 'Missing AAC ESDS descriptor.');
  const tag = bytes[offset++];
  let length = 0;
  for (let i = 0; i < 4; i++) {
    assert(offset < bytes.length, 'Truncated AAC ESDS descriptor.');
    const byte = bytes[offset++];
    length = length * 128 + (byte & 0x7f);
    if (!(byte & 0x80)) {
      assert(offset + length <= bytes.length, 'Invalid AAC ESDS descriptor length.');
      return { tag, start: offset, end: offset + length };
    }
  }
  throw new Error('Unsupported AAC ESDS descriptor encoding.');
}

function readTableCount(box, entryWidth) {
  assert(box.data.length >= 8 && readU32(box.data, 0) === 0, `Invalid '${box.name}' table.`);
  const count = readU32(box.data, 4);
  assert(box.data.length === 8 + count * entryWidth && count <= 5_000_000, `Invalid '${box.name}' entry count.`);
  return count;
}

function readOffsetEntry(bytes, offset, width) {
  return width === 8 ? Number(readU64(bytes, offset)) : readU32(bytes, offset);
}

/**
 * Builds the 15-byte ISO/IEC 14496-3 AAC-LC in-band two-LFE PCE frame.
 */
export function buildAudioFrame(sampleRateIndex) {
  let bits = '';
  const push = (val, width) => {
    bits += val.toString(2).padStart(width, '0');
  };

  const pceFields = [
    [5, 3],
    [0, 4],
    [1, 2],
    [sampleRateIndex, 4],
    [0, 4],
    [0, 4],
    [0, 4],
    [2, 2],
    [0, 3],
    [0, 4],
    [0, 1],
    [0, 1],
    [0, 1],
    [2, 4],
    [5, 4],
  ];
  for (const [val, width] of pceFields) push(val, width);
  bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0');
  push(0, 8);

  for (const tag of [2, 5]) {
    push(3, 3);
    push(tag, 4);
    push(0, 8);
    push(0, 11);
    push(0, 3);
  }

  push(7, 3);
  bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0');

  return Uint8Array.from(bits.match(/.{8}/g), (byte) => parseInt(byte, 2));
}

function readSampleSizes(stbl) {
  const stsz = findChild(stbl, 'stsz');
  const stz2 = findChild(stbl, 'stz2');
  assert(Boolean(stsz) !== Boolean(stz2), 'Expected one audio sample size table (stsz or stz2).');
  const box = stsz || stz2;
  const data = box.data;
  assert(data.length >= 12 && data[0] === 0, 'Invalid audio sample size table.');
  const sampleCount = readU32(data, 8);
  assert(sampleCount > 4 && sampleCount <= 5_000_000, 'Audio track must contain more than 4 samples.');

  let values;
  if (box.name === 'stsz') {
    const fixedSize = readU32(data, 4);
    assert(data.length === 12 + (fixedSize ? 0 : sampleCount * 4), 'Invalid stsz table length.');
    values = Array.from({ length: sampleCount }, (_, i) => fixedSize || readU32(data, 12 + i * 4));
  } else {
    const fieldSize = data[7];
    assert([4, 8, 16].includes(fieldSize) && data.length === 12 + Math.ceil((sampleCount * fieldSize) / 8), 'Invalid stz2 table length.');
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    values = Array.from({ length: sampleCount }, (_, i) => {
      if (fieldSize === 4) return (data[12 + (i >> 1)] >> (i % 2 ? 0 : 4)) & 0x0f;
      if (fieldSize === 8) return data[12 + i];
      return view.getUint16(12 + i * 2, false);
    });
  }
  assert(values.every(Boolean), 'Audio track contains a zero-sized sample.');
  return { box, values };
}

function readAudioChunks(stbl, sampleSizes, mdatBoxes) {
  const stco = findChild(stbl, 'stco');
  const co64 = findChild(stbl, 'co64');
  assert(Boolean(stco) !== Boolean(co64), 'Expected one chunk offset table (stco or co64).');
  const offsetsBox = stco || co64;
  const offsetWidth = offsetsBox.name === 'stco' ? 4 : 8;
  const chunkCount = readTableCount(offsetsBox, offsetWidth);

  const stsc = requireOneChild(stbl, 'stsc');
  const stscCount = readTableCount(stsc, 12);
  const runs = Array.from({ length: stscCount }, (_, i) => [
    readU32(stsc.data, 8 + i * 12),
    readU32(stsc.data, 12 + i * 12),
    readU32(stsc.data, 16 + i * 12),
  ]);

  assert(
    chunkCount > 0 &&
      runs.length > 0 &&
      runs[0][0] === 1 &&
      runs.at(-1)[0] <= chunkCount &&
      runs.every(([firstChunk, samplesPerChunk, sdi], idx) =>
        samplesPerChunk > 0 && sdi === 1 && (!idx || firstChunk > runs[idx - 1][0]),
      ),
    'Unsupported MP4 sample-to-chunk layout.',
  );

  let runIdx = 0;
  let sampleIdx = 0;
  const chunks = [];
  for (let c = 0; c < chunkCount; c++) {
    if (runIdx + 1 < runs.length && runs[runIdx + 1][0] <= c + 1) runIdx++;
    const count = runs[runIdx][1];
    const offset = readOffsetEntry(offsetsBox.data, 8 + c * offsetWidth, offsetWidth);
    assert(sampleIdx + count <= sampleSizes.length, 'Audio chunk exceeds sample count.');
    let length = 0;
    for (let s = 0; s < count; s++) length += sampleSizes[sampleIdx + s];
    assert(
      mdatBoxes.some((m) => offset >= m.at + m.width && offset + length <= m.at + m.size),
      'Audio chunk points outside mdat bounds.',
    );
    chunks.push({ offset, first: sampleIdx, count, length });
    sampleIdx += count;
  }
  assert(sampleIdx === sampleSizes.length, 'Audio chunks do not cover all samples.');
  return { offsets: offsetsBox, sc: stsc, list: chunks };
}

function readAacConfig(stbl) {
  const stsd = requireOneChild(stbl, 'stsd').data;
  assert(stsd.length >= 44 && readU32(stsd, 0) === 0 && readU32(stsd, 4) === 1, 'Expected a single AAC audio description.');
  const entry = stsd.subarray(8);
  assert(readU32(entry, 0) === entry.length && readFourCC(entry, 4) === 'mp4a', 'Audio must be unencrypted AAC (mp4a).');

  const version = (entry[16] << 8) | entry[17];
  assert(version === 0 || version === 1, 'Unsupported mp4a sample entry version.');
  const channels = (entry[24] << 8) | entry[25];
  assert(channels === 1 || channels === 2, 'Audio must be mono or stereo AAC-LC.');

  const childStart = version === 1 ? 52 : 36;
  assert(entry.length > childStart, 'Truncated mp4a sample entry.');
  const entryChildren = parseBoxTree(entry.subarray(childStart), 0, new Set());
  assert(!entryChildren.some((c) => c.name === 'sinf'), 'Encrypted AAC audio is not supported.');

  let esdsBoxes = entryChildren.filter((c) => c.name === 'esds');
  if (esdsBoxes.length === 0) {
    const wave = entryChildren.find((c) => c.name === 'wave');
    if (wave) {
      const waveChildren = parseBoxTree(wave.data, 0, new Set());
      esdsBoxes = waveChildren.filter((c) => c.name === 'esds');
    }
  }
  assert(esdsBoxes.length === 1 && readU32(esdsBoxes[0].data, 0) === 0, 'Expected one valid esds box.');

  const esds = esdsBoxes[0].data;
  const esDesc = readDescriptor(esds, 4);
  assert(esDesc.tag === 3 && esds[esDesc.start + 2] === 0, 'Unsupported ES descriptor flags.');

  const configs = [];
  for (let pos = esDesc.start + 3; pos < esDesc.end;) {
    const d = readDescriptor(esds.subarray(0, esDesc.end), pos);
    if (d.tag === 4) {
      assert(d.end - d.start >= 13 && esds[d.start] === 0x40, 'Audio stream must be MPEG-4 AAC.');
      for (let sub = d.start + 13; sub < d.end;) {
        const subDesc = readDescriptor(esds.subarray(0, d.end), sub);
        if (subDesc.tag === 5) configs.push(esds.subarray(subDesc.start, subDesc.end));
        sub = subDesc.end;
      }
    }
    pos = d.end;
  }

  assert(configs.length === 1, 'Missing AAC AudioSpecificConfig.');
  const asc = configs[0];
  const sampleRateIndex = ((asc[0] & 0x07) << 1) | (asc[1] >> 7);
  const aot = asc[0] >> 3;
  const chanCfg = (asc[1] >> 3) & 0x0f;
  assert(
    asc.length >= 2 && aot === 2 && AAC_SAMPLE_RATES[sampleRateIndex] && (chanCfg === 1 || chanCfg === 2) && !(asc[1] & 0x07),
    'Audio must be standard AAC-LC mono or stereo.',
  );

  const extraBits = Array.from(asc.subarray(2), (b) => b.toString(2).padStart(8, '0')).join('');
  assert(
    !extraBits.includes('1') || /^01010110111001010*$/.test(extraBits),
    'HE-AAC / SBR extensions are not supported.',
  );

  return {
    sampleRateIndex,
    sampleRate: AAC_SAMPLE_RATES[sampleRateIndex],
    channels: chanCfg,
  };
}

function tryParseFlatBoxes(bytes) {
  if (!bytes || bytes.length === 0) return [];
  try {
    return parseBoxTree(bytes, 0, new Set());
  } catch {
    return null;
  }
}

function makeCreditAtom() {
  const utf8 = textEncoder.encode(TEAM_CREDIT);
  const dataPayload = concatBytes(u32List(1, 0), utf8);
  return makeBox(CMT_ATOM, makeBox('data', dataPayload));
}

function makeMdirHdlr() {
  return makeBox('hdlr', concatBytes(u32List(0, 0), fourccToBytes('mdir'), new Uint8Array(12), Uint8Array.of(0)));
}

function applyCreditMetadata(moov) {
  let udta = findChild(moov, 'udta');
  if (!udta) {
    udta = { name: 'udta', data: new Uint8Array(0), children: null, raw: null };
    moov.children.push(udta);
  }

  const udtaChildren = tryParseFlatBoxes(udta.data);
  if (!udtaChildren) {
    const newMeta = makeBox('meta', concatBytes(u32List(0), makeMdirHdlr(), makeBox('ilst', makeCreditAtom())));
    replaceBoxData(udta, concatBytes(udta.data, newMeta));
    return;
  }

  const filteredUdta = udtaChildren.filter((c) => c.name !== '\xa9cmt');
  const metaBoxes = filteredUdta.filter((c) => c.name === 'meta');

  if (metaBoxes.length === 0) {
    const newMeta = makeBox('meta', concatBytes(u32List(0), makeMdirHdlr(), makeBox('ilst', makeCreditAtom())));
    replaceBoxData(udta, concatBytes(...filteredUdta.map(serializeBox), newMeta));
    return;
  }

  let updated = false;
  const rebuiltUdta = [];
  for (const box of filteredUdta) {
    if (box.name !== 'meta') {
      rebuiltUdta.push(serializeBox(box));
      continue;
    }

    const isFullBox = box.data.length >= 4 && readU32(box.data, 0) === 0;
    const metaBody = isFullBox ? box.data.subarray(4) : box.data;
    const metaChildren = tryParseFlatBoxes(metaBody);

    if (!metaChildren) {
      rebuiltUdta.push(serializeBox(box));
      continue;
    }

    const otherMetaChildren = [];
    const ilstItems = [];

    for (const mc of metaChildren) {
      if (mc.name === 'ilst') {
        const parsedItems = tryParseFlatBoxes(mc.data);
        if (parsedItems) {
          for (const item of parsedItems) {
            if (item.name !== '\xa9cmt') ilstItems.push(serializeBox(item));
          }
        }
      } else {
        otherMetaChildren.push(serializeBox(mc));
      }
    }

    if (!updated) {
      ilstItems.push(makeCreditAtom());
      updated = true;
      const hasHdlr = metaChildren.some((mc) => mc.name === 'hdlr');
      const finalMetaChildren = hasHdlr ? [...otherMetaChildren] : [makeMdirHdlr(), ...otherMetaChildren];
      finalMetaChildren.push(makeBox('ilst', concatBytes(...ilstItems)));
      rebuiltUdta.push(makeBox('meta', concatBytes(u32List(0), ...finalMetaChildren)));
    } else if (ilstItems.length > 0) {
      rebuiltUdta.push(
        makeBox('meta', concatBytes(u32List(0), ...otherMetaChildren, makeBox('ilst', concatBytes(...ilstItems)))),
      );
    }
  }

  replaceBoxData(udta, concatBytes(...rebuiltUdta));
}

function bytesStartWith(haystack, needle) {
  if (haystack.length < needle.length) return false;
  for (let i = 0; i < needle.length; i++) {
    if (haystack[i] !== needle[i]) return false;
  }
  return true;
}

/**
 * Patches an unencrypted, unfragmented MP4 for Quality + FPS bypass
 * and embeds the locked 7levia team credit cleanly.
 */
export async function patchMp4(input) {
  const file = input instanceof Blob ? input : new Blob([input], { type: 'video/mp4' });

  const topBoxes = [];
  for (let offset = 0; offset < file.size;) {
    const hdrBytes = new Uint8Array(await file.slice(offset, offset + 16).arrayBuffer());
    const hdr = parseBoxHeader(hdrBytes, file.size - offset);
    assert(topBoxes.length < 10_000 && !['moof', 'mfra', 'sidx', 'ssix'].includes(hdr.name), 'Fragmented MP4 files are not supported.');
    topBoxes.push({ ...hdr, at: offset });
    offset += hdr.size;
  }

  const moovs = topBoxes.filter((b) => b.name === 'moov');
  const mdats = topBoxes.filter((b) => b.name === 'mdat');
  assert(moovs.length === 1 && mdats.length > 0 && moovs[0].size <= 256 * 1024 * 1024, 'Expected a standard self-contained MP4 file.');

  const moovBox = moovs[0];
  const [moov] = parseBoxTree(new Uint8Array(await file.slice(moovBox.at, moovBox.at + moovBox.size).arrayBuffer()));

  const checkSupported = (node) => {
    assert(!UNSUPPORTED_BOXES.has(node.name), 'Encrypted or fragmented MP4 metadata is not supported.');
    node.children?.forEach(checkSupported);
  };
  checkSupported(moov);

  const tracks = moov.children.filter((c) => c.name === 'trak');
  const getHandler = (trak) => readFourCC(requireOneChild(requireOneChild(trak, 'mdia'), 'hdlr').data, 8);
  const audioTracks = tracks.filter((t) => getHandler(t) === 'soun');
  assert(audioTracks.length > 0 && tracks.some((t) => getHandler(t) === 'vide'), 'MP4 must contain both video and audio tracks.');

  const trackIds = tracks.map((trak) => {
    const tkhd = requireOneChild(trak, 'tkhd').data;
    assert(tkhd[0] === 0 || tkhd[0] === 1, 'Invalid track header version.');
    return readU32(tkhd, tkhd[0] === 1 ? 20 : 12);
  });
  assert(trackIds.every(Boolean) && new Set(trackIds).size === trackIds.length, 'Invalid or duplicate track IDs.');

  const audioTrack = audioTracks[0];
  const minf = requireOneChild(requireOneChild(audioTrack, 'mdia'), 'minf');
  const dref = requireOneChild(requireOneChild(minf, 'dinf'), 'dref').data;
  const drefEntries = parseBoxTree(dref.subarray(8), 0, new Set());
  assert(
    readU32(dref, 0) === 0 &&
      readU32(dref, 4) === drefEntries.length &&
      drefEntries.length > 0 &&
      drefEntries.every((e) => e.name === 'url ' && readU32(e.data, 0) === 1),
    'External media references are not supported.',
  );

  const stbl = requireOneChild(minf, 'stbl');
  const { box: sizeBox, values: sampleSizes } = readSampleSizes(stbl);
  const chunks = readAudioChunks(stbl, sampleSizes, mdats);
  const aac = readAacConfig(stbl);
  const frameBytes = buildAudioFrame(aac.sampleRateIndex);

  const tailStart = sampleSizes.length - 4;
  const tailSamples = [];
  for (const chunk of chunks.list) {
    let pos = chunk.offset;
    for (let idx = chunk.first; idx < chunk.first + chunk.count; idx++) {
      if (idx >= tailStart) tailSamples.push({ offset: pos, length: sampleSizes[idx] });
      pos += sampleSizes[idx];
    }
  }
  assert(tailSamples.length === 4, 'Incomplete audio tail samples.');

  let alreadyPatched = true;
  for (const s of tailSamples) {
    const bytes = new Uint8Array(await file.slice(s.offset, s.offset + Math.min(s.length, frameBytes.length)).arrayBuffer());
    if (!bytesStartWith(bytes, frameBytes)) {
      alreadyPatched = false;
      break;
    }
  }

  const moovIsLast = moovBox.at + moovBox.size === file.size;
  const appendBaseOffset = moovIsLast ? moovBox.at : file.size;

  const edits = [];
  let extraMdat = null;
  let status = 'already-patched';

  if (!alreadyPatched) {
    let canEditInPlace = tailSamples.every((s) => s.length >= frameBytes.length);
    if (canEditInPlace) {
      for (const otherTrack of tracks) {
        if (otherTrack === audioTrack) continue;
        try {
          const otherStbl = requireOneChild(requireOneChild(requireOneChild(otherTrack, 'mdia'), 'minf'), 'stbl');
          const otherSizes = readSampleSizes(otherStbl).values;
          const otherChunks = readAudioChunks(otherStbl, otherSizes, mdats).list;
          if (otherChunks.some((c) => tailSamples.some((t) => t.offset < c.offset + c.length && c.offset < t.offset + t.length))) {
            canEditInPlace = false;
          }
        } catch {
          canEditInPlace = false;
        }
      }
    }

    if (canEditInPlace) {
      status = 'patched-inline';
      for (const s of tailSamples) {
        edits.push({
          at: s.offset,
          end: s.offset + s.length,
          bytes: concatBytes(frameBytes, new Uint8Array(s.length - frameBytes.length)),
        });
      }
    } else {
      status = 'patched';
      const trimmedChunks = chunks.list
        .map((c) => ({ ...c, count: Math.min(c.count, Math.max(0, tailStart - c.first)) }))
        .filter((c) => c.count > 0);
      trimmedChunks.push({ offset: appendBaseOffset + 8, count: 4 });

      const useCo64 = chunks.offsets.name === 'co64' || trimmedChunks.some((c) => c.offset > 0xffffffff);
      chunks.offsets.name = useCo64 ? 'co64' : 'stco';
      replaceBoxData(
        chunks.offsets,
        concatBytes(u32List(0, trimmedChunks.length), ...trimmedChunks.map((c) => (useCo64 ? writeU64 : writeU32)(c.offset))),
      );

      const newRuns = [];
      trimmedChunks.forEach((c, idx) => {
        if (!newRuns.length || newRuns.at(-1)[1] !== c.count) newRuns.push([idx + 1, c.count, 1]);
      });
      replaceBoxData(chunks.sc, concatBytes(u32List(0, newRuns.length), ...newRuns.map((r) => u32List(...r))));

      sizeBox.name = 'stsz';
      const newStsz = new Uint8Array(12 + sampleSizes.length * 4);
      const stszView = new DataView(newStsz.buffer);
      stszView.setUint32(8, sampleSizes.length, false);
      sampleSizes.forEach((sz, idx) => {
        stszView.setUint32(12 + idx * 4, idx < tailStart ? sz : frameBytes.length, false);
      });
      replaceBoxData(sizeBox, newStsz);

      extraMdat = makeBox('mdat', concatBytes(frameBytes, frameBytes, frameBytes, frameBytes));
    }
  }

  applyCreditMetadata(moov);

  if (!moovIsLast) {
    edits.push({ at: moovBox.at + 4, end: moovBox.at + 8, bytes: fourccToBytes('free') });
  }

  for (const box of topBoxes) {
    if (box.zero) {
      assert(box.size <= 0xffffffff, 'Size-zero top-level box exceeds 4 GiB.');
      edits.push({ at: box.at, end: box.at + 4, bytes: writeU32(box.size) });
    }
  }

  edits.sort((a, b) => a.at - b.at);
  const parts = [];
  let cursor = 0;
  const copyLimit = moovIsLast ? moovBox.at : file.size;

  for (const edit of edits) {
    if (edit.at >= copyLimit) continue;
    assert(edit.at >= cursor, 'Overlapping MP4 edits detected.');
    parts.push(file.slice(cursor, edit.at), edit.bytes);
    cursor = edit.end;
  }
  parts.push(file.slice(cursor, copyLimit));
  if (extraMdat) parts.push(extraMdat);
  parts.push(serializeBox(moov));

  const outBlob = new Blob(parts, { type: 'video/mp4' });
  return {
    blob: outBlob,
    info: {
      sampleRate: aac.sampleRate,
      channels: aac.channels,
      status,
      inputSize: file.size,
      outputSize: outBlob.size,
    },
  };
}
