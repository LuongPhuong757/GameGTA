// What the soldier wears against rounds and blasts: a vest and a helmet, each
// of three levels. It takes a share of the harm and wears out by it.
// Plain sums; what they look like is in models.js and soldier/paint.js.
export const WORN = ['vest','helmet']
// `share` of the harm it keeps off; `most`: the harm it stands before it is
// done for, a helmet, which is hit less often, only `CAP` of that.
export const LEVELS = [null,{share:.3,most:100},{share:.4,most:160},{share:.5,most:240}]
const CAP = .5
export const TITLES = {vest:'áo giáp',helmet:'mũ chống đạn'}
export const mostOf = (kind, level) => LEVELS[level].most*(kind === 'helmet' ? CAP : 1)
export const piece = (kind, level) => ({kind,level,left:mostOf(kind,level)})
// One round in five goes to the head, and does more there; all in all a man
// with nothing on is hurt as much as if they were all alike.
export const HEAD = .2, HARD = 1.6
const SOFT = (1-HEAD*HARD)/(1-HEAD)
// What a piece is still worth.
const worth = p => p ? LEVELS[p.level].share*p.left : 0

// `store`: {read(), write(text)}, as for the guns (guns.js).
export function createArmour(store = null) {
  const armour = {vest:null,helmet:null,hit:0,
    // Whether one that lies there is better than what he has on.
    better:item => worth(item) > worth(armour[item.kind])+.5,
    // Puts it on. What he had on before, or null.
    wear(item) { const was = armour[item.kind]; armour[item.kind] = {...item}; armour.save(); return was },
    // How much of a hit is felt. `how`: 'round', 'blast', or anything else,
    // which no armour helps against. `luck`, 0 to 1: where a round goes.
    take(damage, how, luck = Math.random()) {
      if (how === 'blast') return on('vest',damage*.8)+on('helmet',damage*.2)
      if (how !== 'round') return damage
      return luck < HEAD ? on('helmet',damage*HARD) : on('vest',damage*SOFT)
    },
    back(had) { for (const kind of WORN) armour[kind] = had[kind] && {...had[kind]}; armour.save() },
    lose() { armour.vest = armour.helmet = null; armour.save() },
    load() {
      let was = null
      try { was = JSON.parse(store?.read() ?? 'null') } catch { /* not one of ours */ }
      for (const kind of WORN) {
        const p = was?.[kind], ok = p && [1,2,3].includes(p.level) && Number.isFinite(p.left) && p.left > 0
        armour[kind] = ok ? {kind,level:p.level,left:Math.min(p.left,mostOf(kind,p.level))} : null
      }
    },
    save() { store?.write(JSON.stringify({vest:armour.vest,helmet:armour.helmet})) }}
  function on(kind, damage) {
    const p = armour[kind]
    if (!p) return damage
    const kept = Math.min(damage,p.left)*LEVELS[p.level].share
    armour.hit = 1
    if ((p.left -= damage) <= 0) { armour[kind] = null; armour.broke?.(kind) }
    return damage-kept
  }
  armour.load()
  return armour
}
