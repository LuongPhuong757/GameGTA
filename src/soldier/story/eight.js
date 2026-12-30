// Chapter 8, "Thành phố tối": Khôi has the city's power cut, and Vy is his.
// All of it is fought in the dark (../blackout.js): what shines there, a
// torch, a floodlight, a flare or a shot, is seen. The squad goes to
// the houses by the park, wipes the chalk off four doors before the men with
// torches come to them, clears the air for its radio, and joins the city's
// grid again (../riddle/grid.js), or does not. There Nhạn waits, who took
// Vy (nhan.js); what stands in the station's log is all that can be said to her. Then Khôi offers Vy for
// the ledger: the real one, a false one, or none; and whatever he is given
// he keeps her: she is taken to the general headquarters of chapter 9. See
// director.js for how a chapter is written, dark.js for the ground.
//
// The grid is the one thing here that may be lost for good: the city stays
// dark, and the engineer who holds a switch for him elsewhere is killed
// (`fallen`; `engineer` is then 'dead'). Of what was settled before: the
// ledger read, Khôi has to bargain, or not; the bombs of chapter 5 cleared,
// the island sends a box and a word about the board; the safe of chapter 6
// open, his guards are on the maps (eight-scene.js).
import {HA,LAM} from './saga.js'
import {BREAKS,CALLERS,CANDLES,CHAIR,CORNER,DEAL,DOORS,FRONT,HIDDEN,JAMMER,LAMPS,LEVERS,LIST,MANNED,MEET,RINGS,WORKS} from './dark.js'
import {scene} from './eight-scene.js'

const SILENT = n => [null,'',null,{for:n}]
// How Vy leaves word, by what lies between them (`trust`, saga.js); he who gave
// up everything for her a moment ago is one she waits for.
const WARM = {trust:['near',null]}, COLD = {trust:['wary','gone'],deal:['fake','refused',null]}, PAID = {trust:['wary','gone'],deal:'real'}
const PARK = {goal:'Lẻn tới dãy nhà còn người, bên công viên',place:'goc-pho',on:CORNER,within:7}
// Those who come once the park has gone quiet, or dark.
const LATE = {goal:'Hạ toán lính tới xem xe phá sóng',force:{waves:1,size:4,shooters:3,skill:.94,roles:['rush','medic']},lines:[['Cắt','Xe tắt sóng là chúng biết ngay. Một toán soi đèn chạy vào công viên, nằm chờ chúng tới gần.']]}
const BLIND = {goal:'Hạ toán lính lùng trong công viên tối',force:{waves:1,size:5,shooters:2,skill:.94,roles:['rush']},lines:[['Cắt','Hết đèn pha, chúng phải tự vào tìm. Cứ thấy đốm đèn pin là bắn.']]}
const TORCHES = ['Cắt','Trong tối, chúng chỉ thấy chỗ vệt đèn rọi tới. Tránh vệt sáng, đi khom, đừng chạy.']
// Those from the bus in chapter 7 show the way: fewer of the enemy on it. As
// many as there are of CANDLES.
const CANDLE = ['Cô Thảo','Anh lính! Mười hai ngọn nến ngoài thềm, tôi đếm rồi. Cứ theo nến mà đi.']
const NOBODY = [['Cắt','Không ngọn nến nào. Không còn ai đứng đếm.',{folk:'lost',bus:'stay'}],['Cắt','Không ngọn nến nào. Nhà nào còn người cũng không dám thắp.',{folk:'lost',bus:['on',null]}]]
const POSTS = ['Cắt','Giấy trong két của Khôi ghi chỗ đặt lính gác. Tôi chấm hết lên bản đồ rồi.',{safe:'open'}]
const sneak = (k, {lines, ...more}) => [['saved',0],[['lost',null],1]].map(([folk,patrol]) => ({kind:'go',save:true,roll:['night',k],when:{folk},...patrol && {patrol},visit:CALLERS,size:5,...PARK,...more,lines:folk === 'saved' ? [CANDLE,...lines] : [...NOBODY,...lines]}))
// The doors with a ring on them, in any order, with those men on their way. The
// team counts as one of the two that are about there.
const doors = (k, more) => ({kind:'wipe',save:true,timed:true,cut:true,roll:['night',k],limit:[150,175],visit:CALLERS,size:5,...more,goal:'Xóa bốn vòng phấn, trước khi lính vào bắt người',place:'cua',on:[-187.4,-81],spots:RINGS,time:2.5,lines:[
  ['Lính Khôi','Cửa có vạch thì đi qua. Cửa có vòng phấn thì vào.'],
  ['Cắt','Vòng phấn đó tôi khoanh. Để xe quay lại đón họ.'],SILENT(3),
  ['Cắt','Xóa hết, trước khi chúng tới cửa kế tiếp.']],
  last:[['Cắt','Đừng mở. Đừng lên tiếng. Tôi chỉ xóa cái vòng thôi.']]})
