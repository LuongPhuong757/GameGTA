// For trying the chapters out, asked for in the address and nowhere else:
// `?thu` makes ten lives' worth of health, a magazine that never empties and
// ten of each explosive; `?do=10` the explosives alone. Without them all is
// as it is played. `?noi=ben` starts at the marina, `?noi=dao` on the
// island's jetty, so that no one has to cross the city to see them.
const PLACES = {ben:{position:[79,-19.15,-1908],yaw:0,pitch:.06},dao:{position:[-3824,-20.2,-1484],yaw:.43,pitch:.06}}
export function trialOf(search = '') {
  const asked = new URLSearchParams(search), on = asked.has('thu')
  const stock = Math.floor(+(asked.get('do') ?? (on ? 10 : 0))) || 0
  return {on,tough:on ? 10 : 1,endless:on,at:PLACES[asked.get('noi')] ?? null,stock:Math.min(99,Math.max(0,stock))}
}
export const trial = trialOf(globalThis.location?.search)
