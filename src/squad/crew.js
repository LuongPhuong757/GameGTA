// Who plays together, as the fight sees them: the player here first, then
// his teammates as their own machines last told of them (index.js). Alone,
// it is a list of one, and all goes as it always did.
export const NAMES = ['Cắt','Ưng','Én','Cú','Sếu']
export const MOST = NAMES.length
// How many the fight has reckoned with: whoever came in the middle of it
// (`fresh`, index.js) counts from the next team on.
export const strength = crew => crew.list.reduce((n,c) => n+!c.fresh,0)

/* `ground`: what is known of the ground about the player here (soldier/
   ground.js); `survey()`: another of the same, for a teammate far from him. */
export function createCrew({motor, player, ground = null, arms = null, survey = null}) {
  const crew = {list:[],drive:null}
  let away = false
  const self = {id:0,me:true,low:arms?.low ?? null,position:motor.position,velocity:motor.velocity,ground,out:false,bleed:0,
    // `away`: he sees a film for himself; `aside`: his page is paused or out of
    // sight, and runs on for the others (aside.js).
    aside:false,get away() { return away || self.aside },set away(on) { away = on },
    get down() { return !!player.down },get shots() { return arms?.shots ?? 0 },get car() { return !!crew.drive?.on },
    struck:(damage, man, how) => player.struck(damage,man,how)}
  crew.list.push(self)
  const off = (c, x, z) => Math.hypot(c.position.x-x,c.position.z-z)
  const fit = c => !c.down && !c.away
  return Object.assign(crew,{self,
    // Those on their feet and at their game.
    up:() => crew.list.filter(fit),
    get idle() { return !crew.list.some(fit) },
    // The nearest of them, or with none, of all.
    nearest(x, z) {
      const from = crew.list.some(fit) ? crew.list.filter(fit) : crew.list
      return from.reduce((a,b) => off(b,x,z) < off(a,x,z) ? b : a)
    },
    // How far the nearest of all is, whatever his state.
    off:(x, z) => crew.list.reduce((d,c) => Math.min(d,off(c,x,z)),Infinity),
    add(mate) {
      let own = null
      // On another floor of the same house.
      const above = m => Math.abs(m.position.y-self.position.y) > 9
      Object.defineProperty(mate,'ground',{get:() => own?.ready && (off(mate,self.position.x,self.position.z) > 22 || above(mate)) ? own : ground})
      // Only a teammate gone some way off needs ground of his own looked at.
      mate.look = () => { if (survey && (off(mate,self.position.x,self.position.z) > 16 || above(mate))) (own ??= survey()).step(mate.position,45) }
      crew.list.push(mate)
      return mate
    },
    drop(mate) { const k = crew.list.indexOf(mate); if (k > 0) crew.list.splice(k,1) }})
}