// The same riddle for all; whoever saved Tín has it easier, whoever cleared the
// island's bombs has longer for it. Each of the engineers holds a switch for
// him at another station; `last`: what is heard of them if it is lost.
const HELP = [
  {when:{engineer:'power'},who:'tin',level:1,limit:[150,170],reader:'Kỹ sư Tín đọc qua bộ đàm',first:[
    ['Kỹ sư Tín','Cắt, Tín đây. Tôi giữ cầu dao Mướp ở trạm bắc, ngắt bớt nhánh cho anh rồi.'],
    ['Kỹ sư Tín','Số trên từng đoạn dây phải bằng hoặc lớn hơn mức tải của khu đó.']],
    last:['Kỹ sư Tín','Cháy tủ rồi, điện dội về đây! Tôi giữ con Mướp lại, anh chạy đi—'],
    after:[['Cắt','Tín?'],SILENT(3),['Cắt','Trạm bắc tắt đèn rồi.']],well:['Kỹ sư Tín','Mướp, Mun, Vàng. Sáng đủ cả ba.']},
  {when:{engineer:'radio',...LAM},who:'ha',level:2,limit:[155,180],reader:'Kỹ sư Hà đọc qua bộ đàm',first:[
    ['Kỹ sư Hà','Hà đây. Tôi giữ cầu dao ở trạm bắc cho anh. Cầu chì chịu được 3,5 giây, không phải 4.']],
    last:['Kỹ sư Hà','Cháy tủ rồi, điện dội về đây! Tôi giữ được 3,5 giây. Chạy ra khỏi trạm đi—'],
    after:[['Cắt','Hà?'],SILENT(3),['Cắt','Ba giây rưỡi. Đúng tới số lẻ.']],well:['Kỹ sư Hà','3,2 giây. Anh còn thừa ba phần mười.']},
  {when:{engineer:'radio',...HA},who:'nguyet',level:2,limit:[155,180],reader:'Kỹ sư Nguyệt đọc qua bộ đàm',first:[
    ['Kỹ sư Nguyệt','Nguyệt đây. Tôi xin lỗi cái cầu dao ở trạm bắc rồi, giờ tôi giữ nó cho anh.']],
    last:['Kỹ sư Nguyệt','Cháy tủ rồi, điện dội về đây! ...Ngoan nào, ngoan nào. Cắt, chạy đi—'],
    after:[['Cắt','Nguyệt?'],SILENT(3),['Cắt','(đóng cửa tủ lại) Xin lỗi nhé.']],well:['Kỹ sư Nguyệt','Nó chạy rồi. Cảm ơn mày nhé. Cảm ơn cả anh.']},
  {when:{engineer:null},level:2,limit:[155,180],reader:'Danh sách khu phố',first:[]}]
