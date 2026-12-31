// The picture a link to the game shows, and its icons: a still of the opening
// film with the name on it, and the squad's badge (src/soldier/film/falcon.js).
// usage: node tools/share/card.mjs <still.jpg, 1920x1080 with bars of 138>
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {FALCON} from '../../src/soldier/film/falcon.js'
const still = readFileSync(process.argv[2]).toString('base64'), dir = 'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-'
const face = (set, range) => `@font-face{font-family:B;font-weight:800;font-style:italic;unicode-range:${range};src:url(data:font/woff2;base64,${readFileSync(dir+set+'-800-italic.woff2').toString('base64')})}`
const fonts = face('vietnamese','U+0102-0103,U+0110-0111,U+1EA0-1EF9,U+0300-0301,U+0303-0304,U+0308-0309,U+0323')+face('latin','U+0000-00FF')
const b = await chromium.launch({channel:'chrome',headless:true})
const shoot = async (w, h, html, o) => { const p = await b.newPage({viewport:{width:w,height:h}}); await p.setContent(`<style>${fonts}*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;overflow:hidden}</style>`+html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200); await p.screenshot(o); await p.close() }
await shoot(1200,630,`<div style="position:relative;width:1200px;height:630px;background:url(data:image/jpeg;base64,${still}) -305px -109px/1505px auto">
  <div style="position:absolute;inset:0;background:linear-gradient(0deg,#0e0c1ee0,#0e0c1e00 52%)"></div>
  <div style="position:absolute;left:54px;bottom:34px;color:#fff3dc;font:italic 800 150px/1 B">CHIM CẮT<div style="font-size:35px;color:#ffbd75;margin-top:6px">Game bắn súng theo cốt truyện, chơi ngay trên trình duyệt</div></div></div>`,{path:'share/card.jpg',type:'jpeg',quality:86})
for (const n of [16,32,48,512]) await shoot(n,n,`<svg width="${n}" height="${n}" viewBox="-128 -128 256 256" style="display:block;background:#18152f"><path fill="#ffbd75" fill-rule="evenodd" d="${FALCON}" transform="scale(${n < 40 ? 1.16 : 1.02})"/></svg>`,n > 48 ? {path:`share/icon-${n}.jpg`,type:'jpeg',quality:92} : {path:`share/icon-${n}.png`})
await b.close()
