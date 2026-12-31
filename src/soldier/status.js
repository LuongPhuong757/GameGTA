// The fight's read-outs: health, the wave, banners, where the shots come
// from, an arrow to each enemy out of view, the bags, and the card at the end.
import {picture} from '../again.js'
import {TALL,WIDE,faceOf,facesFile} from './faces.js'
import {Vector3} from 'three'
import {place} from '../action/hud.js'
import {HEALTH} from './battle.js'
import {chapters} from './story/chapters.js'
import {side} from './hunt.js'
import {bearing,clear} from './top.js'
import {standing} from './guide.js'
import {SECOND,goalOf,mopping,unwiped} from './story/director.js'
import {sheltered} from './story/refuge.js'
import {afresh,evidence} from './story/saga.js'
import {ROLES} from './roles.js'
import {createRecallCard} from './recall.js'
import './status.css'

const KINDS = 6, ARCS = 4, BAGS = 4, SIGNS = 7, OPEN = 5

// For so many seconds it is told how a task went.
const TOLD = 7
export function createStatus(battle, foes, kits, motor, lens, camera, again, story = null, tally = null, size = 30, colonel = null, guide = null, squad = null, tanks = null, lessons = null) {
  const root = document.createElement('div')
  root.className = 'war'
  root.lang = 'vi'
  root.innerHTML = `<div class="hurt"></div>
    ${'<div class="arc" hidden></div>'.repeat(ARCS)}
    ${'<div class="foe" hidden></div>'.repeat(12)}
    ${'<div class="sense" hidden><i></i><b> </b></div>'.repeat(SIGNS)}
    ${'<div class="bag" hidden><i></i><span> </span></div>'.repeat(BAGS)}
    <div class="top">
      <div class="wave" hidden><b> </b><span> </span></div>
      <div class="boss" hidden><b> </b><i> </i><small> </small><div><em></em><u></u></div></div>
      <div class="stake" hidden role="status"><p class="won"><i>✓</i><span> </span></p><p class="lost"><i>✗</i><span> </span></p><small> </small></div>
      <div class="banner" hidden role="status"><i hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 22 14h-6v8H8v-8H2z"/></svg></i><b> </b><span> </span></div>
      <div class="hint" hidden><i></i><span> </span></div>
    </div>
    <div class="post" hidden><i> </i><span> </span></div>
    ${'<div class="post more" hidden><i> </i><span> </span></div>'.repeat(OPEN)}
    <div class="chief" hidden><i>★</i><span>Chỉ huy</span></div>
    ${'<div class="role" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d=""/></svg><span> </span></div>'.repeat(KINDS)}
    <div class="take" hidden><b> </b><div><u></u></div></div>
    <div class="vote" hidden role="group" aria-label="Biểu quyết"></div>
    <div class="life" role="img" aria-label="Máu"><i></i><strong> </strong><div><em></em><u></u></div></div>
    <div class="aim" hidden><i><svg viewBox="0 0 48 60" aria-hidden="true"><path d="M15 3h18v25h12L24 57 3 28h12z"/></svg></i><span> </span></div>
    <div class="line" hidden><i aria-hidden="true"><u></u></i><div role="log"><b> </b><span> </span></div></div>
    <div class="veil" hidden><small> </small><h1> </h1><p> </p></div>
    <div class="card" hidden><h2>Đã gục ngã</h2><p> </p><ul hidden></ul><dl></dl><button><kbd>R</kbd>Chơi lại</button><button class="on" hidden><kbd>Enter</kbd>Chiếm khu</button><small>hoặc bấm chuột</small></div>`
  document.body.append(root)
  const recall = story && createRecallCard(root)
  if (lessons) lessons.recall = recall
  root.querySelector('.line u').style.backgroundSize = WIDE*100+'% '+TALL*100+'%'
  picture(new Image(),facesFile()).onload = () => { root.querySelector('.line u').style.backgroundImage = 'url('+facesFile()+')' }
  const get = q => root.querySelector(q), all = q => [...root.querySelectorAll(q)]
  const red = get('.hurt'), wave = get('.wave'), life = get('.life'), banner = get('.banner'), card = get('.card')
  const others = all('.more'), arcs = all('.arc'), marks = all('.foe'), bags = all('.bag'), senses = all('.sense')
  const text = (node,value) => { if (node.firstChild.data !== value) node.firstChild.data = value }
  const hide = (node,value) => { if (node.hidden !== value) node.hidden = value }
  const goal = get('.aim'), line = get('.line'), veil = get('.veil'), onward = get('.card .on'), redo = get('.card button'), stake = get('.stake')
  const p = new Vector3()
  // What stands at the top, measured when it changes and not in the frame.
  const box = {mid:0,half:0,low:0,floor:0}
  if (globalThis.ResizeObserver) new ResizeObserver(([{target:t}]) => { box.mid = t.offsetLeft; box.half = t.offsetWidth/2; box.low = t.offsetHeight ? t.offsetTop+t.offsetHeight : 0 }).observe(get('.top'))
  // The next chapter; after the last, the war for the posts by itself.
  // Each is a page of its own.
  const after = story && chapters.find(c => c.number > story.chapter.number)
  // Once it is told to the end: all of it anew, with nothing settled.
  const renew = !!story?.chapter.ending && !after
  const endless = () => {
    if (squad?.wait?.()) return
    const url = new URL(location.href)
    if (after) url.searchParams.set('chapter',after.number)
    else if (renew) { url.searchParams.set('chapter',1); afresh() }
    else { url.searchParams.delete('chapter'); url.searchParams.set('endless','') }
    // Together they all go; one who only follows asks the lead to.
    const next = squad?.go((after ? String(after.number) : renew ? '1' : 'e')+(url.searchParams.has('thu') ? 't' : ''))
    if (next !== false) location.href = next ?? url
  }
  if (squad) squad.ask = endless
  if (after || renew) get('.card .on').lastChild.data = after ? 'Chương '+after.number : 'Chơi lại từ chương 1'
  const post = get('.post'), take = get('.take'), star = get('.chief'), badges = all('.role')
  // At a chapter's end the way on comes first, and is the big one.
  if (story) card.insertBefore(onward,redo)
  onward.tabIndex = -1
  onward.onclick = endless
  addEventListener('keydown',e => { if (e.code === 'Enter' && !e.repeat && !onward.hidden && !card.hidden && !root.hidden) endless() })
  if (story) {
    text(veil.children[0],'Chương '+story.chapter.number)
    text(veil.children[1],story.chapter.title)
    text(veil.children[2],story.chapter.left+' · Máu '+Math.round(HEALTH*battle.tough)+' · Băng đạn '+size+' viên')
  }
  let gone = 0, shown = -1, health = -1, points = -1, late = HEALTH, carded = false, beat = 0
  redo.tabIndex = -1
  redo.onclick = () => again()

  // The colonel's bar, a part at a time; and the squad's vote, by key or press.
  const chief = get('.boss'), vote = get('.vote')
  let worn = 1
  function lead(down) {
    const tank = tanks?.boss, boss = tank ?? colonel, show = boss?.on && !down && (!!tank || story.beat?.kind === 'boss')
    hide(chief,!show)
    if (!show) { worn = 1; return }
    const left = 1-boss.share
    worn = left > worn ? left : Math.max(left,worn-.006)
    text(chief.querySelector('b'),boss.name)
    text(chief.querySelector('small'),boss.about ?? '')
    text(chief.querySelector('i'),'◆'.repeat(boss.parts-boss.phase+1)+'◇'.repeat(boss.phase-1))
    chief.querySelector('u').style.transform = `scaleX(${left.toFixed(3)})`
    chief.querySelector('em').style.transform = `scaleX(${worn.toFixed(3)})`
  }
  const cast = k => { const o = story?.beat?.options?.[k]; if (o && !vote.hidden) (squad ? squad.vote(o.id) : story.vote(0,o.id)) }
  function ask() {
    const {options} = story.beat ?? {}, show = !!options && !story.now.line && battle.state !== 'lost'
    if (!show && !vote.hidden) counted()
    hide(vote,!show)
    if (!show) return
    // How long it may still take: another vote is another beat.
    const left = Math.max(0,Math.ceil(story.now.wait-story.now.clock)), key = story.now.at+' '+options.length
    const {sure,votes} = story.now
    vote.dataset.left = sure > 0 ? 'Chốt sau '+Math.max(1,Math.ceil(SECOND-sure))+' giây, còn đổi được' : !Object.keys(votes).length ? squad?.on ? 'Cứ bàn đã, chưa tính giờ · Bằng phiếu: theo người cứu đồng đội nhiều nhất' : '' : left > 0 ? left+' giây để chọn' : 'Chọn đi!'
    // Who is for what, by name and colour; who is alone needs no telling.
    const shown = squad?.on ? JSON.stringify(Object.keys(votes).map(id => { const {name,hue} = squad.looks.look(+id); return [votes[id],name,hue] })) : '[]'
    if (vote.dataset.of === key && vote.dataset.cast !== shown) { vote.dataset.cast = shown; voters(options,JSON.parse(shown)) }
    if (vote.dataset.of === key) return
    vote.dataset.of = key
    vote.dataset.cast = ''
    hide(banner,true)
    vote.replaceChildren(...options.map((o,k) => {
      const button = document.createElement('button'), key = document.createElement('kbd'), b = document.createElement('b'), span = document.createElement('span'), who = document.createElement('p')
      key.textContent = k+1
      b.textContent = o.title
      span.textContent = o.text
      button.tabIndex = -1
      button.append(key,b,span,who)
      button.onclick = () => cast(k)
      return button
    }))
  }
  function voters(options, all) {
    for (const [k,o] of options.entries()) vote.children[k].querySelector('p').replaceChildren(...all.filter(([id]) => id === o.id).map(([,name,hue]) => {
      const i = document.createElement('i')
      i.textContent = name
      i.style.setProperty('--hue',hue)
      return i
    }))
  }
  // It is settled: which, by how many, and if they were level by whose word.
  function counted() {
    const t = story?.now.tally, o = story?.chapter.beats[t?.at]?.options?.find(o => o.id === t.choice)
    if (!o || !squad?.on || !vote.dataset.of?.startsWith(t.at+' ')) return
    const name = squad.looks.look(+t.who).name
    say({head:t.counts.join('–')+' · '+o.title,time:3.6,line:t.by === 'most' ? '' : t.by === 'revives' ? 'Bằng phiếu: theo '+name+', người cứu đồng đội nhiều nhất' : 'Bằng phiếu: theo '+name+', người vào phòng trước'})
  }
  // Before the game's own keys: 1 to 4 are the weapons at other times.
  addEventListener('keydown',e => {
    const k = ['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code)
    if (k < 0 || vote.hidden || root.hidden || !story?.beat?.options?.[k]) return
    e.stopImmediatePropagation()
    cast(k)
  },true)

  // How a fight stands: which wave, or how long till the next; and at a post
  // which team of its guards.
  // While further teams may still set out he is told for how long, and then
  // that this is the last of them.
  const mins = s => Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
  const which = () => battle.more > 0 ? 'Đợt '+(battle.part+battle.extra)+' · ' : battle.extra ? 'Tốp cuối · ' : battle.parts > 1 ? 'Đợt '+battle.part+'/'+battle.parts+' · ' : ''
  const fight = () => battle.state === 'gap' ? 'Tiếp viện sau '+Math.max(1,Math.ceil(battle.gap))+' giây' : battle.state === 'fight' ? which()+'Còn '+battle.left+' địch'+(battle.more > 0 ? ' · viện binh còn kéo tới trong '+mins(Math.ceil(battle.more)) : '') : ' '
  const guard = c => { const n = c.all; return 'Cụm '+(n-c.teams+1)+'/'+n+' · Còn '+c.few+' lính' }
  // The team that is next, or those who came to win it back, and the task.
  const siege = c => !c ? ' ' : (battle.state === 'fight' || battle.state === 'gap' ? fight()+' · ' : c.guards ? guard(c)+' · ' : '')+battle.camps.ask(c)
  // Of a beat with several places open (story/director.js): how many of them
  // are done with; by one of them, how that one stands.
  const abroad = () => {
    const {beat,now} = story, c = battle.camp, all = beat.open.filter(o => beat.kind !== 'break' || [beat.what].flat().includes(o.id)), n = all.length
    if (c && Math.hypot(c.x-motor.position.x,c.z-motor.position.z) < 75) return c.name+' · '+siege(c)
    return (battle.state === 'calm' ? '' : fight()+' · ')+'Đã phá '+all.filter(o => now.broken[o.id]).length+'/'+n+' căn cứ xung quanh'
  }
  // `from`: where men come from, told by which side of the player it is.
  // `bad`: what it says is lost, in red.
  // While it stands there its sign and its words turn with him.
  let origin = null
  const [sign,title,under] = banner.children
  function say({head, line, time, from, bad = false}) {
    origin = from ? {x:from.x,z:from.z,head} : null
    hide(sign,!origin)
    if (origin) turn()
    else text(title,head)
    text(under,line || ' ')
    hide(under,!line)
    banner.classList.toggle('bad',bad)
    banner.hidden = true
    void banner.offsetWidth
    banner.hidden = false
    gone = time
  }
  function turn() {
    text(title,origin.head+' từ '+side(motor.position,origin,lens.yaw))
    sign.style.transform = `rotate(${bearing(motor.position,origin,lens.yaw).toFixed(2)}rad)`
  }
  function locate(at, edge = 46) {
    p.copy(at).applyMatrix4(camera.matrixWorldInverse)
    const behind = p.z > 0
    p.applyMatrix4(camera.projectionMatrix)
    return place(p.x,p.y,behind,innerWidth,innerHeight,edge)
  }
  function result() {
    if (story) {
      const {now,chapter} = story, minutes = Math.floor(now.time/60), seconds = Math.floor(now.time%60)
      text(card.querySelector('h2'),now.done ? 'Xong chương '+chapter.number : now.late ? story.beat?.kind === 'chase' && !story.beat.limit ? 'Để mất dấu' : 'Hết giờ' : squad?.mates.length ? 'Cả tổ đã gục' : 'Đã gục ngã')
      text(card.querySelector('p'),now.done ? chapter.next : 'Trở lại: '+(chapter.beats[now.save?.at]?.goal ?? 'đầu chương'))
      // The last chapter's ending is worked out from all that was settled.
      const end = now.done && (chapter.ending?.(now.facts) ?? chapter.endings?.[now.choice])
      if (end) { text(card.querySelector('h2'),end.title); text(card.querySelector('p'),end.text) }
      card.classList.toggle('end',!!end)
      redo.lastChild.data = now.done ? 'Chơi lại chương' : 'Thử lại'
      card.classList.toggle('over',!!now.done)
      hide(redo,!!now.done && !!squad?.following)
      hide(onward,!now.done)
      reckon(story)
      return cells([['Hạ gục',tally.kills+battle.kills],['Trúng đầu',tally.heads+battle.heads],['Gục ngã',now.falls+(now.done ? 0 : 1)],['Thời gian',minutes+':'+String(seconds).padStart(2,'0')]])
    }
    const {camps,time} = battle, won = battle.state === 'won', ours = camps.list.length-camps.active().length
    text(card.querySelector('h2'),won ? 'Chiến thắng' : 'Đã gục ngã')
    redo.lastChild.data = won ? 'Vòng '+(battle.round+1)+' khó hơn' : 'Chơi tiếp'
    cells([['Khu đã chiếm',ours+'/'+camps.list.length],['Hạ gục',battle.kills],won ? ['Thời gian',Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0')] : ['Trúng đầu',battle.heads],['Điểm',battle.score.toLocaleString('vi')]])
    text(card.querySelector('p'),!won ? 'Khu đã chiếm và cụm lính đã hạ vẫn giữ nguyên'+' · mất 20% điểm' : battle.record ? 'Kỷ lục mới!' : 'Kỷ lục: '+battle.best.score.toLocaleString('vi')+' điểm · đợt '+battle.best.wave)
  }
  // What hangs on the task: told as it begins and as the time runs short; and
  // how it went, once it is over (story/director.js, `stake`).
  let logged = 0, since = -99
  function stakes({now,chapter}, down) {
    if (now.log.length > logged) since = now.time
    logged = now.log.length
    const over = now.time-since < TOLD && now.log.at(-1), open = now.stake === null ? null : chapter.beats[now.stake].stake
    const ends = open && !mopping(chapter.beats[now.at],now) && now.limit > 0 && now.limit < 30
    // One who is down with others on their feet has time to read it.
    const show = !(down && (!squad?.mates.length || battle.state === 'lost')) && !now.done && (over || open && (down || now.clock < TOLD+5 || ends))
    hide(stake,!show)
    if (!show) return
    const s = over ? chapter.beats[over.at].stake : open, [won,lost,later] = stake.children
    hide(won,!!over && !over.well); hide(lost,!!over && over.well)
    text(won.lastChild,(over ? s.name+': ' : 'Được: ')+s.won)
    text(lost.lastChild,(over ? s.name+': ' : 'Hỏng: ')+s.lost)
    hide(later,!over || !s.later)
    if (over && s.later) text(later,'Việc này sẽ được nhớ · '+s.later)
  }
  // The same for the whole chapter, on the card at its end; or, after the last,
  // who comes home, who does not, and why (`rows` of its ending, story/ten.js).
  // How much evidence there is and how much it takes stands on every one of the
  // others, so that it is known long before it counts.
  function reckon({now,chapter}) {
    const ul = card.querySelector('ul'), rows = now.done && chapter.ending?.(now.facts)?.rows || []
    const all = !now.done ? [] : rows.length ? rows.map(({name,text,well}) => ({name,won:text,lost:text,well})) : [...now.log.map(({at,well}) => ({...chapter.beats[at]?.stake,well})).filter(s => s.name),evidence(now.facts)]
    hide(ul,!all.length)
    ul.replaceChildren(...all.map(({name,won,lost,later,well,sign}) => {
      const li = document.createElement('li'), mark = document.createElement('i'), b = document.createElement('b'), span = document.createElement('span'), small = document.createElement('small')
      li.className = well ? 'won' : sign ? '' : 'lost'
      mark.textContent = sign ?? (well ? '✓' : '✗')
      b.textContent = name
      span.textContent = well ? won : lost
      small.textContent = later ?? ''
      li.append(mark,b,span,small)
      return li
    }))
  }
  function cells(list) {
    card.querySelector('dl').replaceChildren(...list.map(([name,value]) => {
      const cell = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd')
      dt.textContent = name
      dd.textContent = value
      cell.append(dt,dd)
      return cell
    }))
  }
  // The arrow over where to go, its point down on it; out of view it lies on
  // the edge and points the way to turn. Small and faint while he aims.
  function arrow(down, dt) {
    box.floor += (box.low-box.floor)*Math.min(1,dt*12)
    const at = down || story?.now.done || battle.state === 'won' ? null : guide?.goal, show = !!at?.arrow
    hide(goal,!show)
    if (!show) return false
    // Larger on a larger screen.
    const k = Math.min(2,Math.max(1,innerHeight/640))
    // Far off it stands higher, clear of the middle of the picture.
    const away = Math.hypot(at.x-motor.position.x,at.z-motor.position.z)
    const spot = locate(p.set(at.x,at.y+Math.min(26,Math.max(0,away-12)*.11),at.z),36*k+10)
    goal.classList.toggle('dim',guide.dim)
    goal.classList.toggle('out',spot.out)
    goal.style.transform = `translate(${spot.x.toFixed(1)}px,${clear(spot,box,k).toFixed(1)}px)`
    goal.style.setProperty('--turn',(spot.out ? spot.way+Math.PI : 0).toFixed(3)+'rad')
    goal.style.setProperty('--k',k.toFixed(2))
    // The metres stand behind the arrow, whichever way it points.
    goal.style.setProperty('--bx',(spot.out ? -Math.sin(spot.way)*58*k : 0).toFixed(1)+'px')
    goal.style.setProperty('--by',(spot.out ? Math.cos(spot.way)*48*k : -78*k).toFixed(1)+'px')
    text(goal.children[1],away < 950 ? Math.round(away)+' m' : (away/1000).toFixed(1).replace('.',',')+' km')
    return true
  }
  // The post to go for, and how the taking of one goes.
  let led = false
  function posts(down, sought) {
    const {camp} = battle, there = sought && !down && camp && camp !== battle.camps.at && !led
    hide(post,!there)
    if (there) {
      const at = locate(p.set(camp.x,-19.2+7.2,camp.z))
      post.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`
      text(post.children[0],camp.letter)
      text(post.children[1],Math.round(Math.hypot(camp.x-motor.position.x,camp.z-motor.position.z))+' m')
    }
    // In one of the enemy's: what he is at, and how far it is; in the war for
    // the posts, where no line on top says so, also what there is to do.
    const {camps} = battle, c = down ? null : camps?.at, act = c && camps.doing(c), told = act || c && !story && !camps.engaged
    hide(take,!told)
    if (told) {
      text(take.children[0],act ? act.text : camps.ask(c))
      hide(take.children[1],!act)
      if (act) take.querySelector('u').style.transform = `scaleX(${act.share.toFixed(3)})`
    }
    // Over the commander, once he has been seen.
    const man = down ? null : camps?.list.map(c => foes.men[c.chief]).find(m => m?.on && !m.dead && (m.known > .3 || m.seen && m.away < 70))
    hide(star,!man)
    if (man) {
      const at = locate(p.copy(man.march.position).setY(man.march.position.y+2.25))
      star.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`
    }
  }
  // The chapter's name over black, who speaks, what to do and where.
  // Who speaks: the face over the name, in their colour. For the players it is
  // the lead's, the same on every machine.
  let faced = ''
  function face(who) {
    const {looks} = squad ?? {}, look = who === 'Cắt' ? looks?.look(squad.on ? looks.order[0] : undefined) : null, key = who+'|'+(look ? look.who+look.hue : '')
    if (key === faced) return
    faced = key
    const {x,y,colour,style} = faceOf(who,look), i = line.firstChild
    line.style.setProperty('--who',colour)
    i.className = style
    i.firstChild.style.backgroundPosition = x+'% '+y+'%'
    i.getAnimations?.().forEach(a => { a.cancel(); a.play() })
  }
  // How far the one is that he has his hands on; else how many are done.
  const wiping = (b, now, id) => { const n = now.hands?.[id], left = unwiped(b,now).length; return n ? Math.floor(n*100)+'%' : 'Còn '+left+' '+(b.of ?? 'cửa') }
  // What to do at a door, or before the next; `in_`: he is in the one that is open.
  const hiding = (b, now, in_) => { const [s,...more] = unwiped(b,now); return now.hunted ? 'Bị thấy rồi! Chạy khỏi tầm mắt chúng, hoặc hạ cả tốp' : in_ ? 'Đứng yên trong nhà, chờ chúng đi qua' : now.door ? 'Cửa mở rồi, vào mau' : !s ? ' ' : now.hands?.[s.id] ? 'Đang gõ cửa '+Math.floor(now.hands[s.id]*100)+'%' : more.length ? 'Gõ cửa có ánh đèn. Còn '+(more.length+1)+' nhà' : 'Gõ cửa có ánh đèn. Nhà cuối' }
  function tell(down) {
    const {now,beat} = story, dark = now.at <= 0 && !now.done ? Math.min(1,Math.max(0,(story.titled ? 0 : 5.2-now.time)/1.6)) : 0
    hide(veil,dark <= 0)
    if (dark > 0) veil.style.opacity = dark.toFixed(2)
    hide(line,!now.line?.text || down || now.done)
    // What asks for a key keeps clear of it (status.css).
    document.body.classList?.toggle('line-up',!line.hidden)
    if (now.line) { const [who,said] = line.lastChild.children; face(now.line.who); text(who,now.line.who); text(said,now.line.text) }
    stakes(story,down)
    hide(wave,!beat?.goal || down)
    if (beat?.goal) {
      const goal = beat.kind === 'chase' && guide?.quarry?.goal || goalOf(beat,now), over = mopping(beat,now), left = over ? 0 : Math.ceil(now.limit)
      text(wave.children[0],(left > 0 ? mins(left)+' · ' : '')+goal)
      const runs = beat.kind === 'chase' && guide?.quarry
      wave.classList.toggle('late',left > 0 && now.limit < 30 || !!runs && runs.late)
      text(wave.children[1],now.meet ? 'Chờ đồng đội: '+now.meet.n+'/'+now.meet.of+' · '+now.meet.left+' giây' : over ? fight() : beat.kind === 'use' ? Math.floor(now.share*100)+'%' : beat.kind === 'wipe' ? wiping(beat,now,guide?.goal?.id) : beat.kind === 'hide' ? hiding(beat,now,sheltered(now,beat,motor.position.x,motor.position.z)) : runs ? runs.words()
        : beat.open ? abroad() : beat.kind === 'post' || beat.kind === 'break' && beat.post ? siege(battle.camps.list.find(c => c.id === beat.post) ?? battle.camp)
        : beat.part && now.share < 1 ? now.note || beat.part+' '+beat.what.filter(id => !now.broken[id]).length+'/'+beat.what.length
        : beat.kind === 'fight' || beat.kind === 'hold' || (beat.kind === 'boss' || beat.kind === 'break' || beat.kind === 'solve') && beat.force ? fight() : beat.quiet && battle.guards?.words ? battle.guards.words() : now.note || ' ')
    }
    lead(down)
    ask()
    // Those that are open and he is not on his way to, from a way off.
    // Whom he is after, while he has still to find a boat himself.
    const hers = !down && beat?.kind === 'chase' && guide?.quarry?.board && guide.quarry.at
    const seen = down || now.done ? [] : (guide?.seen?.() ?? []).filter(c => Math.hypot(c.x-motor.position.x,c.z-motor.position.z) > 4)
    const open = hers ? [{...hers,letter:'!',name:beat.quarry.name ?? '',up:4}] : seen.length ? seen : down || now.done || !beat?.open || battle.camps.engaged ? [] : [...standing(story,battle),battle.camps.list.find(c => c.id === beat.post)].filter(c => c && c.id !== guide?.goal?.id && Math.hypot(c.x-motor.position.x,c.z-motor.position.z) > 60)
    others.forEach((node,k) => {
      const c = open[k], at = c && locate(p.set(c.x,c.up ? c.y+c.up : -19.2+14,c.z))
      hide(node,!c || at.out)
      if (!c || at.out) return
      node.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`
      node.classList.toggle('kin',!!c.kin)
      text(node.children[0],c.letter)
      text(node.children[1],c.name+' '+Math.round(Math.hypot(c.x-motor.position.x,c.z-motor.position.z))+' m')
    })
    posts(down,beat?.kind === 'post')
  }
  // The key that is of use now (lessons.js), when nothing else is told up here.
  const hint = get('.hint')
  let taught = ''
  function teach(dt, down) {
    const taken = down || [banner,stake,vote,veil,card].some(n => !n.hidden) || root.classList.contains('busy') || root.classList.contains('sided') || !!lessons.busy?.()
    lessons.step(dt,() => lessons.moment({taken,talk:!line.hidden,time:beat}))
    const {now} = lessons, show = !!now && !now.hidden && !taken
    hide(hint,!show)
    if (!show) return
    hint.classList.toggle('well',now.well)
    const key = now.keys.join(' ')+now.text
    if (key === taught) return
    taught = key
    hint.firstChild.replaceChildren(...now.keys.map(k => { const kbd = document.createElement('kbd'); kbd.textContent = k; return kbd }))
    text(hint.lastChild,now.text)
  }
  function draw(dt, off) {
    hide(root,!!off)
    if (off) return
    if (battle.again) { battle.again = false; again() }
    if (battle.onward) { battle.onward = false; if (!card.hidden && !onward.hidden) endless() }
    beat += dt
    if (battle.news) { say(battle.news); battle.news = null }
    if (gone > 0 && (gone -= dt) <= 0) hide(banner,true)
    if (origin && !banner.hidden) turn()
    const {state,down} = battle
    led = arrow(down,dt)
    if (story) { tell(down); recall.step(dt,story.now,down || story.now.done || !card.hidden) }
    else {
    hide(wave,state === 'calm' || down)
    const {camp,camps} = battle
    text(wave.children[0],state === 'won' ? 'Chiến thắng' : state === 'quiet' ? 'Chiếm '+camp?.name : state === 'rest' && camps.engaged ? 'Dọn '+camp?.name : state === 'rest' ? 'Đợt '+(battle.wave+1)+' sau '+Math.max(1,Math.ceil(battle.clock))+' giây' : 'Đợt '+battle.wave)
    text(wave.children[1],(state === 'fight' ? 'Còn '+battle.left+' địch · ' : camps.engaged ? guard(camp)+' · ' : '')+'Khu '+(camps.list.length-camps.active().length)+'/'+camps.list.length+' · '+battle.score.toLocaleString('vi')+' điểm')
    posts(down,true)
    }
    const now = Math.ceil(battle.health)
    hide(life,down)
    const full = Math.ceil(battle.health*battle.tough)
    if (now !== health || full !== points) {
      health = now
      points = full
      text(life.querySelector('strong'),String(full))
      life.classList.toggle('low',now < 35)
      life.querySelector('u').style.transform = `scaleX(${now/HEALTH})`
    }
    // What was just lost stays a moment, lighter, behind the bar.
    const was = late
    late = Math.max(health,late-dt*55)
    if (was !== late || late > health) life.querySelector('em').style.transform = `scaleX(${(late/HEALTH).toFixed(3)})`
    const low = !down && battle.health < 35 ? .32+.12*Math.sin(beat*6) : down ? .55 : 0
    const share = Math.max(battle.hurt*.5,low)
    if (Math.abs(share-shown) > .004) red.style.opacity = shown = share
    arcs.forEach((node,i) => {
      const a = battle.arcs[i]
      hide(node,!a || down)
      if (!a || down) return
      // From the middle of the picture towards who fired, up being ahead.
      const way = Math.atan2(a.at.x-motor.position.x,-(a.at.z-motor.position.z))+lens.yaw
      node.style.transform = `rotate(${way.toFixed(3)}rad)`
      node.style.opacity = Math.max(0,1-a.t/1.6).toFixed(2)
    })
    // In the war for the posts only those who have been seen are pointed at.
    const alive = down ? [] : foes.men.filter(m => m.on && !m.dead && (story && !m.home || m.known > .3))
    marks.forEach((node,i) => {
      const man = alive[i], at = man && locate(p.copy(man.march.position).setY(man.march.position.y+1.2))
      // Those in the picture are for the player to find; the last one is shown.
      const last = man && !man.home && battle.left <= 1 && !man.seen
      hide(node,!man || !at.out && !last)
      if (!man || !at.out && !last) return
      node.classList.toggle('near',man.away < 18)
      node.classList.toggle('dot',!at.out)
      node.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px) rotate(${at.way.toFixed(2)}rad)`
    })
    // Over those who are no riflemen (roles.js), once they are in sight; by
    // name as well while they are near.
    const odd = down ? [] : foes.men.filter(m => m.on && !m.dead && m.role && (m.seen && m.away < 90 || m.known > .3 && !(m.fresh > 0)))
    badges.forEach((node,i) => {
      const man = odd[i], at = man && locate(p.copy(man.march.position).setY(man.march.position.y+(man.role === 'captain' ? 2.75 : 2.2)))
      hide(node,!man || at.out)
      if (!man || at.out) return
      const {name,hue,icon} = ROLES[man.role]
      if (node.kind !== man.role) { node.kind = man.role; node.style.color = hue; node.querySelector('path').setAttribute('d',icon); text(node.children[1],name) }
      node.classList.toggle('far',man.away > 45)
      node.classList.toggle('busy',man.doing > 0)
      node.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`
    })
    // Over guards who wonder, or have just made sure (story/stealth.js).
    const signs = [...battle.signs ?? [],...battle.prowl?.shown ?? []]
    senses.forEach((node,i) => {
      const sign = down ? null : signs[i]
      hide(node,!sign)
      if (!sign) return
      const at = locate(p.copy(sign.at).setY(sign.at.y+2.15))
      node.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`
      node.classList.toggle('sure',sign.sure)
      node.children[0].style.transform = `scaleY(${sign.share.toFixed(2)})`
      text(node.children[1],sign.sure ? '!' : '?')
    })
    bags.forEach((node,i) => {
      const bag = down ? null : kits.list[i]
      hide(node,!bag)
      if (!bag) return
      const at = locate(p.copy(bag.p).setY(bag.p.y+1.05))
      node.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`
      text(node.querySelector('span'),Math.round(bag.p.distanceTo(motor.position))+' m')
    })
    const lost = state === 'lost', show = (lost || !!story?.now.done || state === 'won') && battle.clock > (lost ? 1.8 : 1)
    if (show && !carded) result()
    carded = show
    hide(card,!show)
    if (show && story?.now.done && !redo.hidden) {
      const says = squad?.sure > 0 ? 'Bấm R lần nữa: cả tổ chơi lại' : 'Chơi lại chương', word = redo.lastChild
      if (word.data !== says) word.data = says
    }
    if (down) hide(banner,true)
    if (lessons) teach(dt,down)
  }
  return {draw,root}
}
