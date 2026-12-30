// Chapter 8, "Thành phố tối": Khôi has the city's power cut, and Vy is his.
// All of it is fought in the dark (../blackout.js): what shines there, a
// torch, a floodlight, a flare or a shot, is seen. The squad goes to
// the houses by the park, wipes the chalk off four doors before the men with
// torches come to them, clears the air for its radio, and joins the city's
// grid again (../riddle/grid.js), or does not. There Nhạn waits, who took
// Vy (nhan.js); what stands in the station's log is all that can be said to her. Then Khôi offers Vy for
// the ledger: the real one, a false one, or none; and whatever he is given
// he keeps her: she is taken to the general headquarters of chapter 9. Who has
// not paid is looked for in every street, and hides behind the doors he wiped
// the rings off (`hide`), or is heard and has to fight. See
// director.js for how a chapter is written, dark.js for the ground.
//
// The grid is the one thing here that may be lost for good: the city stays
// dark, and the engineer who holds a switch for him elsewhere is killed
// (`fallen`; `engineer` is then 'dead'). Of what was settled before: the
// ledger read, Khôi has to bargain, or not; the bombs of chapter 5 cleared,
// the island sends a box and a word about the board; the safe of chapter 6
// open, his guards are on the maps (eight-scene.js).
import {HA,LAM} from './saga.js'
import {BREAKS,CALLERS,CANDLES,CHAIR,CORNER,DEAL,DOORS,FOOT,FRONT,HEAD,HIDDEN,JAMMER,LAMPS,LEVERS,LIST,MANNED,MEET,RINGS,TENTS,WORKS,lane,shelters} from './dark.js'
import {scene} from './eight-scene.js'

const SILENT = n => [null,'',null,{for:n}]
// How Vy leaves word, by what lies between them (`trust`, saga.js); he who gave
// up everything for her a moment ago is one she waits for.
const WARM = {trust:['near',null]}, COLD = {trust:['wary','gone'],deal:['fake','refused',null]}, PAID = {trust:['wary','gone'],deal:'real'}
const PARK = {goal:'Lẻn đến dãy nhà còn người, bên công viên',place:'goc-pho',on:CORNER,within:7}
// Those who come once the park has gone quiet, or dark.
const LATE = {goal:'Hạ toán lính tới xem xe phá sóng',force:{waves:1,size:4,shooters:3,skill:.94,roles:['rush','medic']},lines:[['Lính Khôi','Xe phá sóng im rồi. Một toán mang đèn vào công viên xem.']]}
const BLIND = {goal:'Hạ toán lính lùng trong công viên tối',force:{waves:1,size:5,shooters:2,skill:.94,roles:['rush']},lines:[['Cắt','Hết đèn pha, chúng phải tự vào tìm. Cứ thấy đốm đèn pin là bắn.']]}
const TORCHES = ['Cắt','Trong tối, chúng chỉ thấy chỗ vệt đèn rọi tới. Tránh vệt sáng, đi khom, đừng chạy.']
// Those from the bus in chapter 7 show the way: fewer of the enemy on it.
const CANDLE = ['Người trên xe','Anh lính! Bảy người trên xe buýt đây. Chúng tôi thắp nến ngoài thềm, cứ theo nến mà đi.']
const POSTS = ['Cắt','Giấy trong két của Khôi ghi chỗ đặt lính gác. Tôi chấm hết lên bản đồ rồi.',{safe:'open'}]
const sneak = (k, {lines, ...more}) => [['saved',0],[['lost',null],1]].map(([folk,patrol]) => ({kind:'go',save:true,roll:['night',k],when:{folk},...patrol && {patrol},visit:CALLERS,size:5,...PARK,...more,lines:folk === 'saved' ? [CANDLE,...lines] : lines}))
// The doors with a ring on them, in any order, with those men on their way. The
// team counts as one of the two that are about there.
const doors = (k, more) => ({kind:'wipe',save:true,timed:true,cut:true,roll:['night',k],limit:[150,175],lapse:'cham',visit:CALLERS,size:5,...more,goal:'Xóa bốn vòng phấn, trước khi lính vào bắt người',place:'cua',on:[-187.4,-81],spots:RINGS,time:2.5,lines:[
  ['Lính Khôi','Cửa có vạch thì đi qua. Cửa có vòng phấn thì vào.'],
  ['Cắt','Vòng phấn đó tôi khoanh. Để xe quay lại đón họ.'],SILENT(3),
  // What he did, all three times: the report of 4, the door of 7, and this.
  ['Cắt','Tờ báo cáo, vạch phấn, rồi cái vòng này. Lần nào tôi cũng không hỏi.']],
  last:[['Cắt','Đừng mở. Đừng lên tiếng. Tôi chỉ xóa cái vòng thôi.']]})
