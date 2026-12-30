// The player's figure for the panel (dress.js), from before and from behind,
// as he will be with what he has just chosen. Drawn by the game's own
// renderer beside the picture, once for each change, and never while playing.
import * as T from 'three'
import {createFigure} from '../soldier/figure.js'

// The picture's size, and how much of the world is in it, in metres.
export const WIDE = 520, HIGH = 440
const TALL = 1.98, LOW = -.03, PAPER = [.965,.925,.835]
const POSE = {speed:0,back:false,twist:0,mode:'ground',vy:0,yaw:0,pitch:0,ready:false,sights:false,kick:0,reload:-1,tuck:0,impact:0,push:0,point:null,glance:0}

export function createMirror(ctx, kit) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), {renderer} = ctx
  canvas.width = WIDE
  canvas.height = HIGH
  let stage = null
  function build() {
    // By day, whatever the hour is out there, and out of the city's shade.
    const u = {...ctx.u,night:{value:0},sun:{value:new T.Vector3(-.42,.62,.66).normalize()},lightCount:{value:0}}
    delete u.openAir
    delete u.solar_actor
    const own = {...ctx,u,flash:{value:0},drench:{value:0},beacon:{value:new T.Vector4()}}
    const figure = createFigure(own,kit), scene = new T.Scene(), target = new T.WebGLRenderTarget(WIDE/2,HIGH,{samples:4})
    figure.shade.visible = false
    figure.dress(0,0)
    figure.step(POSE,0,true)
    scene.add(figure.root)
    const half = TALL/2, side = half*WIDE/2/HIGH, eye = new T.OrthographicCamera(-side,side,half,-half,.1,20)
    stage = {figure,scene,target,eye,bytes:new Uint8Array(WIDE*HIGH*2)}
  }
  let asked = 0
  // `then`: once more when another character has come, who was not here yet;
  // whether there is one to be waited for.
  function show(look, then = null) {
    if (!renderer || ctx.lost) return
    if (!stage) build()
    const {target,bytes,figure,scene,eye} = stage, w = WIDE/2, row = w*4, picture = c.createImageData(w,HIGH)
    const turn = ++asked, late = figure.adorn(look)
    if (then) late?.then(() => { if (turn === asked) { show(look); then() } })
    const before = renderer.getRenderTarget(), clear = renderer.autoClear, alpha = renderer.getClearAlpha(), was = renderer.getClearColor(new T.Color())
    // Set for a picture of its own, not for the screen: the two differ in it.
    renderer.setRenderTarget(target)
    renderer.setClearColor(new T.Color().setRGB(...PAPER,T.LinearSRGBColorSpace),1)
    renderer.autoClear = false
    eye.position.set(0,LOW+TALL/2+.55,6)
    eye.lookAt(0,LOW+TALL/2,0)
    for (const [k,turn] of [.42,Math.PI+.42].entries()) {
      figure.root.rotation.y = turn
      renderer.setRenderTarget(target)
      renderer.clear(true,true,true)
      renderer.render(scene,eye)
      renderer.readRenderTargetPixels(target,0,0,w,HIGH,bytes)
      for (let y = 0; y < HIGH; y++) picture.data.set(bytes.subarray((HIGH-1-y)*row,(HIGH-y)*row),y*row)
      // What the shader leaves in the fourth channel is not how solid it is.
      for (let i = 3; i < picture.data.length; i += 4) picture.data[i] = 255
      c.putImageData(picture,k*w,0)
    }
    renderer.setRenderTarget(before)
    renderer.setClearColor(was,alpha)
    renderer.autoClear = clear
    return !!late
  }
  // For a while there is nothing to be drawn: its picture's memory goes back.
  return {canvas,show,rest() { stage?.target.dispose() }}
}
