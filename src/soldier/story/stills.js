// The pictures of the last passage (passage.js), one still each. Till they are
// rendered (tools/film) these stand in for them: a place in the dark, drawn in
// a few strokes, with one light in it. `READY`: those there is a file of.
import {streetFile} from '../../render/kit.js'

export const READY = new Set()
export const fileOf = id => streetFile('last-'+id+'.webp')
const WIDE = 640, HIGH = 360
// Boxes [x, y, w, h, shade], shade 0 black to 1; `glow` [x, y, r, warm].
const legs = (x, y, s) => [[x,y,s,s*.12,.26],[x,y-s*.95,s*.1,s*.95,.24],[x+s*.9,y-s*.95,s*.1,s*.95,.24],[x,y-s*.95,s,s*.3,.22],[x+.02*s,y,s*.08,s*.9,.2],[x+s*.88,y,s*.08,s*.9,.2]]
export const PLACES = {
  door:{glow:[330,70,230,.2],boxes:[[0,300,640,60,.07],[250,50,150,252,.16],[262,60,126,240,.21],[255,55,10,245,.5],[385,55,10,245,.5],[255,52,140,10,.5],[255,288,140,12,.5],[285,120,80,8,.45],[285,190,80,8,.45],[520,240,70,60,.12]]},
  chairs:{glow:[330,60,210,.7],boxes:[[0,270,640,90,.08],[220,205,220,12,.3],[235,217,10,80,.2],[415,217,10,80,.2],...legs(130,250,62),...legs(300,272,62),...legs(470,250,62),[262,196,30,10,.55],[315,196,30,10,.55],[368,196,30,10,.55]]},
  boat:{glow:[470,70,170,.1],boxes:[[0,190,640,170,.1],[210,214,230,24,.24],[196,206,30,12,.24],[430,206,30,12,.24],[300,192,36,26,.36],[350,204,14,10,.5],[370,204,14,10,.5],...[0,1,2,3,4].map(k => [240+34*k,222,5,5,0]),...Array.from({length:17},(_,k) => [36*k+8,150-(k*37%60),4,150,.05])]},
  oars:{glow:[540,120,180,.3],boxes:[[0,290,640,70,.07],[60,40,520,12,.12],[60,40,12,250,.12],[568,40,12,250,.12],[180,70,8,220,.32],[172,62,24,60,.3],[250,70,8,220,.32],[242,62,24,60,.3],...legs(360,240,56),...legs(452,240,56),[362,300,46,5,.45],[456,304,40,5,.45]]},
  cell:{glow:[480,60,150,.15],boxes:[[0,280,640,80,.07],[430,40,90,60,.3],[452,40,6,60,.05],[474,40,6,60,.05],[496,40,6,60,.05],[90,226,220,14,.24],[96,240,10,50,.18],[296,240,10,50,.18],[90,214,60,14,.36],[360,262,24,18,.3]]},
  car:{glow:[430,232,240,1],boxes:[[0,262,640,98,.09],[150,196,240,50,.2],[192,154,150,46,.17],[205,162,56,32,.3],[268,162,60,32,.34],[340,140,8,60,.16],[176,240,44,30,.03],[318,240,44,30,.03],[380,212,14,14,.95],[206,184,52,8,.45]]},
  shelf:{glow:[120,60,180,.4],boxes:[[70,30,500,8,.24],[70,120,500,8,.24],[70,210,500,8,.24],[70,300,500,8,.24],[70,30,8,280,.24],[562,30,8,280,.24],...Array.from({length:30},(_,k) => [96+(k%10)*46,58+Math.floor(k/10)*90,34,60,k%7 === 3 ? .04 : .17+.02*(k%3)]),...Array.from({length:30},(_,k) => [102+(k%10)*46,76+Math.floor(k/10)*90,22,9,k%7 === 3 ? 0 : .5])]},
  bus:{glow:[320,330,260,.5],boxes:[[0,276,640,84,.06],[110,120,430,140,.1],...[0,1,2,3,4,5,6].map(k => [128+57*k,136,44,48,.01]),[160,244,52,36,.02],[430,244,52,36,.02],[292,296,56,40,.42],...[0,1,2,3,4].map(k => [300,302+6*k,34,2,.1])]}
}
export function draw(canvas, id) {
  canvas.width = WIDE; canvas.height = HIGH
  const g = canvas.getContext('2d'), {boxes,glow:[x,y,r,warm]} = PLACES[id]
  g.fillStyle = '#04060a'; g.fillRect(0,0,WIDE,HIGH)
  for (const [a,b,w,h,v] of boxes) { g.fillStyle = `rgb(${Math.round(150*v)},${Math.round(165*v)},${Math.round(190*v)})`; g.fillRect(a,b,w,h) }
  const light = g.createRadialGradient(x,y,4,x,y,r)
  light.addColorStop(0,`rgba(${190+60*warm},${190},${230-140*warm},.34)`); light.addColorStop(1,'rgba(0,0,0,0)')
  g.globalCompositeOperation = 'lighter'; g.fillStyle = light; g.fillRect(0,0,WIDE,HIGH)
  g.globalCompositeOperation = 'source-over'
  const edge = g.createRadialGradient(WIDE/2,HIGH/2,HIGH*.3,WIDE/2,HIGH/2,WIDE*.6)
  edge.addColorStop(0,'rgba(0,0,0,0)'); edge.addColorStop(1,'rgba(0,0,0,.85)')
  g.fillStyle = edge; g.fillRect(0,0,WIDE,HIGH)
}
// What is shown of one: its file if there is one and it can be had, else that.
export function still(id) {
  const canvas = document.createElement('canvas')
  draw(canvas,id)
  if (READY.has(id)) {
    const pic = new Image()
    pic.onload = () => { canvas.width = pic.width; canvas.height = pic.height; canvas.getContext('2d').drawImage(pic,0,0) }
    pic.src = fileOf(id)
  }
  return canvas
}
