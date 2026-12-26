import test from 'node:test'
import assert from 'node:assert/strict'
import {unroll} from '../src/render/unroll.js'
import {glazing} from '../src/world/uptown/glazing.js'

const flat = s => s.replace(/\s+/g,'')

test('a short loop is written out turn by turn',() => {
  assert.equal(flat(unroll('for(int i=0;i<3;i++){a+=v[i]*float(i);}')),'{a+=v[0]*float(0);}{a+=v[1]*float(1);}{a+=v[2]*float(2);}')
  assert.equal(flat(unroll('for (int row=1; row>=0; row--) { b=row==0?4.:p.row; }')),'{b=1==0?4.:p.row;}{b=0==0?4.:p.row;}')
})
test('named counts are known, a name with two values is not',() => {
  assert.equal(flat(unroll('#define N 2\n#ifndef N\n#define N 8\n#endif\nfor(int i=0;i<N;i++){x+=1.;}')).split('x+=1.').length,3)
  assert.match(unroll('#ifdef A\n#define N 2\n#else\n#define N 8\n#endif\nfor(int i=0;i<N;i++){x+=1.;}'),/for\(/)
})
test('a loop inside a loop',() => {
  assert.equal(unroll('for(int i=0;i<2;i++){for(int k=0;k<3;k++){x+=m[i][k];}}').split('x+=').length,7)
  const s = unroll('for(int i=0;i<90;i++){for(int k=0;k<2;k++){x+=m[i][k];}}')
  assert.match(s,/^for\(int i=0;i<90;i\+\+\)\{\{x\+=m\[i\]\[0\];/)
})
test('a loop left early, a long one, or one that moves its own count stays',() => {
  for (const s of ['for(int i=0;i<4;i++){if(x>1.)break;}','for(int i=0;i<40;i++){x+=1.;}','for(int i=0;i<4;i++){i+=1;}'])
    assert.equal(unroll(s),s)
})
test('the glass of the walls has no loop left',() => {
  assert.match(glazing,/for\s*\(/)
  const s = unroll(glazing)
  assert.doesNotMatch(s,/\bfor\s*\(/)
  assert.equal(s.split('{').length,s.split('}').length)
})