// The same riddle for all; whoever saved him who knows the grid has it easier, whoever cleared the
// island's bombs has longer for it. Each of the engineers holds a switch for
// him at another station; `last`: what is heard of them if it is lost.
const HELP = [
  {when:{engineer:'power'},who:'tin',level:1,limit:[150,170],reader:'Kỹ sư điện đọc qua bộ đàm',first:[
    ['Kỹ sư điện','Cắt, tôi giữ cầu dao ở trạm bắc, ngắt bớt nhánh cho anh rồi.'],
    ['Kỹ sư điện','Số trên từng đoạn dây phải bằng hoặc lớn hơn mức tải của khu đó.']],
    last:['Kỹ sư điện','Cháy tủ rồi, điện dội về đây! Tôi còn giữ được, anh chạy đi—'],
    after:[['Cắt','Trạm bắc? Trả lời đi.'],SILENT(3),['Cắt','Trạm bắc tắt đèn rồi.']],well:['Kỹ sư điện','Sáng cả thành phố rồi! Giá mà con gái tôi được thấy.']},
  {when:{engineer:'radio',...LAM},who:'ha',level:2,limit:[155,180],reader:'Kỹ sư Hà đọc qua bộ đàm',first:[
    ['Kỹ sư Hà','Hà đây. Tôi giữ cầu dao ở trạm bắc cho anh. Cầu chì chịu được 3,5 giây, không phải 4.']],
    last:['Kỹ sư Hà','Cháy tủ rồi, điện dội về đây! Tôi giữ được 3,5 giây. Chạy ra khỏi trạm đi—'],
    after:[['Cắt','Hà?'],SILENT(3),['Cắt','Ba giây rưỡi. Đúng đến số lẻ.']],well:['Kỹ sư Hà','3,2 giây. Anh còn thừa ba phần mười.']},
  {when:{engineer:'radio',...HA},who:'nguyet',level:2,limit:[155,180],reader:'Kỹ sư sóng đọc qua bộ đàm',first:[
    ['Kỹ sư sóng','Tôi giữ cầu dao ở trạm bắc cho anh rồi. Cứ nối đi.']],
    last:['Kỹ sư sóng','Cháy tủ rồi, điện dội về đây! Tôi còn giữ được. Cắt, chạy đi—'],
    after:[['Cắt','Trạm bắc? Trả lời đi.'],SILENT(3),['Cắt','Trạm bắc tắt đèn rồi.']],well:['Kỹ sư sóng','Điện chạy rồi. Cả phố sáng rồi, anh Cắt!']},
  {when:{engineer:null},level:2,limit:[155,180],reader:'Danh sách khu phố',first:[]}]
const grid = ({when,who,level,limit,reader,first,last}, bombs) => ({kind:'solve',reader,save:true,timed:true,when:{...when,bombs},riddle:'grid',level,limit:bombs === 'clear' ? limit.map(s => s+25) : limit,goal:'Nối lại điện cho cả thành phố',place:'dien',prop:'breaker',on:LEVERS,panel:'bang-dien',panelOn:LIST,
  force:{waves:1,size:4,shooters:2,skill:.92},facts:{grid:'lit',proof:'+1'},
  stake:{name:'Lưới điện',won:'Cả thành phố sáng đèn. Giữ được nhật ký trạm: những đêm cắt điện, ai đã ra lệnh.',lost:who ? 'Nhật ký trạm cháy, điện dội về người giữ cầu dao cho bạn. Trận sau đánh trong tối.' : 'Nhật ký trạm cháy. Trận sau phải đánh trong tối.',later:who ? 'chương 9, 10' : 'chương 9'},lines:[...first,
    ['Cắt','Xoay dây trong tủ cho điện tới từng khu. Danh sách các khu dán ở bảng cách đó một đoạn.']],
  fail:{facts:{grid:'dark',...who && {engineer:'dead',fallen:who}},lines:[]}})