const grid = ({when,who,level,limit,reader,first,last}, bombs) => ({kind:'solve',reader,save:true,timed:true,when:{...when,bombs},riddle:'grid',level,limit:bombs === 'clear' ? limit.map(s => s+25) : limit,goal:'Nối lại điện cho cả thành phố',place:'dien',prop:'breaker',on:LEVERS,panel:'bang-dien',panelOn:LIST,
  force:{waves:1,size:4,shooters:2,skill:.92},facts:{grid:'lit',proof:'+1'},
  stake:{name:'Lưới điện',won:'Cả thành phố sáng đèn. Thêm một bằng chứng.',lost:who ? 'Điện dội về người giữ cầu dao cho bạn. Trận sau đánh trong tối.' : 'Mất một bằng chứng. Trận sau phải đánh trong tối.',later:who ? 'chương 9, 10' : 'chương 9'},lines:[...first,
    ['Cắt','Hạ bọn canh trước đã. Rồi xoay dây trong tủ cho điện chạy tới từng khu.'],
    ['Cắt','Danh sách các khu dán ở bảng cách tủ một đoạn. Người ở tủ tả, người ở bảng đọc.']],
  fail:{facts:{grid:'dark',...who && {engineer:'dead',fallen:who}},lines:[]}})
// The night falls again before anyone comes: no order is given over a dead man.
const dark = ({who,last,after}) => ({kind:'talk',when:{grid:'dark',fallen:who ?? null},lines:who ? [last,SILENT(3.5),...after,SILENT(6)]
  : [['Cắt','Cháy cả tủ rồi. Trạm hỏng, trại của Khôi cũng tắt theo.'],['Khôi','Tối cả đôi bên. Công bằng đấy, Cắt.']]})
// The way to him goes by where it is hidden; his men have not been told of it.
const HIDE = {real:'Lấy cuốn sổ giấu trong công viên',fake:'Lấy bìa cuốn sổ giấu trong công viên'}
const fetch = (deal, line) => ({kind:'clear',save:true,when:{deal},patrol:2,captors:2,size:5,goal:HIDE[deal],place:'giau',prop:'case',on:HIDDEN,lines:[['Cắt',line],
  ['Khôi','Hai tốp quanh công viên chưa nhận lệnh của tôi. Cậu tự lo lấy, coi như tôi thử tay cậu.']]})
const LOG = ['Cắt','Nhật ký trạm ghi rõ: "Cắt điện toàn thành phố theo lệnh đại tá Khôi". Tôi giữ trang này.']
const PIER = ['Cắt','Còn trang cũ này... "Bến số bốn: ngắt đèn. Theo lệnh đại tá Khôi." Đêm lụt.']
// From the island, if it is still there to send anything; and who would have known.
const ISLE = ['Bác Mẫn','Mẫn đây. Dò ngược từ đường ra về tủ thì nhanh hơn. Thùng thuốc là của cả đảo gửi.'], HOLE = ['Cắt','Để tôi dò từng đoạn bằng bút chì của bác Mẫn.']
// Whoever was not got off the island was made to work for them, here.
const HANDS = [['Cắt','Nhãn này mới viết: "Mướp". Tín từng ở đây.',{engineer:'radio'}],['Cắt','Máy chỉnh tới số lẻ thứ hai. Hà từng ở đây.',{engineer:'power',...LAM}],
  ['Cắt','Có mẩu giấy trong máy: "Xin lỗi mày." Nguyệt từng ở đây.',{engineer:'power',...HA}]]
