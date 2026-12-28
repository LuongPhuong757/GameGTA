// The dice of one riddle: from the same seed the same throws, on every machine.
export function dice(seed) {
  let s = seed >>> 0
  const roll = () => { s = s+0x6D2B79F5 >>> 0; let t = s; t = Math.imul(t^t >>> 15,t|1); t ^= t+Math.imul(t^t >>> 7,t|61); return ((t^t >>> 14) >>> 0)/4294967296 }
  const upto = n => Math.floor(roll()*n)
  const mix = list => { const a = [...list]; for (let k = a.length-1; k > 0; k--) { const n = upto(k+1); [a[k],a[n]] = [a[n],a[k]] } return a }
  return {roll,upto,mix,pick:list => list[upto(list.length)],from:(least,most) => least+upto(most-least+1)}
}