// The night falls again before anyone comes: no order is given over a dead man.
const dark = ({who,last,after}) => ({kind:'talk',when:{grid:'dark',fallen:who ?? null},lines:who ? [last,SILENT(3.5),...after,SILENT(6)]
  : [['Cắt','Cháy cả tủ rồi. Trạm hỏng, trại của Khôi cũng tắt theo.'],['Khôi','Tối cả đôi bên. Công bằng đấy, Cắt.']]})
// The way to him goes by where it is hidden; his men have not been told of it.
const HIDE = {real:'Lấy cuốn sổ giấu trong công viên',fake:'Lấy bìa cuốn sổ giấu trong công viên'}
const fetch = (deal, line) => ({kind:'clear',save:true,when:{deal},patrol:2,captors:2,size:5,goal:HIDE[deal],place:'giau',prop:'case',on:HIDDEN,lines:[['Cắt',line],
  ['Khôi','Hai tốp quanh công viên chưa nhận lệnh của tôi. Cậu tự lo lấy, coi như tôi thử tay cậu.']]})
const LOG = ['Cắt','Nhật ký trạm ghi rõ: "Ngắt điện toàn thành phố, theo lệnh đại tá Khôi". Tôi giữ trang này.']
const PIER = ['Cắt','Còn trang cũ này... "Bến số bốn: ngắt đèn. Theo lệnh đại tá Khôi." Đêm lụt.']
// From the island, if it is still there to send anything; and who would have known.
const ISLE = ['Bác ghi sổ','Dò ngược từ đường ra về tủ thì nhanh hơn. Thùng thuốc là của cả đảo gửi.'], HOLE = ['Cắt','Để tôi dò từng đoạn bằng cây bút chì của bác ấy.']
// Whoever was not got off the island was made to work for them, here.
const HANDS = [['Cắt','Sơ đồ trong cánh tủ mới vẽ lại. Anh kỹ sư điện từng bị đưa tới đây.',{engineer:'radio'}],['Cắt','Máy chỉnh tới số lẻ thứ hai. Hà từng bị đưa tới đây.',{engineer:'power',...LAM}],
  ['Cắt','Trong nắp máy có dòng chữ: "Đo cùng Lâm, bốn năm." Cô kỹ sư sóng từng bị đưa tới đây.',{engineer:'power',...HA}]]
const MORE = ['Cắt','Toán Khôi gọi thêm tới rồi. Nửa cuốn sổ thì không giữ chân được ông ta.',{book:'lost'}]
// To be let in at some of the doors by the park, `ids`, while those who look for
// him go by (dark.js, lane): he took too long over the rings, and fewer of them
// dare to. What is said through the gap.
const FOUR = RINGS.map(r => r.id), TWO = [FOUR[0],FOUR[2]], IN = 'Người trong nhà', OLD = 'Ông cụ trong nhà'
const DOOR = [
  [[IN,'Vào mau. Nãy tôi nhìn qua khe cửa, thấy anh xóa cái vòng.']],
  [[OLD,'Hôm sơ tán anh cũng gõ thế này. Tôi sợ, không dám mở.'],['Cắt','Hôm đó ông đừng mở là đúng.']],
  [[IN,'Ai khoanh cái vòng ngoài cửa, anh biết không?'],['Cắt','Tôi khoanh.'],[IN,'Tôi đoán vậy. Đứng sát tường vào.']],
  [[OLD,'Khuya rồi cậu còn đi đâu?'],['Cắt','Đi đón một người về.'],[OLD,'Đón được thì ghé đây ăn cơm.']]]