const MORE = ['Cắt','Toán Khôi gọi thêm tới rồi. Nửa cuốn sổ thì không giữ chân được ông ta.',{book:'lost'}]
const REAL = {id:'real',title:'Đưa cuốn sổ thật'}, FAKE = {id:'fake',title:'Đưa cuốn sổ giả'}, REFUSED = {id:'refused',title:'Từ chối'}
const NO = 'Không có gì để ông ta cầm. Ông ta sẽ đưa Vy đi ngay, và anh phải tự đánh vào trại của ông ta.'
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
      ['Cắt','Vy, tôi ra khỏi phòng thu rồi. Trả lời đi.'],
      ['Cắt','Vy?'],
      ['Khôi','Cô ấy không nói chuyện được. Nhưng cô ấy vẫn nghe cậu.'],
      ['Khôi','Chúc ngủ ngon, Cắt.']]},
    // Past teams with torches; or under flares, from one dark to the next.
    ...sneak(0,{lines:[['Cắt','Chúng đi từng tốp, soi đèn pin.'],TORCHES]}),
    ...sneak(1,{flares:17,lines:[['Cắt','Chúng bắn pháo sáng tìm tôi. Pháo cháy thì nằm im, pháo tắt thì đi.'],TORCHES]}),

    doors(0),doors(1,{flares:17}),

    {kind:'break',save:true,timed:true,roll:['air',0],captors:4,shields:1,goal:'Phá xe phá sóng để nghe được Vy',wake:LATE,what:JAMMER.id,place:'xe-song',on:[JAMMER.x,JAMMER.z],gift:{kind:'tnt',id:'eight-t'},lines:[POSTS,
      ['Cắt','Xe ăng-ten giữa công viên át hết mọi làn sóng, nên tôi không nghe được Vy.'],
      ['Cắt','Ba đèn pha soi quanh nó. Bắn vỡ đèn rồi tới gần, một khối TNT là đủ.']]},
    {kind:'break',save:true,timed:true,roll:['air',1],captors:3,limit:[150,180],goal:'Bắn vỡ ba đèn pha để nghe được Vy',wake:BLIND,what:LAMPS.map(l => l.id),place:'den-pha',on:[JAMMER.x,JAMMER.z],gift:{kind:'grenade',id:'eight-l'},lines:[POSTS,
      ['Cắt','Ba đèn pha soi khắp công viên. Lính nấp trong tối, chờ ai bước qua vùng sáng là bắn.'],
      ['Cắt','Đèn ăn chung máy phát với xe phá sóng. Vỡ cả ba đèn là nó câm theo, tôi nghe được Vy.']]},

    // Her brother's tune, for as long as she has one.
    {kind:'talk',tune:'vy',when:{brother:['friend','bound']},lines:[
      ['Vy','♪ ♪ ♪',null,{for:4.4}],
      ['Cắt','Vy? ...Đúng từng nốt. Vậy là cô còn sống.']]},
    {kind:'go',save:true,patrol:1,size:5,goal:'Tới trạm điện của thành phố',place:'tram',on:[-292,-106],within:8,lines:[
      ['Cắt','Vy. Nếu cô nghe thấy, gõ hai tiếng.',{brother:['dead',null]}],
      ['Vy','(Cộc. Cộc.)',{brother:['dead',null]}],
      ['Cắt','Còn sống.',{brother:['dead',null]}],
      ['Cắt','Có đèn thì cả phố thấy lính bắt người. Nối điện trước, rồi tôi tới chỗ cô.']]},
    {kind:'talk',when:{bombs:'clear'},gift:{kind:'medkit',id:'eight-isle'},lines:[ISLE,...HANDS]},
    {kind:'talk',when:{bombs:'lost'},lines:[HOLE]},
    ...HELP.flatMap(h => ['clear',['lost',null]].map(bombs => grid(h,bombs))),
    ...HELP.map(dark),
    {kind:'talk',when:{grid:'lit'},lines:[...HELP.filter(h => h.well).map(h => [...h.well,h.when]),LOG,PIER,
      ['Người mẹ','Đèn sáng rồi! Cả phố đang mở cửa sổ. Họ thấy lính của ai đứng ngoài đường rồi.',{family:'saved'}]]},
    // Nhạn, the youngest, whom he taught (rival.js, nhan.js). She was left out one
    // night when the lamp on the pier went out, which meant that all were home.
    {kind:'go',save:true,rival:'wait',mood:'tense',goal:'Xem ai đứng trước trạm điện',place:'truoc-tram',on:FRONT,within:8,lines:[
      ['Giọng con gái','Anh vẫn đi cửa chính nhỉ.'],
      ['Cắt','...Nhạn. Đứa nhỏ nhất tổ.']]},
    {kind:'talk',rival:'wait',mood:'tense',lines:[
      ['Nhạn','"Đừng bỏ ai lại". Anh dạy em câu đó, rồi anh bỏ em.'],
      ['Nhạn','Đêm lụt ấy cũng đông đủ thế này. Không ai quay lại.',{many:'yes'}],
      ['Cắt','Vy đang ở đâu, Nhạn?'],
      ['Nhạn','Em đưa chị ấy đi đấy. Ông Khôi bảo em làm, rồi chặn anh ở đây.']]},
    {kind:'boss',phase:1,save:true,goal:'Đánh lui Nhạn, người bắt Vy đi',place:'truoc-tram',on:FRONT,gift:{kind:'grenade',id:'eight-g'},lines:[
      ['Cắt','Vệt đỏ là lối em ấy lao tới. Né được thì em ấy mất đà.']],
      at:[[.45,['Nhạn','Chín ngày em mới về tới nhà. Không ai hỏi một câu.']]]},
    {kind:'boss',phase:2,save:true,timed:true,cut:true,goal:'Hạ Nhạn để hỏi Vy ở đâu',place:'truoc-tram',on:FRONT,lines:[
      ['Nhạn','Đèn ngoài bến tắt là mọi người về đủ rồi. Thế còn em?'],
      ['Cắt','Dao của em ấy bay theo vệt. Đứng vào khoảng giữa!']],
      at:[[.6,['Nhạn','Anh nương tay đấy à? Đừng làm thế.']]]},
    {kind:'talk',rival:'down',mood:'sorrow',cut:true,lines:[
      [null,'',null,{for:2.2}],
      ['Nhạn','Chị ấy ở chỗ ông Khôi. Giấu ở đâu thì ông ấy không nói với em.']]},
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
      ['Nhạn','Tối quá, Cắt. Hệt như đêm đó.'],
      [null,'',null,{for:4}],
      ['Cắt','Em ấy để lại một con dao. Con tôi mài cho.'],
      [null,'',null,{for:2}]]},

    // Those who know him say what his word is worth.
    {kind:'talk',when:{tape:'kept'},lines:[
      ['Vy (băng ghi)','Ông Khôi luôn giữ một nửa lời hứa. Nhớ đấy: đúng một nửa.']]},
    {kind:'talk',tune:'ut',when:{brother:'friend'},gift:{kind:'rocket',id:'eight-b'},lines:[
      ['Cắt','Đầu phố có người huýt sáo. Sai một nốt.',null,{for:4}],
      ['Cắt','Có thùng súng phóng ở đây, trên nắp vẽ con chim cắt.']]},
    // With the whole of it in the squad's hands he has to pay something first.
    ...[['read',['Cả cuốn sổ, lấy Vy. Tôi trả giá trước: tốp gác quanh cậu rút rồi, thùng đồ để lại.',['Cắt','Ông mà phải mặc cả thì cuốn sổ này đáng giá lắm.'],'Ngã tư phía nam công viên. Chỉ có tôi và cô ấy.'],{gift:{kind:'grenade',id:'eight-k'}}],
      [null,['Đổi nhé. Cuốn sổ, lấy Vy. Ngã tư phía nam công viên, chỉ có tôi và cô ấy.']]].map(([book,lines,more]) => offer(book,lines,[
      {...REAL,text:'Không phải đánh nhau. Nhưng ông ta giữ lời tới đâu thì không ai biết, và anh mất bằng chứng.'},
      {...FAKE,text:'Giữ được bằng chứng. Nhưng khi ông ta lật tới trang giữa, anh phải chạy cho nhanh.'},
      {...REFUSED,text:NO}],more)),
    offer('lost',['Nửa cuốn thì tôi không mặc cả. Đưa đây, lấy Vy. Ngã tư phía nam công viên.','Tôi gọi thêm một toán rồi, để cậu nghĩ cho nhanh.'],[
      {...REAL,title:'Đưa nửa cuốn sổ thật',text:'Không phải đánh nhau. Nhưng đó là tất cả những gì anh còn giữ được.'},
      {...FAKE,title:'Đưa nửa cuốn sổ giả',text:'Giữ được nửa cuốn thật. Nhưng ông ta đã đọc nửa kia, sẽ nhận ra rất nhanh.'},
      {...REFUSED,text:NO}]),

    // The real one: no shot is fired, and he keeps half of his word.
    fetch('real','Cuốn sổ tôi giấu dưới thùng đạn trong công viên. Lấy nó trước, rồi mới gặp ông ta.'),
    {kind:'use',timed:true,when:{deal:'real'},goal:HIDE.real,place:'giau',time:4},
    {kind:'go',save:true,timed:true,when:{deal:'real'},scene:'khoi',goal:'Mang cuốn sổ tới chỗ Khôi, đổi lấy Vy',place:'trao',on:DEAL,within:6,lines:[
      ['Cắt','Tôi mang tới đây. Để tôi thấy cô ấy trước.']]},
    {kind:'use',save:true,timed:true,when:{deal:'real'},scene:'khoi',goal:'Đặt cuốn sổ xuống',place:'trao',prop:'ledger',time:4,facts:{proof:'-1'},lines:[
      ['Vy','Cắt, đừng! Đó là tất cả những gì Lâm để lại!'],
      ['Cắt','Cô quan trọng hơn.',LAM],['Cắt','Lâm chết vì tôi rồi. Cô thì không.',HA]],
      at:[[.6,['Khôi','Hàng thật. Cậu vẫn thật thà như ngày đầu tôi nhận cậu.']]]},
    {kind:'talk',when:{deal:'real'},scene:'khoi',lines:[
      ['Khôi','Tôi hứa cô ấy sống, và đêm nay không ai bắn cậu. Tôi giữ đúng hai điều đó.'],
      ['Khôi','Còn thả cô ấy về thì tôi chưa hứa. Lính ở trại của tôi rút hết rồi. Vào mà tìm.']]},

    // A false one: it goes well for as long as it takes him to turn the pages.
    fetch('fake','Cuốn sổ thật giấu dưới thùng đạn trong công viên. Tôi lấy cái bìa, ruột thì tráo.'),
    {kind:'use',timed:true,when:{deal:'fake'},goal:HIDE.fake,place:'giau',time:4},
    ...[[NONE,[]],[{lam:'alive'},[
      ['Lâm','Cắt, Lâm đây. Thuyền gửi cho anh cuốn nháp của tôi rồi, số sai hết. Nhìn y như thật.'],
      ['Lâm','Chữ của tôi thì ông ta tin. Ông ta sẽ gọi lính muộn, và ít hơn.']]],[{ha:'alive'},[
      ['Hà','Hà đây. Tôi nhái được chữ Lâm, riêng số bảy xấu quá tôi sửa lại. Thuyền gửi cho anh rồi.'],
      ['Hà','Ông ta sẽ tin một lúc. Gọi lính muộn, và ít hơn.']]]].map(([by,first]) => ({kind:'go',save:true,timed:true,when:{deal:'fake',...by},scene:'khoi',goal:'Mang cuốn sổ giả tới chỗ Khôi, đổi lấy Vy',place:'trao',on:DEAL,within:6,lines:[...first,
      ['Cắt','Bình thường thôi. Đặt xuống, đón cô ấy, đi.']]})),
    {kind:'use',save:true,timed:true,when:{deal:'fake'},scene:'khoi',goal:'Đặt cuốn sổ giả xuống',place:'trao',prop:'ledger',time:4,lines:[
      ['Khôi','Lùi lại hai bước. Để tôi xem.']],
      at:[[.5,['Khôi','Tốt. Vy, cô đi được rồi.']]]},
    {kind:'talk',when:{deal:'fake'},scene:'khoi',sets:'cat-lai',lines:[
      ['Vy','Cắt... ông ta đang lật tới trang giữa.'],
      ['Khôi','Lâm gạch số bảy hai gạch. Cuốn này chỉ có một. Tắt đèn. Bắt cậu ta.',NONE],
      ['Khôi','Chữ Lâm thật. Nhưng số bảy chỉ một gạch: bản nháp. Tắt đèn. Bắt cậu ta.',{lam:'alive'}],
      ['Khôi','Chữ giống lắm. Nhưng số bảy thiếu một gạch. Tắt đèn. Bắt cậu ta.',{ha:'alive'}]]},
    trap(NONE,5,[['Cắt','Chúng kéo cả trại ra đây! Pháo sáng lên là phải ở sau bao cát!']]),
    ...[['Cảm ơn anh, Lâm.',{lam:'alive'}],['Cảm ơn cô, Hà.',{ha:'alive'}]].map(([thanks,by]) => trap(by,4,[['Cắt','Ông ta gọi lính muộn. '+thanks],['Cắt','Trại của ông ta giờ bỏ trống. Pháo sáng lên là phải ở sau bao cát!']])),

    // None: she is taken away at once, and the way to her is through his guards.
    {kind:'talk',when:{deal:'refused'},lines:[
      ['Khôi','Vậy thì cô ấy đi ngay bây giờ. Cậu chọn đấy, không phải tôi.']]},
    {kind:'post',save:true,when:{deal:'refused'},goal:'Đánh vào trại của Khôi để tìm Vy',post:'d',gift:{kind:'rocket',id:'eight-r'},lines:[
      ['Cắt','Sân ngoài bỏ trống, hai sân trong còn tám lính. Chỉ huy ở sân cuối, hắn giữ thẻ phòng máy.']],
      at:[[.5,['Khôi','Họ chỉ cần giữ chân cậu mười phút thôi, Cắt.']]]},

    {kind:'use',save:true,goal:'Tìm dấu của Vy trong trại của Khôi',post:'d',spot:[-1.6,-10],place:'radio',prop:'mast',time:6,lines:[
      ['Cắt','Ghế còn ấm. Dây trói vứt dưới sàn. Và một tờ lệnh chuyển người.']],
      at:[[.4,['Cắt','"Phát thanh viên: chuyển gấp về Tổng hành dinh". Ký tên: Khôi.']],...[COLD,WARM,PAID].map(so => [.8,['Vy (băng ghi)',so === COLD ? 'Họ đưa tôi về phía tây nam. Tôi để máy ghi chạy. ...Ai nghe được thì báo giúp.' : 'Cắt, họ đưa tôi về phía tây nam. Tôi để máy ghi chạy. Tôi biết anh sẽ tới.',so]])]},
    // Out again: with all of them after him, or through one last team.
    ...[[['read',null],2],['lost',3]].map(([book,waves]) => ({kind:'go',save:true,timed:true,roll:['out',0],when:{book},limit:[190,220],flares:16,goal:'Thoát khỏi trại, về phía Tổng hành dinh',place:'thoat',on:[-420,84],within:9,gift:{kind:'grenade',id:'eight-o'+waves},force:{waves,size:5,shooters:2,skill:.94},lines:[MORE,
      ['Cắt','Chúng quay lại đông lắm. Không đánh nữa, chạy!']]})),
    {kind:'go',timed:true,roll:['out',0],flares:16,sides:[[-588,300]],size:4,goal:'Thoát khỏi trại, về phía Tổng hành dinh',place:'thoat-2',on:[-588,420],within:12,force:{waves:1,size:5,shooters:2,skill:.94,roles:['rush']},lines:[
      ['Cắt','Ra tới phố lớn rồi. Còn chừng bốn trăm mét, có xe thì lấy xe, không thì chạy bộ!']]},
    // With a bullet in his shoulder he has fewer about him.
    ...[[['read',null],1,[150,180]],['lost',2,[190,220]]].flatMap(([book,waves,limit]) => [[['free',null],6],['hurt',4]].map(([khoi,size]) => ({kind:'fight',save:true,timed:true,roll:['out',1],when:{khoi,book},limit,goal:'Hạ toán chặn đường ra khỏi trại',gift:{kind:'grenade',id:'eight-p'+size+waves},force:{waves,size,shields:1,shooters:3,skill:1,roles:['captain','rush','medic']},lines:[MORE,
      ['Cắt','Một toán chặn lối ra, đang gọi thêm người. Phá nhanh rồi đi.']]}))),
    {kind:'talk',cut:true,when:{khoi:['free',null]},lines:[
      ['Khôi','Tổng hành dinh, Cắt. Lần này tôi không tắt đèn nữa. Tôi muốn thấy cậu tới.'],
      ['Cắt','Ông sẽ thấy.']]},
    {kind:'talk',cut:true,when:{khoi:'hurt'},lines:[
      ['Khôi','(thở dốc) Tổng hành dinh... Tới nhanh đi, Cắt. Cả hai ta đều không còn nhiều thời gian.'],
      ['Cắt','Giữ hơi mà chờ tôi.']]}
  ]
}
