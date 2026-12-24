/**
 * Rewrites an ONNX file so large float weights are stored as 8-bit integers with one
 * scale per output channel, followed by a DequantizeLinear node. The runtime expands
 * them back to floats once, while loading, so running the model is unchanged.
 *
 * ONNX is a protobuf format. Only the few fields needed here are decoded; everything
 * else is copied byte for byte. Field numbers come from onnx.proto.
 */
const FLOAT = 1;
const INT8 = 3;
const MIN_VALUES = 2048;

// ── protobuf ──

function* fields(buf) {
  let at = 0;
  const varint = () => {
    let value = 0;
    for (let mul = 1; ; mul *= 128) {
      const byte = buf[at++];
      value += (byte & 127) * mul;
      if (byte < 128) return value;
    }
  };
  while (at < buf.length) {
    const start = at;
    const key = varint();
    const wire = key & 7;
    let value;
    if (wire === 0) value = varint();
    else if (wire === 2) {
      const size = varint();
      value = buf.subarray(at, at + size);
      at += size;
    } else if (wire === 5 || wire === 1) at += wire === 5 ? 4 : 8;
    else throw new Error(`Unexpected protobuf wire type ${wire}`);
    yield { no: Math.floor(key / 8), wire, value, raw: buf.subarray(start, at) };
  }
}

function varint(value) {
  const out = [];
  while (value > 127) {
    out.push((value % 128) | 128);
    value = Math.floor(value / 128);
  }
  return Buffer.from([...out, value]);
}
const intField = (no, value) => Buffer.concat([varint(no * 8), varint(value)]);
const bytesField = (no, value) => {
  const body = typeof value === 'string' ? Buffer.from(value) : value;
  return Buffer.concat([varint(no * 8 + 2), varint(body.length), body]);
};

// ── ONNX messages ──

function readTensor(buf) {
  const t = { dims: [], type: 0, name: '', data: null };
  for (const { no, wire, value } of fields(buf)) {
    if (no === 1 && wire === 0) t.dims.push(value);
    else if (no === 1) throw new Error('Packed dims are not supported');
    else if (no === 2) t.type = value;
    else if (no === 8) t.name = value.toString();
    else if (no === 9) t.data = value;
  }
  return t;
}

const tensor = (name, type, dims, data) =>
  Buffer.concat([...dims.map((d) => intField(1, d)), intField(2, type), bytesField(8, name), bytesField(9, data)]);

function dequantizeNode(name, axis) {
  const parts = [bytesField(1, `${name}_q`), bytesField(1, `${name}_s`), bytesField(2, name)];
  parts.push(bytesField(4, 'DequantizeLinear'));
  if (axis !== null)
    parts.push(bytesField(5, Buffer.concat([bytesField(1, 'axis'), intField(3, axis), intField(20, 2)])));
  return Buffer.concat(parts);
}

// ── quantizing ──

function quantize({ name, dims, data }, isConvWeight) {
  const floats = new Float32Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
  // Precomputed masks hold a couple of distinct values; one scale stores those exactly.
  const isMask = new Set(floats.subarray(0, 4096)).size <= 3;
  const axis = isMask ? null : isConvWeight ? 0 : dims.length - 1;
  const channels = axis === null ? 1 : dims[axis];
  const stride = axis === null ? floats.length : dims.slice(axis + 1).reduce((a, b) => a * b, 1);
  const channel = (i) => Math.floor(i / stride) % channels;

  const scales = new Float32Array(channels);
  for (let i = 0; i < floats.length; i++) {
    const c = channel(i);
    scales[c] = Math.max(scales[c], Math.abs(floats[i]));
  }
  for (let c = 0; c < channels; c++) scales[c] = Math.max(scales[c], 1e-12) / 127;

  const ints = new Int8Array(floats.length);
  for (let i = 0; i < floats.length; i++) {
    ints[i] = Math.max(-127, Math.min(127, Math.round(floats[i] / scales[channel(i)])));
  }
  return {
    axis,
    tensors: [
      tensor(`${name}_q`, INT8, dims, Buffer.from(ints.buffer)),
      tensor(`${name}_s`, FLOAT, axis === null ? [] : [channels], Buffer.from(scales.buffer)),
    ],
  };
}

function shrinkGraph(graph) {
  const consumers = new Map();
  const nodes = [];
  for (const { no, value, raw } of fields(graph)) {
    if (no !== 1) continue;
    nodes.push(raw);
    const inputs = [];
    let op = '';
    for (const f of fields(value)) {
      if (f.no === 1) inputs.push(f.value.toString());
      else if (f.no === 4) op = f.value.toString();
    }
    for (const input of inputs) consumers.set(input, (consumers.get(input) ?? new Set()).add(op));
  }

  const added = [];
  const rest = [];
  for (const { no, value, raw } of fields(graph)) {
    if (no === 1) continue;
    const t = no === 5 ? readTensor(value) : null;
    if (!t || t.type !== FLOAT || !t.data || t.data.length < MIN_VALUES * 4) {
      rest.push(raw);
      continue;
    }
    const ops = consumers.get(t.name);
    const { axis, tensors } = quantize(t, ops?.size === 1 && ops.has('Conv'));
    for (const q of tensors) rest.push(bytesField(5, q));
    added.push(bytesField(1, dequantizeNode(t.name, axis)));
  }
  // Nodes must appear before the nodes that use their outputs.
  return Buffer.concat([...added, ...nodes, ...rest]);
}

export function shrinkOnnx(model) {
  const out = [];
  for (const { no, value, raw } of fields(model)) out.push(no === 7 ? bytesField(7, shrinkGraph(value)) : raw);
  return Buffer.concat(out);
}