const hide = (ids, said, by, lines) => ({kind:'hide',save:true,timed:true,...by,visit:lane(ids),bell:'on-ao',goal:'Gõ cửa xin trốn, chờ toán đèn pin đi qua',place:'cua-tron',on:RINGS[0].on,spots:shelters(ids,said),time:2.4,lines})
// Who has not given it away.
const KEPT = ['fake','refused',null]
const REAL = {id:'real',title:'Đưa cuốn sổ thật'}, FAKE = {id:'fake',title:'Đưa cuốn sổ giả'}, REFUSED = {id:'refused',title:'Từ chối'}
const NO = 'Giữ được sổ. Nhưng ông ta sẽ đưa Vy đi ngay, và bạn phải đánh vào trại đông lính, có kho súng.'
const offer = (book, lines, options, more) => ({kind:'choose',id:'deal',save:true,when:{book},goal:'Chọn: có đưa cuốn sổ cho Khôi để đổi lấy Vy không',lines:lines.map(l => typeof l === 'string' ? ['Khôi',l] : l),options,...more})
// Who made the false book: Lâm, or Hà in his hand; or no one but himself.
const NONE = {lam:['dead',null],ha:['dead',null]}
const trap = (by, size, lines) => ({kind:'fight',save:true,cut:true,when:{deal:'fake',...by},limit:[155,185],flares:15,goal:'Phá vòng vây trước khi chúng khép lại',gift:{kind:'grenade',id:'eight-n'+size+(by.ha === 'alive' ? 'h' : '')},
  force:{waves:2,size,shooters:3,skill:.98,shields:1,roles:['rush','bomber','medic']},lines})

