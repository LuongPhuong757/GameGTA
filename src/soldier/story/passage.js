// The last passage, after the end of chapter 10 and before the card: what of
// it there is for one who settled things as this one did (saga.js). A plain
// sum of the facts, the same on every machine; it changes none of them, draws
// nothing and says nothing. What is not settled adds nothing to it.
//
// Every choice had two sides, and whichever was left cost somebody something.
// How heavily that weighs hangs on the choice and on what came after; only
// what weighs EARNS has someone who asks. Most were shown at the end of the
// chapter they were made in (coda.js) and are not shown again; of two of them,
// SHOWN, the picture comes back once more. All else is on the wall and nowhere
// else, and what ten.js has told already as well.
import {met} from './director.js'
import {HA,LAM} from './saga.js'

// So much; and the pictures there are.
export const EARNS = 7, SHOWN = ['car','shelf'], PICTURES = SHOWN.length
// Seconds: the way in and out, a picture, the black round them, one who asks
// and the silence after, a hand more, the walk by how full the wall is, and
// the least of it all.
export const TIMES = {edge:2,picture:3,black:1.6,asks:9,hand:3,walk:{bare:26,half:34,full:43},least:35}
// Who is there and what hangs there of people one has never met, by the
// ending: how many stand there, how many pictures, how many of them are taken
// down by now, and whether others than those he brought are there at all.
const NIGHT = {
  truth:{folk:8,strangers:44,home:30,come:true},
  heroes:{folk:8,strangers:44,home:30,come:true},
  witness:{folk:5,strangers:28,home:7,come:true},
  silence:{folk:4,strangers:18,home:0,come:false}
}
export const FULL = .56, BARE = .29

// What became of him who was not got off the island, and who he is.
function engineers(f) {
  const radio = f.held === 'ha' ? 'nguyet' : 'ha', got = f.fallen ?? (f.engineer === 'power' ? 'tin' : f.engineer === 'radio' ? radio : null)
  return {got,other:got && (got === 'tin' ? radio : 'tin')}
}

/* What each side left has cost, those that have weight: {id, choice, chapter,
   weight, picture, asks: who would ask for them, friend: he knows who asks}. */
export function costs(f) {
  const out = [], put = (is, o) => { if (is) out.push(o) }, {got,other} = engineers(f)
  const come = NIGHT[f.end]?.come ?? false, held = f.colonel === 'arrest', never = f.colonel === 'kill'
  // Those who were carried off: he who knows where to can be made to say so,
  // or no one will ever know.
  const carried = held ? -1 : never ? 1 : 0
  // As long as the lie stands, no one will ask why that door is shut.
  put(f.family === 'saved',{id:'door',choice:'first',chapter:1,weight:f.end === 'silence' ? 7 : 5})
  put(f.family === 'lost',{id:'chairs',choice:'first',chapter:1,weight:8+carried,asks:f.boatmen === 'saved' && !held ? 'uncle' : null,friend:true})
  // Without the ferry there is nobody left on that river.
  put(f.boatmen === 'saved',{id:'boat',choice:'port',chapter:3,weight:f.barge === 'lost' ? 7 : 6})
  put(f.boatmen === 'lost',{id:'oars',choice:'port',chapter:3,weight:7,asks:f.family === 'saved' ? 'sister' : null,friend:true})
  // Of one of the two he knows who waits for him.
  put(other && f.bombs === 'clear',{id:'cell',choice:'engineer',chapter:5,weight:(other === 'tin' ? 7 : 6)+carried,asks:come && other === 'tin' && !held ? 'daughter' : null})
  put(f.khoi === 'free',{id:'car',choice:'court',chapter:6,weight:7,asks:come ? 'wife' : null})
  // The tapes are all there is of him, if he is dead.
  put(f.bus === 'stay',{id:'shelf',choice:'bus',chapter:7,weight:f.lam === 'dead' ? 8 : 5})
  put(f.bus === 'on' && f.folk === 'lost',{id:'bus',choice:'bus',chapter:7,weight:9,asks:come ? 'list' : null})
  put(f.air === 'hide' && f.end === 'heroes',{id:'page',choice:'air',chapter:10,weight:8,asks:'thanks',only:true})
  return out
}

/* Who hangs on the wall: {id, n, up: how many still do, slip: 'whole', 'torn'
   or null, whether it says where they are}. */
