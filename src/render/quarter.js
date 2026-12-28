// The city's power by quarters of some two hundred metres: as `mains` goes
// from 0 to 1 they light up one after another, and go out so too; at 0 all
// are dark, at 1 none is. Once for the shaders and once for all else.
export const WIDE = 210, DEEP = 170
export const quarterCode = `float quarter(vec2 at,float mains){ vec2 c=floor(at/vec2(210.,170.)); return clamp((mains-mod(c.x*3.+c.y*5.,8.)*.1125)*10.,0.,1.); }
`
export function quarter(x, z, mains) {
  const n = Math.floor(x/WIDE)*3+Math.floor(z/DEEP)*5
  return Math.max(0,Math.min(1,(mains-(n%8+8)%8*.1125)*10))
}
