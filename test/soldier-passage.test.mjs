// The last passage (story/passage.js) over all that can have been settled:
// that its shape hangs on what was, that nobody is shown as what he is not,
// and that nothing unsettled counts as lost.
import test from 'node:test'
import assert from 'node:assert/strict'
import {ASKS,EARNS,PICTURES,costs,passage,shapeOf} from '../src/soldier/story/passage.js'
import {ENOUGH,fates} from '../src/soldier/story/ten.js'

// Every way through the ten chapters as far as it counts here: [facts, how
// many of the eight riddles that are counted went well, how many ways it stands for].
function* pasts() {
  const won = ['saved','lost'], yes = [1,0]
  for (const held of ['lam','ha']) for (const family of won) for (const boatmen of won) for (const barge of won) for (const book of yes) for (const brother of ['friend','bound','dead']) for (const bombs of yes)
    for (const engineer of ['power','radio']) for (const stay of yes) for (const bus of ['stay','on']) for (const seventh of yes) for (const grid of yes) for (const deal of book ? ['real','fake','refused'] : ['fake','refused'])
      for (const [others,ways] of [[2,1],[1,2],[0,1]]) for (const signal of yes) for (const colonel of ['arrest','spare','kill']) for (const air of ['all','hide']) {
        const proof = (family === 'lost')+1+book+bombs+others+(bus === 'on' && seventh)+grid-(deal === 'real'), far = proof >= ENOUGH && signal
        yield [{held,family,boatmen,arms:boatmen === 'saved' ? 'loose' : 'sunk',barge,brother,bombs:bombs ? 'clear' : 'lost',engineer:grid ? engineer : 'dead',...!grid && {fallen:engineer === 'power' ? 'tin' : held === 'ha' ? 'nguyet' : 'ha'},
          khoi:stay ? 'free' : 'hurt',bus,folk:bus === 'stay' && seventh ? 'saved' : 'lost',deal,colonel,air,wing:'fuel',lam:held === 'lam' && stay ? 'alive' : 'dead',...held === 'ha' && {ha:stay ? 'alive' : 'dead'},
          end:far ? air === 'hide' ? 'heroes' : 'truth' : colonel === 'kill' ? 'silence' : 'witness'},(barge === 'saved')+book+bombs+others+seventh+grid+signal,ways]
      }
}

test('no one shape makes up much more than a third, whatever ending or how much went well', () => {
  const sets = {}, count = (set, shape, ways) => { const m = sets[set] ??= {}; m[shape] = (m[shape] ?? 0)+ways }
  for (const [f,well,ways] of pasts()) { const shape = shapeOf(passage(f)); for (const set of ['all',well+' of 8 well',f.end]) count(set,shape,ways) }
  for (const [set,m] of Object.entries(sets)) {
    const list = Object.values(m), all = list.reduce((a,b) => a+b), most = Math.max(...list)/all
    assert.ok(most <= (set === 'all' ? .25 : .37),set+' '+most.toFixed(2)+' '+JSON.stringify(m))
  }
  const shapes = Object.keys(sets.all)
  for (const word of ['none ','car ','shelf ','car+shelf',...Object.keys(ASKS),'nobody','bare','half','full']) assert.ok(shapes.some(s => s.includes(word)),word)
})

test('it keeps to its measure, says nothing twice, and somebody always takes a picture down', () => {
  for (const [f] of pasts()) {
    const p = passage(f), why = () => JSON.stringify([f,p])
    if (!(p.seconds >= 35 && p.seconds <= 85 && p.pictures.length <= PICTURES && p.hands[0] === 'vy' && p.hands.length <= 3)) assert.fail(why())
    const shown = costs(f).filter(c => p.pictures.includes(c.id) || c.id === p.asker?.id)
    if (shown.some(c => c.weight < EARNS) || new Set(shown.map(c => c.choice)).size !== shown.length || shown.length !== p.pictures.length+!!p.asker) assert.fail(why())
    // What is not there was told at the end of its chapter (coda.js).
    if (!!shown.length !== !!p.first) assert.fail(why())
    if (p.first === 'pictures' && !p.pictures.length) assert.fail(why())
  }
})