export function wall(f) {
  const out = [], put = (id, n, up, slip = null) => { if (up !== null) out.push({id,n,up,slip}) }
  const of = (v, gone, home, n) => v === gone ? n : [home].flat().includes(v) ? 0 : null
  const slip = {arrest:'whole',spare:'torn'}[f.colonel] ?? null, {got,other} = engineers(f), taken = other && f.bombs === 'clear'
  // The one all have heard and nobody has seen: a sheet with no face.
  put('vy',1,0)
  put('family',3,of(f.family,'lost','saved',3),f.family === 'lost' ? slip : null)
  put('couple',1,f.family === 'saved' ? 1 : null)
  put('boatmen',2,of(f.boatmen,'lost','saved',2))
  put('sau',1,f.boatmen === 'saved' ? 1 : null)
  put('barge',6,of(f.barge,'lost','saved',6))
  put('ut',1,of(f.brother,'dead',['friend','bound'],1))
  put('pal',1,f.brother === 'friend' ? 1 : null)
  put('man',1,of(f.bombs,'lost','clear',1))
  put(got,1,got ? +!!f.fallen : null)
  put(other,1,other && ['clear','lost'].includes(f.bombs) ? 1 : null,taken ? slip : null)
  if (f.held === 'ha') { put('lam',1,1); put('ha',1,of(f.ha,'dead','alive',1)) } else put('lam',1,of(f.lam,'dead','alive',1))
  put('driver',1,f.khoi === 'free' ? 1 : null)
  put('folk',7,of(f.folk,'lost','saved',f.bus === 'stay' ? 3 : 7))
  // Those on the other side have mothers too.
  put('uniform',f.wing === 'barracks' ? 6 : 2,f.wing ? f.wing === 'barracks' ? 6 : 2 : null)
  return out
}

/* {end; first: 'asker', 'pictures' or null, what comes before the walk or on it;
   pictures: [id]; asker: {id, who} or null; wall; strangers: {n, up}; bare: the
   share of empty places, full: 'bare', 'half' or 'full'; hands: [id], whose
   own hand takes a picture down; folk: how many stand there; police, wipe:
   whether there is that; words: what is said last of all, which `seconds` leaves out} */
export function passage(f) {
  const night = NIGHT[f.end] ?? NIGHT.silence, all = costs(f).filter(c => c.weight >= EARNS)
  const heavy = (a, b) => b.weight-a.weight
  // Of two as heavy the later is asked for.
  const ask = all.filter(c => c.asks).sort((a,b) => heavy(a,b) || b.chapter-a.chapter)[0] ?? null
  const pictures = all.filter(c => c !== ask && SHOWN.includes(c.id)).sort((a,b) => heavy(a,b) || a.chapter-b.chapter).slice(0,PICTURES).sort((a,b) => a.chapter-b.chapter).map(c => c.id)
  const on = wall(f), home = id => on.some(p => p.id === id && !p.up)
  const strangers = {n:night.strangers,up:night.strangers-night.home}
  const n = on.reduce((s,p) => s+p.n,strangers.n), bare = 1-on.reduce((s,p) => s+p.up,strangers.up)/n
  const full = bare >= FULL ? 'bare' : bare < BARE ? 'full' : 'half'
  // She who asks for her brother has her hands full with that.
  const own = [['ut','ut'],['family','mother'],['folk','thao'],['barge','tu'],['man','man']].filter(([p,who]) => home(p) && !(who === 'mother' && ask?.asks === 'sister'))
  // Of the seven of the bus some are home though she who counted them is not.
  const hands = ['vy',...own.map(o => o[1]).slice(0,2)]
  const seconds = Math.max(TIMES.least,TIMES.edge+TIMES.walk[full]+(hands.length-1)*TIMES.hand+(pictures.length ? TIMES.black+pictures.length*TIMES.picture : 0)+(ask ? TIMES.asks : 0))
  return {end:f.end ?? null,first:ask && (ask.friend || !pictures.length) ? 'asker' : pictures.length ? 'pictures' : null,pictures,asker:ask && {id:ask.id,who:ask.asks},wall:on,strangers,bare,full,hands,folk:night.folk,police:f.end === 'truth',wipe:f.deal === 'real',words:WORDS.find(w => met(w.when,f))?.lines ?? [],seconds}
}
// What they ask, the name first. There is no answer to it.
export const ASKS = {
  list:['Người đàn ông','Vợ tôi trên chiếc xe buýt bảy người ở phố bắc. Anh có thấy chiếc xe đó không?'],
  sister:['Người mẹ','Anh cứu cả nhà tôi. Còn anh trai tôi lái thuyền ở bến, anh có gặp không?'],
  uncle:['Người lái thuyền','Nhà em gái tôi ở khu phố trống, không ai về cả. Tôi nói sao với bà ngoại đây?'],
  wife:['Người phụ nữ','Chồng tôi lái xe đi đón người còn ở lại. Anh có thấy xe anh ấy không?'],
  daughter:['Cô gái','Bố tôi vẽ lưới điện thành phố. Tối nào tôi cũng để cửa. Anh có gặp bố tôi không?'],
  thanks:['Ông cụ','Cảm ơn các anh. Mà ai ký tờ báo cáo đó, anh có biết không?']
}
// Who it is that takes a picture down, for him who comes near enough to see it:
// read, not said.
export const HANDS = {
  vy:['Vy','(gỡ tờ giấy tìm "cô đọc tin" xuống)'],
  ut:['Út, em trai Vy','(gỡ tấm ảnh của mình xuống)'],
  mother:['Người mẹ ở khu phố trống','(gỡ tấm ảnh cả nhà mình xuống)'],
  thao:['Người trên xe buýt','(gỡ ảnh bảy người trên xe, từng tấm một)'],
  tu:['Ông cụ lái đò','(gỡ ảnh sáu người trên sà lan, đếm hai lần)'],
  man:['Bác ghi sổ','(gỡ tấm ảnh của mình xuống, bỏ vào túi áo)']
}
// The last word of all, once he has gone past the wall: he who rang at six
// every day, or who has to ask it in his stead. Vy stands there, at the end.
const HERE = {there:true}, SILENT = n => [null,'',null,{for:n}]
const PARTING = [
  {when:{...LAM,lam:'alive'},lines:[['Lâm','Hôm nay tôi gọi muộn. Số đo: không. ...Ăn sáng chưa?'],['Vy','Chưa. Anh Cắt cũng chưa.',null,HERE],['Lâm','Vậy về đi. Tôi để phần cà phê cho cả hai.']]},
  {when:{...LAM,lam:['dead',null]},lines:[['Vy','Qua sáu giờ rồi.',null,HERE],SILENT(3.4),['Cắt','...Ăn sáng chưa?'],['Vy','Chưa. Về thôi, tôi pha cà phê. Ba cốc.',null,HERE]]},
  {when:{...HA,ha:'alive'},lines:[['Cắt','Số đo hôm nay: không. ...Ăn sáng chưa, Vy?'],['Vy','Chưa. Giờ thì tôi ăn được.',null,HERE],['Hà','Đúng đến số lẻ. Về đi, tôi đưa anh tới chỗ Lâm nằm.']]},
  {when:{...HA,ha:['dead',null]},lines:[['Vy','Qua sáu giờ rồi.',null,HERE],SILENT(3.4),['Cắt','Số đo hôm nay: không. ...Ăn sáng chưa?'],['Vy','Chưa. Về thôi, tôi pha cà phê. Bốn cốc.',null,HERE]]}]