export const eight = {
  title:'Thành phố tối', number:8, left:'Còn 9 giờ', next:'Chương 9: Tổng hành dinh', post:'d', from:[-150,-40], dark:true, knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, manned:MANNED, scene, chalk:DOORS, traces:[CHAIR], power:{post:'d',from:3,again:'cat-lai',lamps:[...LAMPS,MEET],candles:{when:{folk:'saved'},at:CANDLES}},
  beats:[
    {kind:'talk',lines:[
      ['Cắt','Vy, tôi ra khỏi phòng thu rồi. Cô còn nghe được không?'],
      ['Khôi','Nghe được, mà không nói được. Cậu cứ nói, cô ấy thích nghe.']]},
    // Past teams with torches; or under flares, from one dark to the next.
    ...sneak(0,{lines:[TORCHES]}),
    ...sneak(1,{flares:17,lines:[['Cắt','Chúng bắn pháo sáng tìm tôi. Pháo cháy thì nằm im, pháo tắt thì đi.'],TORCHES]}),

    doors(0),doors(1,{flares:17}),

    {kind:'break',save:true,timed:true,roll:['air',0],captors:4,shields:1,goal:'Phá xe phá sóng để nghe được Vy',wake:LATE,what:JAMMER.id,place:'xe-song',on:[JAMMER.x,JAMMER.z],gift:{kind:'tnt',id:'eight-t'},lines:[POSTS,
      ['Cắt','Xe ăng-ten giữa công viên phá đúng kênh của Vy, nên tôi không nghe được cô ấy.']]},
    {kind:'break',save:true,timed:true,roll:['air',1],captors:3,limit:[150,180],goal:'Bắn vỡ ba đèn pha để nghe được Vy',wake:BLIND,what:LAMPS.map(l => l.id),place:'den-pha',on:[JAMMER.x,JAMMER.z],gift:{kind:'grenade',id:'eight-l'},lines:[POSTS,
      ['Cắt','Đèn ăn chung máy phát với xe phá sóng. Vỡ cả ba đèn là nó câm theo, tôi nghe được Vy.']]},

    // Her brother's tune, for as long as she has one.
    {kind:'talk',tune:'vy',when:{brother:['friend','bound']},lines:[
      ['Vy','♪ ♪ ♪',null,{for:4.4}],
      ['Cắt','Vy? ...Đúng từng nốt. Vậy là cô còn sống.']]},
    {kind:'go',save:true,patrol:1,size:5,goal:'Đến trạm điện của thành phố',place:'tram',on:[-292,-106],within:8,lines:[
      ['Cắt','Vào trạm điện mà bị bắt thì mất cả cuốn sổ. Tôi giấu nó dưới thùng đạn ở công viên.'],
      ['Cắt','Vy. Nếu cô nghe thấy, gõ hai tiếng.',{brother:['dead',null]}],
      ['Vy','(Cộc. Cộc.)',{brother:['dead',null]}],
      ['Cắt','Còn sống.',{brother:['dead',null]}],
      ['Cắt','Có đèn thì cả phố thấy lính bắt người. Nối điện trước, rồi tôi đến chỗ cô.']]},
    {kind:'talk',when:{bombs:'clear'},gift:{kind:'medkit',id:'eight-isle'},lines:[ISLE,...HANDS]},
    {kind:'talk',when:{bombs:'lost'},lines:[HOLE]},
    ...HELP.flatMap(h => ['clear',['lost',null]].map(bombs => grid(h,bombs))),
    ...HELP.map(dark),
    {kind:'talk',when:{grid:'lit'},lines:[...HELP.filter(h => h.well).map(h => [...h.well,h.when]),LOG,PIER,
      ['Người mẹ','Đèn sáng rồi! Cả phố đang mở cửa sổ. Họ thấy lính của ai đứng ngoài đường rồi.',{family:'saved'}]]},
    // Nhạn, the youngest, whom he taught (rival.js, nhan.js). She was left out one
    // night when the lamp on the pier went out, which meant that all were home.
    {kind:'go',save:true,rival:'wait',mood:'tense',goal:'Xem ai đứng trước trạm điện',place:'truoc-tram',on:FRONT,within:8,lines:[
      ['Giọng con gái','Em ra bằng cửa sổ. Vẫn nhanh hơn anh.'],
      ['Cắt','...Nhạn. Đứa nhỏ nhất tổ.']]},
    {kind:'talk',rival:'wait',mood:'tense',lines:[
      ['Nhạn','"Đừng bỏ ai lại". Anh dạy em câu đó, rồi anh bỏ em.'],
      ['Cắt','Vy đang ở đâu, Nhạn?'],
      ['Nhạn','Em dắt chị ấy ra cửa sau. Chị ấy không khóc. Rồi ông Khôi bảo em ra chặn anh.']]},
    {kind:'boss',phase:1,save:true,goal:'Đánh lui Nhạn, người bắt Vy đi',place:'truoc-tram',on:FRONT,gift:{kind:'grenade',id:'eight-g'},lines:[
      ['Cắt','Em ấy vẫn lao thẳng như ngày xưa. Né là hụt.']],
      at:[[.45,['Nhạn','Chín ngày em mới về tới nhà. Không ai hỏi một câu.']]]},
    {kind:'boss',phase:2,save:true,timed:true,cut:true,goal:'Hạ Nhạn để hỏi Vy ở đâu',place:'truoc-tram',on:FRONT,lines:[
      ['Nhạn','Đèn ngoài bến tắt là mọi người về đủ rồi. Thế còn em?'],
      ['Cắt','Em ấy ném cả chùm dao. Đứng vào khoảng giữa!']],
      at:[[.6,['Nhạn','Anh nương tay đấy à? Đừng làm thế.']]]},
    {kind:'talk',rival:'down',mood:'sorrow',cut:true,lines:[
      [null,'',null,{for:2.2}],
      ['Nhạn','Chị ấy ở chỗ ông Khôi, giấu đâu em không biết. Ông ấy hứa gì cũng chỉ giữ một nửa.'],
      ['Cắt','Em biết thầy còn sống từ bao giờ?'],['Nhạn','Từ hôm đưa tang. Em tưởng anh cũng biết.']]},
    {kind:'talk',when:{grid:'lit'},rival:'down',mood:'sorrow',cut:true,lines:[
      ['Cắt','Đọc đi. "Bến số bốn: ngắt đèn". Ai ký thì em xem.'],
      [null,'',null,{for:3}],
      ['Nhạn','...Đèn không tự tắt.']]},
    {kind:'talk',when:{grid:'lit'},rival:'down',bare:true,mood:'sorrow',cut:true,lines:[
      ['Cắt','Đèn tắt, anh tưởng em về rồi. Anh đã không đếm lại.'],
      [null,'',null,{for:2.4}],
      ['Nhạn','Chín ngày. Giờ anh hỏi đi.'],
      ['Cắt','...Em có lạnh không?']]},
    {kind:'talk',when:{grid:'lit'},rival:'gone',bare:true,mood:'tender',facts:{nhan:'home'},lines:[[null,'',null,{for:3.4}]]},
    {kind:'talk',when:{grid:['dark',null]},rival:'down',mood:'sorrow',cut:true,lines:[
      ['Cắt','Đèn tắt, anh tưởng em về rồi.'],
      ['Nhạn','Ai chẳng nói thế được. Thế giấy đâu, anh?'],
      [null,'',null,{for:3}]]},
    {kind:'talk',when:{grid:['dark',null]},rival:'gone',mood:'sorrow',facts:{nhan:'lost'},lines:[
      ['Nhạn','Em đi tìm tờ giấy đó đây. Tối quá, anh ạ. Y như đêm ấy.'],
      [null,'',null,{for:4}],
      ['Cắt','Lính Khôi bắn em ấy cách tôi mười bước. Tối quá, chúng tưởng em ấy là tôi.'],
      [null,'',null,{for:3}],
      ['Cắt','Em ấy để lại con dao. Ngày xưa tôi mài cho em ấy.'],
      [null,'',null,{for:4}]]},

    {kind:'talk',tune:'ut',when:{brother:'friend'},gift:{kind:'rocket',id:'eight-b'},lines:[
      ['Cắt','Đầu phố có người huýt sáo. Sai một nốt.',null,{for:4}],
      ['Cắt','Có thùng súng phóng ở đây, trên nắp vẽ con chim cắt.']]},
    // With the whole of it in the squad's hands he has to pay something first.
    ...[['read',['Cả cuốn sổ, lấy Vy. Tôi trả giá trước: tốp gác quanh cậu rút rồi, thùng đồ để lại.',['Cắt','Ông mà phải mặc cả thì cuốn sổ này đáng giá lắm.'],'Ngã tư phía nam công viên. Chỉ có tôi và cô ấy.'],{gift:{kind:'grenade',id:'eight-k'}}],
      [null,['Đổi nhé. Cuốn sổ, lấy Vy. Ngã tư phía nam công viên, chỉ có tôi và cô ấy.']]].map(([book,lines,more]) => offer(book,lines,[
      {...REAL,text:'Giao xong là không ai bắn bạn nữa. Nhưng mất bằng chứng, và chưa biết ông ta giữ lời đến đâu.'},
      {...FAKE,text:'Giữ được bằng chứng. Nhưng ông ta mà nhận ra thì cả trại sẽ kéo đến, và về sau không nương tay.'},
      {...REFUSED,text:NO}],more)),
    offer('lost',['Nửa cuốn thì tôi không mặc cả. Đưa đây, lấy Vy. Ngã tư phía nam công viên.','Tôi gọi thêm một toán rồi, để cậu nghĩ cho nhanh.'],[
      {...REAL,title:'Đưa nửa cuốn sổ thật',text:'Giao xong là không ai bắn bạn nữa. Nhưng đó là tất cả những gì bạn còn giữ được.'},
      {...FAKE,title:'Đưa nửa cuốn sổ giả',text:'Giữ được nửa cuốn thật. Nhưng ông ta đã đọc nửa kia, sẽ nhận ra rất nhanh.'},
      {...REFUSED,text:NO}]),

    // The real one: no shot is fired, and he keeps half of his word.
    fetch('real','Cuốn sổ còn dưới thùng đạn ở công viên. Phải lấy đã.'),
    {kind:'use',timed:true,when:{deal:'real'},goal:HIDE.real,place:'giau',time:4},
    {kind:'go',save:true,timed:true,when:{deal:'real'},scene:'khoi',goal:'Mang cuốn sổ đến chỗ Khôi, đổi lấy Vy',place:'trao',on:DEAL,within:6,lines:[
      ['Cắt','Tôi mang đến đây. Để tôi thấy cô ấy trước.']]},
    // Half of it was no evidence to begin with: with it none is lost.
    ...[[['read',null],{facts:{proof:'-1'}}],['lost',{}]].map(([book,more]) => ({kind:'use',save:true,timed:true,when:{deal:'real',book},scene:'khoi',goal:'Đặt cuốn sổ xuống',place:'trao',prop:'ledger',time:4,...more,lines:[
      ['Vy','Cắt, đừng! Không có nó thì ai tin chúng ta?'],
      ['Cắt','Sổ chép lại được. Cô thì không.',LAM],['Cắt','Lâm chết vì tôi rồi. Cô thì không.',HA]],
      at:[[.6,['Khôi','Hàng thật. Cậu vẫn thật thà như ngày đầu tôi nhận cậu.']]]})),
    {kind:'talk',when:{deal:'real'},scene:'khoi',lines:[
      ['Khôi','Lấy Vy, tôi nói thế. Tôi không nói lúc nào.'],
      ['Khôi','Đêm nay không ai bắn cậu. Lính ở trại tôi rút hết rồi, vào mà tìm.']]},

    // A false one: it goes well for as long as it takes him to turn the pages.
    fetch('fake','Cuốn sổ còn dưới thùng đạn ở công viên. Lấy cái bìa ra, tráo ruột.'),
    {kind:'use',timed:true,when:{deal:'fake'},goal:HIDE.fake,place:'giau',time:4},
    ...[[NONE,[]],[{lam:'alive'},[
      ['Lâm','Tôi chép vội cho anh một cuốn, số sai hết. Chữ của tôi thì ông ta tin, sẽ gọi lính muộn.']]],[{ha:'alive'},[
      ['Hà','Tôi nhái chữ Lâm cho anh một cuốn, riêng số bảy xấu quá tôi sửa lại. Ông ta sẽ tin một lúc.']]]].map(([by,first]) => ({kind:'go',save:true,timed:true,when:{deal:'fake',...by},scene:'khoi',goal:'Mang cuốn sổ giả đến chỗ Khôi, đổi lấy Vy',place:'trao',on:DEAL,within:6,lines:first.length ? first : [['Cắt','Bình thường thôi. Đặt xuống, đón cô ấy, đi.']]})),
    {kind:'use',save:true,timed:true,when:{deal:'fake'},scene:'khoi',goal:'Đặt cuốn sổ giả xuống',place:'trao',prop:'ledger',time:4,lines:[
      ['Khôi','Lùi lại hai bước. Để tôi xem.']],
      at:[[.5,['Khôi','Tốt. Vy, cô đi được rồi.']]]},
    {kind:'talk',when:{deal:'fake'},scene:'khoi',sets:'cat-lai',lines:[
      ['Vy','Cắt... ông ta đang lật tới trang giữa.'],
      ['Khôi','Lâm gạch số bảy hai gạch. Cuốn này chỉ có một. Tắt đèn. Bắt cậu ta.',NONE],
      ['Khôi','Chữ Lâm thật. Nhưng vội quá, số bảy thiếu một gạch. Tắt đèn. Bắt cậu ta.',{lam:'alive'}],
      ['Khôi','Chữ giống lắm. Nhưng số bảy thiếu một gạch. Tắt đèn. Bắt cậu ta.',{ha:'alive'}]]},
    trap(NONE,5,[['Cắt','Chúng kéo cả trại ra đây! Pháo sáng lên là phải ở sau bao cát!']]),
    ...[['Cảm ơn anh, Lâm.',{lam:'alive'}],['Cảm ơn cô, Hà.',{ha:'alive'}]].map(([thanks,by]) => trap(by,4,[['Cắt','Ông ta gọi lính muộn. '+thanks]])),

    // None: she is taken away at once, and the way to her is through his guards.
    {kind:'talk',when:{deal:'refused'},lines:[
      ['Khôi','Vậy thì cô ấy đi ngay bây giờ. Cậu chọn đấy, không phải tôi.']]},
    {kind:'post',save:true,when:{deal:'refused'},goal:'Đánh vào trại của Khôi để tìm Vy',post:'d',gift:{kind:'rocket',id:'eight-r'},lines:[
      ['Cắt','Sân ngoài bỏ trống, hai sân trong còn tám lính. Chỉ huy ở sân cuối, hắn giữ thẻ phòng máy.']],
      at:[[.5,['Khôi','Họ chỉ cần giữ chân cậu mười phút thôi, Cắt.']]]},

    // Who gave what was asked finds the camp left open for that hour, and nobody
    // fires: from tent to tent, and out again at a walk. Else with all of them
    // after him: see below.
    {kind:'wipe',save:true,when:{deal:'real'},goal:'Tìm dấu của Vy trong hai lều ở trại của Khôi',place:'leu',on:TENTS[0].on,of:'lều',spots:TENTS,time:9,lines:[
      ['Cắt','Không ai nổ súng thật. Ông ta giữ đúng một nửa lời hứa.']]},
    ...[{when:{deal:'real'},timed:true},{when:{deal:KEPT},save:true}].map(so => ({kind:'use',...so,goal:'Tìm dấu của Vy trong trại của Khôi',post:'d',spot:[-1.6,-10],place:'radio',prop:'mast',time:6,lines:[
      ['Cắt','Ghế còn ấm. Dây trói vứt dưới sàn. Và một tờ lệnh chuyển người.']],
      at:[[.4,['Cắt','"Phát thanh viên: đưa lên tháp Eiffel, qua ngả Tổng hành dinh." Ký tên: Khôi.']],...[COLD,WARM,PAID].map(so => [.8,['Vy (băng ghi)',so === COLD ? 'Họ đưa tôi về phía tây nam. Tôi để máy ghi chạy. ...Ai nghe được thì báo giúp.' : 'Cắt, họ đưa tôi về phía tây nam. Tôi để máy ghi chạy. Tôi biết anh sẽ đến.',so]])]})),
    {kind:'go',timed:true,when:{deal:'real'},goal:'Rời trại, đi sang Tổng hành dinh',place:'thoat-3',on:[-588,420],within:12,lines:[]},
    // Every way south is watched: back to the doors he wiped the rings off, in the
    // dark, and from one to the next while they go up and down before them.
    // Half a ledger, and there is one more of them; `out`: with flares or without.
    ...[[['read',null],5],['lost',6]].flatMap(([book,size]) => [0,1].flatMap(k => { const by = {roll:['out',k],when:{book,deal:KEPT},size,mood:'tense',...k && {flares:19}}; return [
      {kind:'go',save:true,timed:true,...by,visit:lane(FOUR),goal:'Rời trại, lẻn về dãy nhà đã xóa vòng phấn',place:'day-nha',on:HEAD,within:14,gift:{kind:'smoke',id:'eight-o'+size+k},lines:[MORE,
        ['Cắt','Phố nào về phía nam cũng có lính. Còn mấy nhà tôi xóa vòng phấn, may ra họ nhận ra tôi.'],
        ['Cắt','Lần này tôi gõ cửa để xin vào. Không biết họ có mở không.']]},
      hide(FOUR,DOOR,{...by,unless:'cham'},[]),
      hide(TWO,[DOOR[0],DOOR[2]],{...by,loud:'cham'},[['Cắt','Lúc nãy tôi xóa chậm, lính đến tận cửa. Chắc ít nhà còn dám mở.']])] })),
    // Whoever puts those down is heard: the team that was to close the way south.
    // With a bullet in his shoulder he has fewer about him.
    ...[[['read',null],1,[150,180]],['lost',2,[190,220]]].flatMap(([book,waves,limit]) => [[['free',null],6],['hurt',4]].map(([khoi,size]) => ({kind:'fight',save:true,loud:'on-ao',when:{khoi,book,deal:KEPT},limit,goal:'Hạ toán chặn đường đến Tổng hành dinh',gift:{kind:'grenade',id:'eight-p'+size+waves},force:{waves,size,shields:1,shooters:3,skill:1,roles:['captain','rush','medic']},lines:[
      ['Cắt','Ồn thế này thì cả phố biết. Một toán nữa đang tới chặn lối ra.']]}))),
    {kind:'go',timed:true,unless:'on-ao',when:{deal:KEPT},goal:'Rời khỏi phố, sang Tổng hành dinh',place:'cuoi-pho',on:FOOT,within:9,mood:'still',lines:[
      ['Cắt','Tôi từng khoanh cửa nhà họ. Vậy mà họ vẫn mở cho tôi.']]},
    {kind:'go',loud:'on-ao',when:{deal:KEPT},goal:'Rời khỏi phố, sang Tổng hành dinh',place:'cuoi-pho',on:FOOT,within:9,lines:[
      ['Cắt','Đường thông rồi. Đi, trước khi chúng gọi thêm.']]}
  ]
}