test('the wall says the same of everyone as the card does, and nobody asks who could not be there', () => {
  const names = {family:'gia đình ở khu phố trống',boatmen:'hai người lái thuyền',tin:'anh kỹ sư điện',ha:'kỹ sư Hà',nguyet:'cô kỹ sư sóng',lam:'Lâm',man:'bác ghi sổ ngoài đảo'}
  for (const [f] of pasts()) {
    const p = passage(f), {home,gone} = fates(f), why = () => JSON.stringify([f,p])
    for (const {id,n,up} of p.wall) {
      if (up < 0 || up > n) assert.fail(why())
      if (names[id] && (up ? home : gone).includes(names[id])) assert.fail(id+' '+why())
    }
    for (const [name,at] of [[home,p => !p.up],[gone,p => p.up]]) for (const [id,known] of Object.entries(names)) if (name.includes(known)) { const o = p.wall.find(o => o.id === id); if (!o || !at(o)) assert.fail(id+' '+why()) }
    const who = p.asker?.who, up = id => p.wall.find(o => o.id === id)?.up, slip = id => p.wall.find(o => o.id === id)?.slip
    if (who === 'uncle' && !(up('boatmen') === 0 && up('family') && slip('family') !== 'whole')) assert.fail(why())
    if (who === 'sister' && !(up('family') === 0 && up('boatmen') && !p.hands.includes('mother'))) assert.fail(why())
    if (who === 'daughter' && !(up('tin') && slip('tin') !== 'whole' && f.bombs === 'clear')) assert.fail(why())
    if (who === 'thanks' && f.end !== 'heroes') assert.fail(why())
    if (f.end === 'silence' && ![undefined,'uncle','sister'].includes(who)) assert.fail(why())
    for (const [hand,id] of [['ut','ut'],['mother','family'],['thao','folk'],['tu','barge'],['man','man']]) if (p.hands.includes(hand) && up(id) !== 0) assert.fail(why())
  }
})

test('what each side left has cost is there on the wall or as a picture, for both sides of every choice', () => {
  const base = {family:'saved',boatmen:'saved',barge:'saved',bombs:'clear',engineer:'radio',khoi:'free',lam:'alive',bus:'stay',folk:'saved',colonel:'spare',air:'all',end:'truth'}
  const other = {family:{family:'lost'},port:{boatmen:'lost'},engineer:{engineer:'power'},court:{khoi:'hurt',lam:'dead'},bus:{bus:'on',folk:'lost'},colonel:{colonel:'kill'},air:{air:'hide',end:'heroes'}}
  for (const [choice,facts] of Object.entries(other)) assert.notDeepEqual(passage({...base,...facts}),passage(base),choice)
  for (const f of [base,...Object.values(other).map(o => ({...base,...o}))]) assert.deepEqual(new Set(costs(f).map(c => c.choice)).size >= 4,true)
})

test('where the city is lost she does not leave with one to whom she owes nothing, nor makes him coffee', () => {
  for (const held of [null,'ha']) for (const state of ['alive','dead']) for (const air of ['all','hide']) {
    const f = {end:'silence',held,lam:held ? 'dead' : state,...held && {ha:state},air}, words = trust => passage({...f,trust}).words
    const hers = trust => words(trust).filter(l => l[0] === 'Vy').map(l => l[1]).join(' ')
    assert.ok(words('gone').length && !/pha cà phê|Đi thôi/.test(hers('gone')) && /Tôi đi chuyến sau/.test(hers('gone')),JSON.stringify(f))
    for (const trust of ['near','wary',null]) assert.ok(words(trust).length && !/chuyến sau/.test(hers(trust)))
  }
})

test('what is not settled adds nothing, and the same facts give the same passage', () => {
  for (const end of [undefined,'truth','heroes','witness','silence']) {
    const p = passage({end})
    assert.deepEqual([p.pictures,p.asker,p.hands,p.wall.map(o => o.id)],[[],null,['vy'],['vy']])
    assert.ok(p.seconds >= 35)
  }
  // One fact after another taken away: never more is lost than before.
  for (const [f] of [...pasts()].filter((_,k) => k%997 === 0)) {
    const whole = passage(f)
    assert.deepEqual(passage({...f}),whole)
    for (const key of Object.keys(f)) for (const v of [null,undefined]) {
      const p = passage({...f,[key]:v})
      for (const o of p.wall) { const had = whole.wall.find(w => w.id === o.id); assert.ok(had && o.up <= had.up || ['fallen','held','bus'].includes(key),key+' '+o.id) }
    }
  }
})
