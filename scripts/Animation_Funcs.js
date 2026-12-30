const max_instances = 2;
const STRIDE = 12;
export const instanceData = new ArrayBuffer(max_instances * STRIDE);
const ints = new Int32Array(instanceData);
const floats = new Float32Array(instanceData);


export function setInstance(slot, frameA, frameB, t, vertex_count) {
  const o = slot * 3; // 3 values per instance
  ints[o] = frameA * vertex_count;
  ints[o + 1] = frameB * vertex_count;
  floats[o + 2] = t;
}