// What one passage has that another has not: its pictures, who asks, how full the wall is.
export const shapeOf = p => [p.pictures.join('+') || 'none',p.asker?.who ?? 'nobody',p.full].join(' ')

// So for all but one who asked her to hide that page and to whom she owes
// nothing (ten.js, `trust`), and for him who shot her brother: she stays where she is. In the order of the above.
const HIS = {brother:'dead'}, NOT = {brother:['friend','bound',null]}, WITH = [{...NOT,trust:['near','wary',null]},{...NOT,trust:'gone',air:['all',null]}], ALONE = ['Vy','Anh về trước đi. Tôi ngồi lại đây một lúc.',null,HERE], LATER = ['Vy','Anh đi chuyến trước đi. Tôi đi chuyến sau.',null,HERE]
const apart = (lines, alone, more = []) => lines.map(([one,two,three], k) => [[one,['Vy','Chưa.',null,HERE],three,...more],[one,two,three,alone],[one,SILENT(3),three,...more],[one,two,three,alone]][k])
// Where the city is lost nobody goes home from here: the last line is another;
// and one to whom she owes nothing she does not go with (`LATER`).
const LEAVING = ['Vậy lên thuyền đi. Tôi để phần cà phê cho cả hai.','Chưa. Đi thôi. Chỗ nào có bếp, tôi pha cà phê. Ba cốc.','Đúng đến số lẻ. Đi thôi, thuyền đợi ngoài bến.','Chưa. Đi thôi. Chỗ nào có bếp, tôi pha cà phê. Bốn cốc.']
const STAYS = ['truth','heroes','witness',null]
const home = PARTING.map(p => p.lines), away = home.map((lines,k) => lines.map((l,n) => n === lines.length-1 ? [l[0],LEAVING[k],...l.slice(2)] : l))
const APART = apart(home,ALONE), STAYING = apart(home,ALONE,[ALONE]), LOST = apart(away,LATER,[LATER])
export const WORDS = PARTING.flatMap(({when}, k) => [
  {when:{...when,...WITH[0],end:'silence'},lines:away[k]},{when:{...when,...NOT,trust:'gone',end:'silence'},lines:LOST[k]},{when:{...when,...HIS,end:'silence'},lines:LOST[k]},
  ...WITH.map(so => ({when:{...when,...so,end:STAYS},lines:home[k]})),{when:{...when,...NOT,trust:'gone',air:'hide',end:STAYS},lines:APART[k]},{when:{...when,...HIS,end:STAYS},lines:STAYING[k]}])
