// What stands in the streets of chapter 8 (eight.js) besides the enemy's
// headquarters: in the park a lorry that drowns the squad's radio, and three
// floodlights on masts; on the slanting avenue the station that feeds the
// city; and at the great crossing, where Khôi comes to deal, sandbags.
import {SITES,STREET,out} from '../posts.js'

const work = (id, x, z, more) => ({id,name:'Night '+id,x,z,yaw:0,watch:[],bags:[],barriers:[],tents:[],crates:[],lamps:[],stack:false,w:10,d:10,...more})
// In the park, on open ground between its trees, bags on every side of it.
export const JAMMER = {id:'pha-song',kind:'jammer',x:-236,z:4,y:STREET,yaw:Math.PI/2,w:5,h:5.2,d:2.2,done:'Sóng đã thông'}
const PARK = work('park',-236,4,{w:46,d:46,bags:[[-7,-6,3.6],[6.4,-7,3.6],[-8.6,4.6,3.4,1],[8.4,3.6,3.4,1],[-1.6,9.6,4],[-14.6,-12.6,3.6],[13.6,-13.4,3.6],[1,-15.6,3.4]],crates:[[3.6,8.8]]})
// The floodlights: to be shot out (../blackout.js).
export const LAMPS = [{id:'den-1',x:-252,z:-12},{id:'den-2',x:-223,z:-13},{id:'den-3',x:-239,z:24}]
// And one by which Khôi waits at the crossing: out with it once he has gone back on his word.
export const MEET = {id:'den-4',x:-238.6,z:66}
// Along the avenue: `u` the way it runs, `v` across it.
export const STATION = work('station',-322,-95.4,{yaw:.343,w:46,d:20,boxes:[[-1.6,-3.7]],bags:[[-7.4,1.6,3.4,1],[8.2,-1.4,3.4,1],[2.4,4.6,4],[-15,-2.4,3.4,1],[15.6,2.2,3.4,1],[-3.6,5.6,3]],barriers:[[12,-5],[-12,4.6]],crates:[[5.4,-4.2]]})
// The crossing south of the park, open to all sides.
const CROSS = work('cross',-233,84,{w:40,d:24,bags:[[-9,-2,3.6],[8,-1,3.6],[-5,6,3.6],[6,7,3.6],[-15,4,3.4,1],[14,3,3.4,1]],barriers:[[-12,-6],[12,-7]],crates:[[-10.5,3]]})
export const WORKS = [PARK,STATION,CROSS]
export const BREAKS = [JAMMER]
// Where the levers are, by the hut's long side; and a good way along the
// avenue the stand with the list of quarters.
const at = (u, v) => (p => [p.x,p.z,STREET])(out(STATION,u,v))
export const LEVERS = at(-1.6,-1.75), LIST = at(18.4,-1.6)
// Nhạn before the station (nhan.js): where she stands, which way she goes, and
// what she keeps to.
export const FRONT = at(3,2.6).slice(0,2)
export const NHAN = {first:at(9.5,4.2),yaw:STATION.yaw,exit:at(58,3).slice(0,2),centre:[STATION.x,STATION.z,21]}
// Where the case with the ledger is put down, and Khôi with his back to the
// park, a dozen metres off; `door`: the z he walks away to.
export const DEAL = [-233,81], KHOI = {x:-233,y:STREET,z:68.6,yaw:0,door:47}
// Where the case with the ledger was hidden: by the crate in the park.
export const HIDDEN = [-230.6,14.4]
// The fronts along the park, z from the north on: doors (chalk.js) with a mark on
// each. Those with a ring have someone behind them; `spots`: where one stands to
// wipe it off, clear of the trees at the kerb.
const front = (z, x, mark, id) => ({x:x-.07,z,y:STREET,yaw:-Math.PI/2,mark,...id && {id}})
export const DOORS = [front(-131,-181.32,'ring','vong-1'),front(-112,-181.31,'stroke'),front(-93.9,-186,'ring','vong-2'),front(-78,-186,'stroke'),front(-59,-186.31,'ring','vong-3'),front(-48,-186.3,'stroke'),front(-31,-186.2,'ring','vong-4'),front(-14,-181.22,'stroke')]
export const RINGS = DOORS.filter(d => d.id).map(d => ({id:d.id,on:[d.x-1.3,d.z,STREET]}))
// The men who go from door to door there: where they stand till which share of
// the time is gone (../patrol.js, `visit`), and where they go in the end.
export const CALLERS = {name:'toan-soi-cua',yaw:-Math.PI/2,ends:[[-193.4,-9],[-193.4,-17,.5],[-191.5,-29,.88]],away:[-193.5,44],told:'Đã hạ toán lính soi cửa'}
export const CORNER = [-186,-140]
// Later that night he wants to be let in by some of those doors, one after another
// to the south (eight.js, `hide`). The men who look for him there go down the
// street and back up it, and so on, by one of the doors each time: where they
// turn is far enough from both, or none of it could be done unseen. They set out
// once someone is within `near` of the next: coming after him sooner than towards
// him, and the first time not before he is at the door.
const LONG = 30, ON = 18, STREET_X = -193, AFTER = 22, TOWARDS = 5, FIRST = 2.5
export const lane = ids => ({name:'toan-lung-pho',yaw:-Math.PI/2,ends:[[STREET_X,-161]],away:[STREET_X,-164],told:'Đã hạ toán lính lùng phố',
  legs:ids.map((id,k) => { const [x,z] = RINGS.find(r => r.id === id).on, before = ids[k-1] && RINGS.find(r => r.id === ids[k-1]).on[1]; return {id:'tron-'+id,on:[x,z],way:k%2 ? -1 : 1,near:!k ? FIRST : k%2 ? TOWARDS : AFTER,from:k%2 ? z+LONG : Math.min(z-LONG,(before ?? Infinity)-ON)} })})
export const shelters = (ids, lines) => ids.map((id,k) => ({id:'tron-'+id,door:id,on:RINGS.find(r => r.id === id).on,lines:lines[k]}))
// Where that street begins and where it ends.
export const HEAD = [-196,-128], FOOT = [-197,62]
// Candles along the way he walks: from the start to the park, and from there
// on to the station.
export const CANDLES = [[-206.6,-100],[-206.6,-90],[-206.6,-80],[-206.6,-70],[-210,-60],[-222,-62],[-229,-77],[-237,-94],[-250,-108.4],[-264,-109],[-278,-108],[-290,-109]]

// The headquarters in this chapter alone: only its two inner yards are
// manned, a team of four in each; the commander has the orders on him.
// In its last yard, by the radio where her trace is found (`spot`, eight.js):
// what she sat bound on (traces.js).
export const CHAIR = {kind:'chair',yaw:.9,y:STREET,...out(SITES.find(s => s.id === 'd'),.5,-8.3)}
// The tents one looks into on the way there, where that camp stands open: beside
// one in its outer yard, and one in the next.
export const TENTS = [['leu-1',13.4,91],['leu-2',-4.4,60.2]].map(([id,u,v]) => { const {x,z} = out(SITES.find(s => s.id === 'd'),u,v); return {id,on:[x,z,STREET]} })
export const MANNED = {d:{drawn:70,name:'Trại của Khôi',
  teams:[[[3.4,42.6],[-1.4,37.6],[-9,48],[2.4,50.4]],[[-3.6,12.8],[4.4,10.2],[10,14.6,1],[-1.4,17.6]]],
  // The commander is the second man of the last yard.
  tasks:[{kind:'card',guard:5}]}}
