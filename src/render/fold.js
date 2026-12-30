// The models' files on their way (scripts/fold.mjs writes them so, at build
// time). What lies side by side in such a file is all unlike: a place, a turn, a
// picture's corner. Here each kind lies by itself, told as how it differs from
// the one before, and so the same bytes are squeezed to half. Undone to the
// last bit: whoever reads the file sees what tools/ made.
//
// A mark, the length of a list as JSON, {size, layouts: [[[width, how], ...]],
// runs: [[layout, rows]]}, and then for each run its columns one after another.
// A layout of null is plain bytes. how: 0 as it is; 1 the bytes of each place in
// it by themselves, each as the difference to the one above; 2 the same for a
// number of 16 bits, its sign folded into the lowest bit.
export const MARK = 0x31444c46

const breath = () => new Promise(done => setTimeout(done))
// The file as it was, a buffer; one that was never folded is handed back as it
// is. It stops for others now and then: some come while one plays.
export async function unfold(buffer, now = () => performance.now(), rest = breath) {
  const head = new DataView(buffer)
  if (buffer.byteLength < 8 || head.getUint32(0,true) !== MARK) return buffer
  const long = head.getUint32(4,true), {size,layouts,runs} = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,long)))
  const from = new Uint8Array(buffer), to = new Uint8Array(size)
  let at = 8+long, out = 0, since = now()
  for (const [k,rows] of runs) {
    const layout = layouts[k]
    if (!layout) { to.set(from.subarray(at,at+rows),out); at += rows; out += rows; continue }
    const stride = layout.reduce((n,[width]) => n+width,0)
    let first = out
    for (const [width,how] of layout) {
      if (how === 0 && width === 1) for (let i = 0, o = first; i < rows; i++, o += stride) to[o] = from[at++]
      else if (how === 0) for (let i = 0, o = first; i < rows; i++, o += stride) for (let b = 0; b < width; b++) to[o+b] = from[at++]
      else if (how === 1) for (let b = 0; b < width; b++) { let v = 0; for (let i = 0, o = first+b; i < rows; i++, o += stride) to[o] = v = v+from[at++]&255 }
      else {
        let v = 0
        for (let i = 0, o = first; i < rows; i++, o += stride) {
          const z = from[at+i]|from[at+rows+i] << 8
          v = v+(z >>> 1^-(z&1))&65535
          to[o] = v; to[o+1] = v >> 8
        }
        at += 2*rows
      }
      first += width
    }
    out += stride*rows
    if (now()-since > 5) { await rest(); since = now() }
  }
  return to.buffer
}
