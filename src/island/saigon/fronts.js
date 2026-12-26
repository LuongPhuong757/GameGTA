// What stands behind and on Saigon's shopfronts: twelve rooms with depth and
// a few flat things (tools/street/rooms.py), on one sheet of 4 by 4 cells.
// A face that shows one says so in its uv: u from 2 + 2*cell to one more,
// v from 0 at its foot to 1 (the signboards' own cells stay under 1).
import {LinearMipmapLinearFilter,Texture} from 'three'
import {streetFile} from '../../render/kit.js'
import {words} from './signs.js'

export const ROOMS = {pharmacy:0,grocery:1,pho:2,cafe:3,salon:4,clothes:5,phones:6,repair:7,home:8,gold:9,fruit:10,books:11}
export const FRONTS = {cooler:12,shutter:13,gate:14,door:15}
export const frontUV = cell => { const u = 2+2*cell; return [u,0,u+1,0,u+1,1,u,1] }
// Which room each trade of the signboards keeps; the rest eat and drink.
const kept = [['pharmacy',/THUỐC|NHA KHOA|MẮT KÍNH|MỸ PHẨM/],['grocery',/TẠP HÓA|BÁNH MÌ|KIM KHÍ|VẬT LIỆU|ĐIỆN NƯỚC|ĐỒ CHƠI/],['cafe',/CÀ PHÊ|TRÀ SỮA|SINH TỐ|CHÈ|KARAOKE/],['salon',/TÓC/],
  ['clothes',/ÁO DÀI|THỜI TRANG|GIÀY|GIẶT/],['phones',/ĐIỆN THOẠI|INTERNET/],['repair',/XE/],['home',/KHÁCH SẠN|NHÀ NGHỈ|CHO THUÊ|NỘI THẤT/],['gold',/VÀNG/],['fruit',/TRÁI CÂY|HOA/],['books',/PHOTOCOPY|VĂN PHÒNG|SÁCH/]]
const trade = words.map(([name]) => ROOMS[name === 'TIỆM VÀNG' ? 'gold' : name === 'NHÀ SÁCH' ? 'books' : kept.find(([,like]) => like.test(name))?.[0] ?? 'pho'])
export const roomFor = cell => trade[cell%trade.length]

// The sheet, a plain warm light until it is here.
export function frontSheet(low = false) {
  const map = new Texture()
  map.image = typeof ImageData === 'undefined' ? null : new ImageData(new Uint8ClampedArray([235,205,160,255]),1,1)
  map.flipY = false; map.minFilter = LinearMipmapLinearFilter; map.anisotropy = low ? 2 : 4; map.name = 'Saigon · shopfronts'
  map.needsUpdate = true
  map.userData.dynamic = true
  if (typeof fetch === 'function' && typeof createImageBitmap === 'function' && typeof location !== 'undefined')
    fetch(streetFile('rooms.webp')).then(r => r.ok ? r.blob() : Promise.reject(Error('rooms')))
      .then(b => createImageBitmap(b,{colorSpaceConversion:'none',...low ? {resizeWidth:1536,resizeHeight:960,resizeQuality:'medium'} : {}}))
      .then(image => { map.dispose(); map.image = image; map.needsUpdate = true }).catch(() => {})
  return map
}

const DECL = /* glsl */`
uniform sampler2D fronts;
// The picture of a room 4 by 2.5 by 5 m, seen from 4 m before its open side,
// back on the room's own walls: where the line of sight through q meets them.
vec4 frontAt(float cell,vec2 q,vec2 qx,vec2 qy){
  vec2 seen=q;
  float s=1.;
  if(cell<11.5){
    vec3 out_=normalize(vForm);
    vec3 sight=vPoint-cameraPosition;
    vec3 e=vec3(dot(sight,vec3(out_.z,0.,-out_.x))/4.,sight.y/2.5,max(.0001,-dot(sight,out_))/5.);
    vec2 side=(step(vec2(0.),e.xy)-q)/(abs(e.xy)+.000001)*sign(e.xy+vec2(.0000001));
    float t=min(min(side.x,side.y),1./e.z);
    vec3 hit=vec3(q,0.)+e*t;
    s=4./(4.+5.*hit.z);
    seen=.5+(hit.xy-.5)*s;
  }
  seen=clamp(seen,.004,.996);
  vec2 at=vec2(mod(cell,4.),floor(cell/4.));
  vec2 k=vec2(.25,-.25)*max(s,.45);
  return textureGrad(fronts,(at+vec2(seen.x,1.-seen.y))*.25,qx*k,qy*k);
}
`
export function withRooms(material) {
  const from = 'vec4 mark=texture2D(card,vCard);'
  if (!material.fragmentShader.includes(from)) throw Error('Saigon fronts: the shared paint has changed')
  material.fragmentShader = material.fragmentShader.replace('void main(){',() => DECL+'void main(){').replace(from,`
  vec2 cardX=dFdx(vCard),cardY=dFdy(vCard);
  float behind=vCard.x<1.5?-1.:floor((vCard.x-2.+.0001)*.5);
  vec4 mark=behind<0.?textureGrad(card,vCard,cardX,cardY):vec4(frontAt(behind,vec2(clamp(vCard.x-2.-2.*behind,0.,1.),vCard.y),cardX,cardY).rgb,1.);
  `)
  return material
}
