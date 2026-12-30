// The read-out of what is carried and worn, where more lies near by, a gun that could
// be changed for the one in his hands, a wound being bound, the white of a
// stunning grenade, and on a touch screen the buttons for it all.
import {Vector3} from 'three'
import {place} from '../action/hud.js'
import {GUNS} from './guns.js'
import {NADES} from './supply.js'
import {TITLES,WORN,mostOf} from './armour.js'
import {white} from './daze.js'
import './hud.css'

const ITEMS = 4, FAR = 60, DAZED = 6
const LABEL = {grenade:'Nổ',fire:'Lửa',smoke:'Khói',flash:'Choáng'}, KEYS = {grenade:'G',fire:'T',smoke:'B',flash:'V'}
const SHAPES = {vest:'M5 2l4 2h6l4-2 2 6-2 3v10H5V11L3 8z',helmet:'M3 14C3 7 7 3 12 3s9 4 9 11v3h-3l-1-3H7l-1 3H3z'}
// How he stands, as a small figure: on his feet, crouched, lying.
const FIGURES = ['M12 3.2a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8M9 9h6l.8 7h-2l-.4 9h-2.8l-.4-9h-2z','M11 8.2a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8M8 14h6l4 4v7h-2.6v-5.4L13 18.6V21l-5 4H5l3-5.4z','M22 16.4a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8M1 21l11-3.4 7 .4.4 3-7 .8L1 24z']
// `stands`: {low, lower(what)}: how he stands (soldier/stance.js) and its keys. `men`: the
// enemy, to mark those who are stunned.
export function createGearHud(gear, motor, camera, stands, men = []) {
  const root = document.createElement('div')
  root.className = 'gear'
  root.lang = 'vi'
  root.hidden = true
  const row = (key, name, extra = '') => `<button type="button" tabindex="-1" aria-label="${name}" class="${extra}"><kbd>${key}</kbd><small>${name}</small><strong>0</strong></button>`
  root.innerHTML = `${row(1,'Súng','gun')}${row(2,'Súng','gun')}${row(3,'Súng','gun')}${row(4,'Tên lửa','tube')}
    <div class="nades">${NADES.map(k => row(KEYS[k],LABEL[k],'nade '+k)).join('')}</div>
    ${row('X','Dao','dagger')}
    <div class="pair">${row(5,'Băng gạc','aid')}${row(6,'Cứu thương','aid')}</div>
    <div class="pair">${row(7,'TNT','tnt')}${row(8,'Khiên dựng','cover')}</div>
    ${'<div class="item" hidden><i></i><span> </span></div>'.repeat(ITEMS)}
    <div class="item knife" hidden><i></i><span> </span></div>
    <button type="button" tabindex="-1" class="offer" hidden><kbd>F</kbd><b> </b><small> </small></button>
    <div class="worn" role="img">${WORN.map(k => `<i class="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="all" d="${SHAPES[k]}"/><path class="left" d="${SHAPES[k]}"/></svg><b> </b></i>`).join('')}</div>
    ${'<div class="dazed" hidden><s></s></div>'.repeat(DAZED)}
    <div class="stands"><svg viewBox="0 0 26 28" aria-hidden="true"><path/></svg>${[['Q','◀'],['C','Ngồi'],['Z','Nằm'],['E','▶']].map(([k,name]) => `<button type="button" tabindex="-1" aria-label="${{Q:'Nghiêng trái',E:'Nghiêng phải'}[k] ?? name}"><b>${name}</b></button>`).join('')}</div>
    <div class="aiding" hidden><b> </b><div><u></u></div><small> </small></div>
    <div class="fuse" hidden><b> </b><div><u></u></div></div>`
  // Off-white, and never flickering: under the menus, over all the rest.
  const blind = document.createElement('div')
  blind.className = 'gear-blind'
  blind.hidden = true
  blind.setAttribute('aria-hidden','true')
  document.body.append(root,blind)
  root.classList.toggle('touch',matchMedia('(pointer: coarse)').matches)
  const get = q => root.querySelector(q), all = q => [...root.querySelectorAll(q)]
  const guns = all('.gun'), tube = get('.tube'), nades = NADES.map(k => get('.nade.'+k)), worn = WORN.map(k => get('.worn .'+k)), stars = all('.dazed'), aids = all('.aid'), tnt = get('.tnt'), cover = get('.cover'), fuse = get('.fuse'), items = all('.item:not(.knife)'), blade = get('.dagger'), mark = get('.item.knife'), offer = get('.offer'), aiding = get('.aiding'), p = new Vector3()
  const own = (node, type, act) => node.addEventListener(type,e => { e.preventDefault(); e.stopPropagation(); act(e) })
  nades.forEach((node,k) => {
    own(node,'pointerdown',() => gear.wield(NADES[k]))
  })
  own(blade,'pointerdown',() => gear.wield('knife'))
  guns.forEach((node,k) => own(node,'pointerdown',() => gear.draw(k)))
  own(tube,'pointerdown',() => gear.hold(gear.weapon === 'rocket' ? 'rifle' : 'rocket'))
  aids.forEach((node,k) => own(node,'pointerdown',() => gear.heal(k ? 'medkit' : 'bandage')))
  own(tnt,'pointerdown',() => gear.plant())
  own(cover,'pointerdown',() => gear.trench())
  own(offer,'pointerdown',() => { gear.wants = true })
  // A rare gun, or armour of the best: worth a mark from afar.
  const best = l => l.kind === 'gun' ? !!GUNS[l.item.id].rare : l.item?.level === 3
  const [toLeft,crouch,prone,toRight] = all('.stands button'), figure = get('.stands path')
  own(crouch,'pointerdown',() => stands.lower('crouch'))
  own(prone,'pointerdown',() => stands.lower('prone'))
  for (const [node,way] of [[toLeft,-1],[toRight,1]]) {
    own(node,'pointerdown',e => { node.setPointerCapture?.(e.pointerId); gear.leaning = way })
    for (const type of ['pointerup','pointercancel','lostpointercapture']) own(node,type,() => { if (gear.leaning === way) gear.leaning = 0 })
  }
  const was = {}
  const set = (key, value, act) => { if (was[key] !== value) act(was[key] = value) }
  const count = (key, node, n) => set(key,n,v => { node.lastChild.textContent = v; node.classList.toggle('none',!v) })
  function draw(off) {
    set('off',!!off,v => { root.hidden = v })
    const pale = off ? 0 : white(gear.dazed.left,gear.dazed.full)
    set('pale',Math.round(pale*50)/50,v => { blind.hidden = !v; blind.style.opacity = v })
    if (off) { gear.leaning = 0; return }
    set('stance',stands.low.stance,v => { figure.setAttribute('d',FIGURES[v]); crouch.classList.toggle('on',v === 1); prone.classList.toggle('on',v === 2) })
    set('leaned',Math.round(stands.low.lean*12),v => { figure.parentNode.style.transform = `rotate(${v}deg)` })
    const {pouch:{now},rack} = gear, rocket = gear.weapon === 'rocket'
    guns.forEach((node,k) => {
      const s = rack.slots[k], g = s && GUNS[s.id]
      set('name'+k,g?.name ?? 'Trống',v => { node.children[1].textContent = v; node.classList.toggle('none',!g) })
      set('left'+k,!s ? '' : s.rounds+s.left,v => { node.lastChild.textContent = v })
      set('on'+k,gear.weapon === 'rifle' && rack.now === k,v => node.classList.toggle('on',v))
      set('out'+k,!!s && s.rounds+s.left < 1,v => node.classList.toggle('out',v))
    })
    count('r',tube,now.rocket)
    set('ron',rocket,v => tube.classList.toggle('on',v))
    NADES.forEach((k,i) => count('g'+k,nades[i],now[k]))
    set('nade',gear.weapon === 'nade' ? gear.nade : null,v => nades.forEach((node,i) => node.classList.toggle('on',NADES[i] === v)))
    set('gon',gear.held,v => nades.forEach(node => node.classList.toggle('held',v)))
    // The dagger: in his belt, or how far off it lies.
    const {knife} = gear, lies = knife.flying?.rest
    set('dagger',knife.home ? '1' : lies ? Math.round(knife.far)+'m' : '…',v => { blade.lastChild.textContent = v; blade.classList.toggle('none',v !== '1') })
    set('blade',gear.weapon === 'knife',v => blade.classList.toggle('on',v))
    set('dry',rack.dry && knife.home,v => blade.classList.toggle('needed',v))
    let spot = null
    if (lies) {
      p.copy(knife.flying.p).setY(knife.flying.p.y+.45).applyMatrix4(camera.matrixWorldInverse)
      const behind = p.z > 0
      p.applyMatrix4(camera.projectionMatrix)
      spot = place(p.x,p.y,behind,innerWidth,innerHeight,46)
      const text = 'Dao · '+Math.round(knife.far)+' m'
      if (mark.lastChild.textContent !== text) mark.lastChild.textContent = text
      mark.style.transform = `translate(${spot.x.toFixed(1)}px,${spot.y.toFixed(1)}px)`
    }
    if (mark.hidden !== !spot) mark.hidden = !spot
    // What he wears, how good it is, and how much of it is left.
    WORN.forEach((k,i) => {
      const o = gear.armour[k], node = worn[i]
      set(k,o?.level ?? 0,v => { node.dataset.level = v; node.lastChild.textContent = v || ''; node.title = TITLES[k] })
      set(k+'left',o ? Math.ceil(o.left/mostOf(k,o.level)*20)*5 : 0,v => node.querySelector('.left').style.clipPath = `inset(${100-v}% 0 0 0)`)
    })
    set('struck',gear.armour.hit > .4,v => worn[0].parentNode.classList.toggle('hit',v))
    count('b',aids[0],now.bandage)
    count('m',aids[1],now.medkit)
    count('t',tnt,now.tnt)
    count('c',cover,now.cover)
    // TNT burning near by; or something before him that it would break.
    const lit = gear.fuse, may = !lit && gear.mark
    if (fuse.hidden !== !(lit || may)) fuse.hidden = !(lit || may)
    if (lit || may) {
      set('fuse',lit ? (lit.close ? 'Chạy xa ra! ' : 'TNT nổ sau ')+Math.max(1,Math.ceil(lit.t)) : now.tnt ? 'Bấm 7 để đặt TNT' : 'Cần TNT để phá',v => { fuse.children[0].textContent = v })
      set('close',!!lit?.close,v => fuse.classList.toggle('close',v))
      fuse.querySelector('u').style.transform = `scaleX(${lit ? Math.max(0,lit.t/lit.all).toFixed(3) : 0})`
      set('burning',!!lit,v => { fuse.children[1].hidden = !v })
    }
    set('aid',gear.aid?.kind ?? null,v => { aids[0].classList.toggle('on',v === 'bandage'); aids[1].classList.toggle('on',v === 'medkit') })
    // A gun at his feet.
    const l = gear.offer
    if (offer.hidden !== !l) offer.hidden = !l
    if (l) {
      const g = GUNS[l.item.id]
      set('offer',l.item.id+rack.now+rack.slots.map(s => s?.id).join(),() => {
        offer.children[1].textContent = 'Nhặt '+g.name
        const slot = g.kind === 'side' ? 2 : rack.now < 2 ? rack.now : rack.last, old = rack.slots[slot]
        offer.children[2].textContent = old ? 'đổi '+GUNS[old.id].name : ''
        offer.classList.toggle('rare',!!g.rare)
      })
    }
    // A wound being bound.
    const {aid} = gear
    if (aiding.hidden !== !aid) aiding.hidden = !aid
    if (aid) {
      set('aiding',aid.kind,v => { aiding.children[0].textContent = v === 'medkit' ? 'Đang dùng túi cứu thương' : 'Đang băng bó'; aiding.lastChild.textContent = v === 'medkit' ? 'Đứng yên, bị bắn trúng là phải làm lại' : '' })
      aiding.querySelector('u').style.transform = `scaleX(${Math.min(1,aid.t/aid.time).toFixed(3)})`
    } else was.aiding = null
    // Over those who are stunned: how much longer.
    const out = men.filter(m => m.on && !m.dead && m.daze > .1).slice(0,DAZED)
    stars.forEach((node,i) => {
      const m = out[i]
      let at = null
      if (m) {
        p.copy(m.march.position).setY(m.march.position.y+2.2).applyMatrix4(camera.matrixWorldInverse)
        const behind = p.z > 0
        p.applyMatrix4(camera.projectionMatrix)
        at = place(p.x,p.y,behind,innerWidth,innerHeight,46)
      }
      const hide = !at || at.out
      if (node.hidden !== hide) node.hidden = hide
      if (hide) return
      node.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`
      node.style.setProperty('--left',Math.min(1,m.daze/5.5).toFixed(2))
    })
    // What he has room for, the nearest first. What heals has a mark of its
    // own (soldier/status.js). Behind a door that stands ajar he has none of it to go to.
    const near = stands.hid ? [] : gear.loot.list.filter(l => l.kind !== 'bandage' && l.kind !== 'medkit' && (l.kind === 'gun' || (WORN.includes(l.kind) ? gear.armour.better(l.item) : l.gun || l.armour || Object.entries(l.holds).some(([k,n]) => n && (k === 'ammo' ? rack.short : gear.pouch.room(k))))))
      .map(l => ({l,d:l.p.distanceTo(motor.position)}))
      .filter(o => o.d < (o.l.near ?? (best(o.l) ? FAR : o.l.item ? 30 : FAR))).sort((a,b) => a.d-b.d)
    items.forEach((node,i) => {
      const o = near[i]
      let at = null
      if (o) {
        p.copy(o.l.p).setY(o.l.p.y+1.1).applyMatrix4(camera.matrixWorldInverse)
        const behind = p.z > 0
        p.applyMatrix4(camera.projectionMatrix)
        at = place(p.x,p.y,behind,innerWidth,innerHeight,46)
        // Off the picture only a box is worth a mark, or a rare gun.
        if (at.out && o.l.kind !== 'box' && !best(o.l)) at = null
      }
      if (node.hidden !== !at) node.hidden = !at
      if (!at) return
      node.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`
      const named = o.l.kind === 'gun' ? GUNS[o.l.item.id].name : o.l.item ? (o.l.kind === 'vest' ? 'Giáp ' : 'Mũ ')+o.l.item.level : '', text = (named && named+' · ')+Math.round(o.d)+' m'
      if (node.lastChild.textContent !== text) node.lastChild.textContent = text
      const look = o.l.kind === 'gun' ? best(o.l) ? 'item rare' : 'item arm' : o.l.item ? 'item guard'+(best(o.l) ? ' top' : '') : 'item'
      if (node.className !== look) node.className = look
    })
  }
  return {draw,root,blind}
}
