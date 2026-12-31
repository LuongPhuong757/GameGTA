// Chapter 10, "Tháp Eiffel": the last. Over the lawn, through the camp between
// the tower's feet for the card, and then up: two floors hung in the tower's
// shaft, the first platform where Vy is held, and by a goods lift or by the
// stairs outside to the second (climb.js, eiffel.js). There the bomb under the
// transmitter, the duel with Khôi (boss.js), what becomes of him, and what is
// sent out. See one.js and director.js for how a chapter is written.
//
// Four endings, by what all ten chapters have come to:
//   heard far or not   at least ENOUGH pieces of `proof`, and a transmitter
//                      that is whole (`signal`): `reach`
//   far                all read out → 'truth', the squad's page hidden → 'heroes'
//   near               Khôi alive (let go or arrested) → 'witness', dead → 'silence'
// But for one to whom Vy owes nothing any more (`trust` 'gone', saga.js): the page
// he wants hidden she reads out all the same, his name first, and says why: one
// thing he did. Then it is 'truth' whatever he chose; 'heroes' takes somebody
// who would keep it for him.
// `ending(facts)` is the last card. The other facts say who comes home.
// The bomb is the one thing here that may be lost for good. With the orders of
// chapter 9 in hand (`order`) it has fewer wires to be read; without them a
// wave more guards it.
//
// Here also: a beat of kind 'boss' lasts till Khôi has had enough of that
// `phase` and the men of its `force`, if any, are down. `endings` of a chapter,
// by the last vote, are what the card says then. `base`: a post of its own,
// after those of the city, which are the squad's. `start`: just where he stands at first.
import {ASKS,WORDS} from './passage.js'
import {BOMBS,BREAKS,CAMP,CELLS,LEVEL,MET,RAIL,UP,WORKS,tower} from './eiffel.js'
import {scene,solids} from './climb.js'
import {ENOUGH,HA,LAM,MOST,endings} from './saga.js'

// How many pieces of evidence there are to be had, and how many it takes.
export {ENOUGH,MOST}
const from = (a, b) => Array.from({length:b-a+1},(_,k) => a+k)
const FEW = [null,...from(0,ENOUGH-1)], MANY = from(ENOUGH,12)
const brother = 'Em trai Vy', SILENT = n => [null,'',null,{for:n}]
// What Vy thinks of him: she is with him still, or is not.
const FAR = {proof:MANY,signal:'strong'}, WITH = {trust:['near','wary',null]}, GONE = {trust:'gone'}, OTHER = {brother:['friend','bound',null]}

// What he has in his hands, by name; how many pieces it takes is for the last
// card to say. Every way there is of having some of three things, one of which
// is played: [name, when he has it, ...when he has not].
const PAPERS = [['sổ đo của Lâm',{book:'read',deal:['fake','refused',null]},{book:['lost',null]},{book:'read',deal:'real'}],['lệnh trong két',{safe:'open'},{safe:['shut',null]}],['lệnh gài bom',{order:'got'},{order:['lost',null]}]]
const PROOFS = [['nhật ký trạm điện',{grid:'lit'},{grid:['dark',null]}],['băng cô ghi',{tape:'kept'},{tape:['lost',null]}],['số đo ngoài đảo',{bombs:'clear'},{bombs:['lost',null]}]]
const ways = things => things.reduce((all,[name,has,...not]) => all.flatMap(([names,when]) => [[[...names,name],{...when,...has}],...not.map(n => [names,{...when,...n}])]),[[[],{}]])
// The officer's papers of chapter 3 he always has.
const ALWAYS = 'giấy chuyển người', BARE = 'Chỉ có mấy tờ giấy chuyển người.'
const none = things => ways(things).filter(([names]) => !names.length).map(w => w[1])
const said = (names, when) => ['Cắt','Có '+(names.length > 1 ? names.slice(0,-1).join(', ')+' và ' : '')+names.at(-1)+'.',when]
const some = things => ways(things).filter(([names]) => names.length)
const HAS = [...some(PAPERS).map(([names,when]) => said([ALWAYS,...names],when)),
  ...none(PAPERS).flatMap(a => some(PROOFS).map(([,b]) => said([ALWAYS],{...a,...b}))),
  // Half a ledger is no evidence, but he has it, if he has not given it away.
  ...none(PAPERS).flatMap(a => none(PROOFS).flatMap(b => a.book === 'read' ? [['Cắt',BARE,{...a,...b}]] : [['Cắt',BARE,{...a,...b,book:null}],['Cắt',BARE,{...a,...b,book:'lost',deal:'real'}],['Cắt','Chỉ có mấy tờ giấy chuyển người, với nửa cuốn sổ cháy.',{...a,...b,book:'lost',deal:['fake','refused',null]}]])),
  ...some(PROOFS).map(([names,when]) => said(names,when))]
const counted = [FEW,MANY].map(n => ({kind:'talk',when:{proof:n},lines:[
  ['Vy','Cắt, họ trói tôi ở tầng một. Hết giờ, họ sẽ gí súng bắt tôi đọc bản tin cuối.',{trust:['near',null]}],
  ['Vy','Họ trói tôi ở tầng một. Hết giờ, họ sẽ gí súng bắt tôi đọc bản tin cuối.',{trust:['wary','gone']}],
  ['Vy','Bản tin đó là: không còn ai ở lại. Tôi đọc thì cả nước tin. Đài đọc thì họ còn hỏi lại.'],
  // Why those who are still here cannot simply be shown.
  ['Cắt','Ở đây còn bao nhiêu người. Họ cứ vào mà xem.'],
  ['Vy','Ngoài kia tưởng có khí độc, ai dám vào? Nghe tôi đọc xong là họ ký.'],
  ['Vy','Tên gác bỏ quên bộ đàm ngay cạnh chân tôi. Nói nhanh nhé. Anh có gì trong tay?'],
  ...HAS,
  // The plainest of all, and out of the lorry of chapter 1.
  ['Cắt','Thêm tờ phiếu giao thùng: "Đặt trước nhà còn người, đợi lệnh".',{family:'lost'}],
  ['Vy',n === MANY ? 'Chừng đó thì ai cãi được nữa. Giờ chỉ lo cái cột phát.' : 'Chừng này chúng sẽ bảo ta bịa. Phải có người ra lệnh đứng ra nói.']]}))

const lawn = {waves:1,size:6,shields:1,shooters:3,skill:1.05}
const stormed = (when, roles) => ({kind:'fight',save:true,cut:true,roll:['lawn',0],timed:true,when,limit:[150,180],goal:'Phá tuyến gác trước khi trại đóng cổng',gift:{kind:'rocket',id:when.arms === 'loose' ? 'six-r2' : 'six-r'},force:{...lawn,roles},lines:[
  ['Vy',when.arms === 'loose' ? 'Chúng thấy anh rồi! Tàu đạn anh để lọt giờ nằm trong tay chúng, cẩn thận lựu đạn!' : 'Chúng thấy anh rồi! Hạ hết trước khi trại kịp đóng cổng, vòng ra sau tên cầm khiên!']]})

const freed = (when, line, more) => ({kind:'use',save:true,when,goal:'Cởi trói cho Vy',place:'vy',aloft:true,time:4,facts:{vy:'free'},lines:[['Vy',line],...more]})
const wires = (k, level, limit, where, order, waves, lines = []) => ({kind:'solve',save:true,roll:['bomb',k],when:{order},riddle:'bomb',level,limit,goal:'Gỡ bom dưới cột phát',place:'bomb',prop:'bomb',on:BOMBS[k].at,panel:'sheet',panelProp:'panel',panelOn:BOMBS[k].sheet,up:LEVEL.two,...order === 'got' && {least:50},
  force:{waves,size:3,shooters:2,skill:1},gift:{kind:'medkit',id:'six-b'+k+(order ?? '')},facts:{signal:'strong'},
  stake:{name:'Bom dưới cột phát',won:'Cột phát còn nguyên, lời Vy nói ra cả nước nghe được.',lost:'Cột phát gãy. Không ai sửa được thì chỉ vài khu phố nghe thấy.'},lines:[
    ['Vy',`Khôi gài bom dưới cột phát, ${where}! Bảng hướng dẫn chúng dựng ở phía đối diện.`],
    ['Khôi','Cô ấy đọc xong thì cột này nổ. Không ai cải chính được nữa.'],...lines],
  fail:{facts:{signal:'weak'},lines:[['Cắt','Lùi lại! Nằm xuống!'],['Vy','Cột phát gãy rồi... Tín hiệu giờ chỉ đến được vài khu phố.']]}})
const bomb = (k, level, limit, where) => [wires(k,level,limit,where,null,1),
  wires(k,level-1,limit,where,'got',1,[['Cắt','Tờ lệnh vẽ rõ dây nào giả. Tôi cắt bỏ mấy sợi đó trước rồi, chỉ còn phải xem dây thật.']]),
  wires(k,level,limit.map(s => s+30),where,'lost',2,[['Cắt','Tờ lệnh cháy mất rồi, phải đọc hết từng dòng trên bảng. Và chúng gửi thêm người lên.']])]

// What becomes of the news, by the proof and by the transmitter.
const heard = (reach, when, lines) => ({kind:'talk',cut:true,when,facts:{reach},lines})
const last = (end, when, lines) => ({kind:'talk',cut:true,save:true,when,facts:{end},lines})

// What Vạc did on the night they were stopped. What he is told then he stands
// still at (`missed`, boss.js).
const MISSED = {vac:['asked','obeyed']}
const WHY = share => [[share,['Cắt','Đêm chặn xe, Vạc bắn trượt.',MISSED,{sets:'missed'}]],[share,['Khôi','Vạc không bao giờ trượt.',MISSED]],[share,['Cắt','Đúng.',MISSED]]]

const beats = [
  // What she wanted the microphone for (chapter 9): she has it, or it was shut
  // off, and somebody else has read it. Of one who does not know that vote nothing.
  {kind:'talk',cut:true,mood:'tense',when:{mic:'on'},lines:[
    ['Vy','Đây là Vy. Ai còn trong nhà thì đừng mở cửa! Xe đó không chở ai về nhà đâ—'],
    ['Khôi','Lôi cô ta ra khỏi micro.'],['Cắt','...May mà tôi không tắt.']]},
  {kind:'talk',cut:true,mood:'sorrow',when:{mic:'off'},lines:[
    ['Đài Hoàn Cầu','Ai còn ở trong nhà, xin mở cửa. Xe đang tới đón từng nhà.'],
    ['Khôi','Đài đọc thì chỉ một dãy nhà mở cửa. Với giọng cô ấy thì cả thành phố.'],
    ['Vy','Tôi xin đọc là để được cầm micro, để bảo họ đừng mở cửa. ...Anh tắt mất rồi.'],SILENT(2)]},
  ...counted,
  {kind:'talk',when:{ken:'spared'},gift:{kind:'medkit',id:'ten-ken'},lines:[['Kền','Cắt! Tôi gửi lên một thùng thuốc với nửa cái bánh mì. Nửa to đấy.']]},
  {kind:'talk',when:{ally:'brother'},gift:{kind:'medkit',id:'ten-ally'},lines:[[brother,'Em vẫn ở kênh này. Thùng thuốc cạnh anh là của em. Đưa chị em xuống nhé.']]},
  {kind:'talk',when:{ally:'boatmen'},gift:{kind:'rocket',id:'ten-ally-2'},lines:[['Người lái thuyền','Bọn tôi chờ dưới sông, anh Cắt. Có thùng tên lửa cạnh anh đấy, đừng khách sáo.']]},
  {kind:'talk',when:{ally:'folk'},gift:{kind:'grenade',id:'ten-ally-3'},lines:[['Người trên xe','Anh kéo bảy người chúng tôi ra khỏi xe buýt. Thùng lựu đạn đó chúng tôi nhặt cho anh.']]},

  // Over the lawn: through them against the clock, or past them unseen.
  {kind:'go',save:true,roll:['lawn',0],goal:'Vào bãi cỏ dưới chân tháp',place:'lawn',on:tower(216,0),within:9,gift:{kind:'grenade',id:'six'}},
  stormed({arms:['sunk',null]},['captain','rush','medic']),stormed({arms:'loose'},['captain','bomber','bomber','medic']),
  {kind:'go',save:true,roll:['lawn',0],goal:'Đến chân tháp',place:'arch',on:tower(86,0),within:7,gift:{kind:'tnt',id:'six-t',by:'arch'}},
  {kind:'go',save:true,roll:['lawn',1],patrol:2,shields:1,goal:'Lẻn qua bãi cỏ đến chân tháp',place:'lawn',on:tower(196,2),within:9,gift:{kind:'flash',id:'six-f'},lines:[
    ['Vy','Hai tốp đang rà bãi cỏ. Đi thấp, nấp sau bao cát, để chúng đi qua. Đừng nổ súng.']]},
  {kind:'go',save:true,roll:['lawn',1],patrol:1,timed:true,goal:'Lẻn qua bãi cỏ đến chân tháp',place:'arch',on:tower(86,0),within:7,gift:{kind:'tnt',id:'six-t2',by:'arch'},lines:[
    ['Vy','Còn một tốp nữa trước cổng trại. Chưa ai biết anh ở đây đâu.']]},
  {kind:'post',save:true,timed:true,goal:'Mở cầu thang tháp: lấy thẻ, tắt máy phá sóng',post:'e',gift:{kind:'grenade',id:'six-e'},lines:[
    ['Vy','Cầu thang bị khóa. Chỉ huy trại giữ thẻ. Cổng bên trái phá được bằng TNT.']],
    at:[[.5,['Vy','Thẻ chỉ mở được khi tắt máy phá sóng ở chân tháp phía đông! Tắt nó đi!']]]},

  // Up, one stage after another.
  {kind:'clear',save:true,cut:true,stage:'a',goal:'Đánh lên hai tầng giàn thép',place:'a',on:tower(0,0,LEVEL.a),lines:[
    ['Vy','Chúng treo hai tầng giàn thép trong lòng tháp. Lính bắn từ trên xuống, bám lan can mà lên!']]},
  {kind:'clear',save:true,timed:true,stage:'b',limit:[150,180],goal:'Chiếm giàn trên trước khi chúng cắt cầu thang',place:'b',on:tower(0,-9.5,LEVEL.b),lines:[
    ['Khôi','Còn bốn mươi lăm phút. Cưa cầu thang đi, để cậu ta đứng đó mà nhìn.'],
    ['Vy','Chúng đang cưa cầu thang! Lên mau, cầu thang phía tây!']]},
  ...CELLS.map((on,k) => ({kind:'clear',save:true,roll:['cell',k],timed:true,captors:6,shields:2,goal:'Hạ bọn canh giữ Vy',place:'vy',on,lines:[
    ['Vy',`Tôi nghe tiếng súng của anh rồi! Tôi ở góc tây ${k ? 'nam' : 'bắc'}, tầng một. Bảy tên, hai tên cầm khiên.`]]})),
  // Her brother's death is between them, whatever else: no word too many.
  freed({deal:['fake','refused',null],...WITH,brother:'dead'},'Cởi dây đi. Đừng nói gì cả.',[SILENT(2),['Cắt','Đi được không?']]),
  freed({deal:'fake',...WITH,...OTHER},'Anh đưa họ cuốn sổ giả để đổi lấy tôi. Khôi điên lên cả đêm đấy.',[['Cắt','Tôi hứa đưa cô về. Đi được không?']]),
  freed({deal:'real',...WITH},'Anh đưa họ sổ thật... chỉ vì tôi. Tôi nhớ chuyện đó, Cắt.',[['Cắt','Để nói sau. Đi được không?']]),
  // Who got Lâm away in chapter 2 saw her then, from afar.
  ...[{route:null},{route:['river','road'],...HA}].map(by => freed({deal:['refused',null],...WITH,...OTHER,...by},'Trên camera anh trông cao hơn thế này.',[['Cắt','Tôi cứ nghĩ cô thấp hơn. Đi được không?']])),
  ...[['road','Tôi thì chỉ thấy đèn xe cô. Đi được không?'],['river','Tôi thì chỉ thấy đuôi thuyền cô. Đi được không?']].map(([route,back]) => freed({deal:['refused',null],...WITH,...OTHER,route,...LAM},'Hôm ở Venice tôi chỉ kịp thấy lưng anh.',[['Cắt',back]])),
  freed(GONE,'Cởi dây đi. Đừng nói gì cả.',[SILENT(2),['Cắt','Đi được không?']]),
  {kind:'talk',when:{brother:'friend'},lines:[['Vy','Được. Em tôi sao rồi?'],['Cắt','Ở dưới kia, đang huýt sáo.'],['Vy','Vậy là nó sợ. Đi nhanh lên.']]},
  {kind:'talk',when:{brother:'dead'},lines:[['Vy','Được.'],SILENT(2.6),['Cắt','Vy...'],['Vy','Xong việc đã.']]},

  {kind:'talk',lines:[['Vy','Hôm đó tôi ngồi sau cửa, nín thở. Anh gõ ba tiếng, rồi đứng nghe.'],['Cắt','Tôi có nghe thấy gì đâu.'],['Vy','Chưa ai đứng nghe lâu thế. Nên tôi mới tìm anh trên camera, rồi gọi.',WITH],
    ['Vy','Chưa ai đứng nghe lâu thế nên tôi mới gọi. Tôi cứ tưởng anh là người biết nghe.',GONE]]},

  // To the second platform: up the lift with men over him, or the stairs outside.
  {kind:'clear',save:true,roll:['way',0],by:'lift',stage:'lift',limit:[150,180],goal:'Đi thang máy lên tầng hai',place:'top',on:tower(20,0,LEVEL.two),gift:{kind:'grenade',id:'six-g'},lines:[
    ['Vy','Thang máy hàng ở phía đông! Hai tên bắn tỉa trên lưới sắt, nấp dưới mái che mà bắn lên!']]},
  {kind:'clear',save:true,roll:['way',1],by:'stairs',stage:'west',limit:[165,195],goal:'Leo cầu thang ngoài lên tầng hai',place:'top',on:tower(-19,3,LEVEL.two),gift:{kind:'grenade',id:'six-g2'},lines:[
    ['Vy','Thang máy mất điện rồi. Còn cầu thang ngoài phía tây, chúng chặn ở chiếu nghỉ giữa đường!']]},
  {kind:'talk',cut:true,place:'up',on:UP,lines:[['Vy','Tôi lên tới rồi. Còn nửa tiếng. ...Khoan, tiếng gì tích tắc thế?'],
    // He has read of it in the orders of chapter 9, whole or a corner of them.
    ['Cắt','Bom đấy. Lệnh của Khôi có ghi. Đứng xa ra, đợi tôi.',{order:['got','lost']}]]},

  ...bomb(0,2,[150,180],'phía nam'),...bomb(1,3,[190,220],'phía bắc'),
  // The engineer who makes it stronger still, or mends what is broken: in this
  // order, for what is mended is strong as well, and one of the two is said.
  {kind:'talk',hush:true,when:{engineer:'radio',signal:'strong'},lines:[['Kỹ sư Hà','Tôi nối thêm bộ khuếch đại rồi. Sáng nay ngoài khơi cũng nghe được.',LAM],
    ['Kỹ sư sóng','Tôi nối thêm bộ khuếch đại rồi. Sáng nay ngoài khơi cũng nghe được.',HA]]},
  {kind:'talk',hush:true,when:{engineer:'radio',signal:'weak'},facts:{signal:'strong'},lines:[['Kỹ sư Hà','Bỏ cột đó đi. Tôi chuyển sang ăng-ten trạm bắc rồi. Nói đi, Vy.',LAM],
    ['Kỹ sư sóng','Bỏ cột đó đi. Tôi chuyển sang ăng-ten trạm bắc rồi. Nói đi, Vy.',HA]]},
  // Vy does not know: she was shut up already.
  ...[['ha','Gọi Hà đi, cô ấy sửa được!','Hà giữ cầu dao ở trạm bắc. Cô ấy không về.'],['nguyet','Gọi cô kỹ sư sóng đi, cô ấy sửa được!','Cô ấy giữ cầu dao ở trạm bắc. Cô ấy không về.']].map(([fallen,call,word]) => ({kind:'talk',when:{fallen,signal:'weak'},lines:[
    ['Vy',call],SILENT(2.6),['Cắt',word],SILENT(3),['Vy','...Vậy thì còn bao nhiêu sóng, phát bấy nhiêu.']]})),

  {kind:'boss',phase:1,save:true,cut:true,up:LEVEL.two,goal:'Hạ hai cận vệ che cho Khôi',gift:{kind:'rocket',id:'six-k'},lines:[
    // He whom all of it is about comes on with a word of his own.
    ['Khôi','Tôi dạy cậu gõ cửa rồi hãy vào, Cắt.'],
    ['Vy','Hai tên cầm khiên che cho ông ta kìa! Hạ chúng trước!']],
    // What he has to say of the three, a word to each part.
    at:[[.5,['Khôi','Kền bỏ tôi để đi chèo đò. Mà cậu ta hứa với tôi trước.',{ken:'spared'}]],[.5,['Khôi','Kền chết vì sáu người lạ. Tôi dạy cậu ta khôn hơn thế.',{ken:'dead'}]]]},
  {kind:'boss',phase:2,save:true,timed:true,cut:true,up:LEVEL.two,when:{khoi:['free',null]},goal:'Bắn Khôi trên tháp canh, từ phía khuất',gift:{kind:'rocket',id:'six-k2'},lines:[
    ['Vy','Ông ta lên tháp canh! Thấy tia ngắm thì nấp, rồi vòng qua phía khuất mà bắn lên!']],
    at:WHY(.36)},
  {kind:'boss',phase:3,save:true,timed:true,cut:true,up:LEVEL.two,when:{khoi:['free',null]},goal:'Đấu tay đôi với Khôi',gift:{kind:'grenade',id:'six-k3'},lines:[
    ['Khôi','Chỉ còn thầy với trò.',{many:null}],['Khôi','Chỉ còn thầy với mấy trò.',{many:'yes'}],['Vy','Ông ta biến vào khói rồi hiện ra sau lưng đấy! Lựu đạn lăn tới là chạy ngay!']]},
  {kind:'boss',phase:3,save:true,timed:true,cut:true,up:LEVEL.two,when:{khoi:'hurt'},goal:'Đấu tay đôi với Khôi',gift:{kind:'grenade',id:'six-k4'},lines:[
    ['Khôi','Viên đạn của cậu ở lâu đài... vẫn còn trong chân tôi.'],['Vy','Ông ta đi khập khiễng, không chạy xa được! Lựu đạn lăn tới thì tránh ra!']],
    at:WHY(.6)},

  // He kneels, his rifle down (boss.js), and nobody shoots: what he is to be
  // judged by is asked and answered here, in the quiet, and not in the fight.
  {kind:'talk',cut:true,save:true,mood:'sorrow',lines:[SILENT(2.4),
    ['Khôi','Vạc bắn trượt vì cậu. Rồi hỏi tôi "tại sao". Hai mươi năm, đúng một lần.',{vac:'asked'}],
    ['Khôi','Vạc bắn trượt vì cậu. Vậy mà sau đó vẫn làm theo lệnh, không hỏi một câu.',{vac:'obeyed'}],
    ['Cắt','Giờ tôi hỏi. Sao thầy để tôi khiêng một cỗ quan tài rỗng?'],
    ['Khôi','Đại tá mà đuổi cả thành phố thì phải ra tòa. Người chết thì ký gì cũng không ai đòi.'],
    ['Cắt','Còn tờ báo cáo? Sao lại là tổ tôi ký?'],
    ['Khôi','Vì tôi dạy các cậu rồi: giấy thầy đưa thì cứ ký.'],
    ['Cắt','Bốn mươi người. Thầy đổi tám triệu người lấy bốn mươi?'],
    // The lamp and the forty he has told already, in chapter 9.
    ['Khôi','Vợ con bốn mươi người đó, chỉ Hoàn Cầu nuôi. Rồi Hoàn Cầu bắt tôi trả bằng cả thành phố.'],
    ['Khôi','Đèn bến là tôi tắt. Nhưng người không đếm lại là cậu, Cắt.',{nhan:'home'}],
    ['Khôi','Nhạn chờ cậu hai lần. Cả hai lần đều tối.',{nhan:'lost'}],
    ['Khôi','Trang cuối cuốn sổ có tên cậu. Để xem cậu có đọc không.']]},

  // The two votes. Which of them the end hangs on, by the proof there is and the
  // transmitter, he is told before each: not what the end is.
  {kind:'choose',id:'colonel',save:true,goal:'Quyết định số phận của Khôi',lines:[
    ['Vy','Còn mười phút, Cắt. Bằng chứng đủ, sóng mạnh: không có ông ta, cả nước vẫn tin. Anh quyết đi.',FAR],
    ['Vy','Còn mười phút, Cắt. Bằng chứng còn thiếu. Người ta có tin hay không là ở ông ta. Anh quyết đi.',{proof:FEW}],
    ['Vy','Còn mười phút, Cắt. Sóng yếu quá. Người ta có tin hay không là ở ông ta. Anh quyết đi.',{proof:MANY,signal:['weak',null]}]],options:[
    {id:'arrest',title:'Bắt ông ta',text:'Ông ta sẽ khai hết trước tòa, kể cả chữ ký của tổ bạn. Không giấu được trang đó nữa.'},
    {id:'spare',title:'Thả ông ta đi',text:'Ngày đầu ra phố, ông ta cứu mạng bạn. Thả là hết nợ. Có khai hay không là tùy ông ta.'},
    {id:'kill',title:'Bắn',text:'Ông ta sẽ không hại được ai nữa. Nhưng cũng không khai được gì nữa.'}]},
  {kind:'talk',when:{colonel:'arrest'},lines:[['Khôi','Tòa à? Được. Bốn mươi người của tôi cũng đáng được nhắc tên.']]},
  {kind:'talk',when:{colonel:'spare'},lines:[['Khôi','Cậu vẫn nhìn bên phải trước. ...Cảm ơn, Cắt.']]},
  {kind:'talk',when:{colonel:'kill',lam:'alive'},mood:'sorrow',lines:[SILENT(2),['Cắt','Chuyến này, tôi không quay lại đón thầy.']]},
  {kind:'talk',when:{colonel:'kill',lam:['dead',null]},mood:'sorrow',lines:[SILENT(2),['Cắt','Sáng đó Lâm chưa gọi xong.',LAM],
    // Not for Lâm: that round was his own.
    ['Cắt','Cái này là cho Hà. Phần của Lâm, tôi tự mang.',{...HA,ha:['dead',null]}],['Cắt','Lâm chết vì tôi. Mọi thứ khác là vì ông.',{...HA,ha:'alive'}]]},
  // Who has him brought in cannot hide the page as well: one vote the less.
  {kind:'talk',when:{colonel:'arrest'},facts:{air:'all'},lines:[['Vy','Ông ta sẽ khai cả tên anh. Tôi đọc luôn nhé?']]},
  {kind:'choose',id:'air',when:{colonel:['spare','kill']},save:true,goal:'Chọn: đọc cả trang tổ mình đã ký, hay giấu đi',lines:[
    ['Vy','Trang cuối, tôi rút được trong áo Khôi. Ruột sổ thì ông ta đốt rồi.',{deal:'real'}],
    ['Vy','Cả nước sắp nghe. Trang cuối có chữ ký tổ anh. Đọc luôn, hay bỏ?',FAR],
    ['Vy','Trang có chữ ký của tổ anh đây. Ít người nghe thấy thôi. Đọc lên chứ?',{proof:FEW}],
    ['Vy','Trang có chữ ký của tổ anh đây. Ít người nghe thấy thôi. Đọc lên chứ?',{proof:MANY,signal:['weak',null]}]],options:[
    {id:'all',title:'Phát tất cả',text:'Đọc cả trang có chữ ký của tổ Chim Cắt. Rồi cả tổ phải trả lời trước mọi người.'},
    {id:'hide',title:'Giấu trang đó',text:'Chỉ đọc phần của Hoàn Cầu, bỏ tên tổ mình. Vy sẽ biết, và bạn cũng biết.'}]},
  {kind:'talk',cut:true,when:{air:'all'},lines:[['Cắt','Đọc hết. Bắt đầu từ tên tôi.'],['Vy','Tôi định đọc, dù anh bảo không. ...Cảm ơn anh.',GONE],['Vy','Đây là Vy, từ đỉnh tháp. Không có khí độc nào cả. Tôi có tên những người đã ký.']]},
  {kind:'talk',cut:true,when:{air:'hide',...WITH},lines:[['Cắt','Bỏ trang cuối đi.'],['Vy','Đây là Vy, từ đỉnh tháp. Không có khí độc nào cả. Hoàn Cầu đã nói dối.']]},
  // She does not: and he is told why, by the one thing that weighs most. As
  // many of these as there are ways to have come to it, and one is said.
  {kind:'talk',cut:true,mood:'sorrow',when:{air:'hide',...GONE},lines:[['Cắt','Bỏ trang cuối đi.'],SILENT(2.4),
    ['Vy','Anh bắn em tôi lúc tôi đang xin anh đừng bắn.',{brother:'dead'}],
    ['Vy','Tôi đã dặn anh cẩn thận. Anh vẫn bắn trúng Lâm.',{...OTHER,...HA}],
    ['Vy','Tôi xin anh đừng tắt micro. Anh tắt.',{...OTHER,...LAM,mic:'off'}],
    ['Vy','Anh bỏ Lâm nằm đó mà chạy theo Khôi.',{...OTHER,...LAM,mic:['on',null]}],
    ['Vy','Hôm đó họ bảo đọc, tôi đọc. Giờ anh bảo giấu. ...Không.'],
    ['Vy','Đây là Vy, từ đỉnh tháp. Không có khí độc nào cả. Tôi có tên những người đã ký.'],['Vy','Tên đầu tiên: Cắt.'],SILENT(2)]},
  {kind:'talk',cut:true,lines:[['Cắt','Cửa nào có vòng phấn là do tôi khoanh. Cứ ở yên trong nhà, tôi tự đến gõ.']]},

  heard('far',{proof:MANY,signal:'strong'},[['Vy','Kênh nào cũng có người gọi vào, Cắt. Cả nước nghe thấy rồi.',WITH],['Vy','Kênh nào cũng có người gọi vào, Cắt. Cả nước nghe thấy rồi.',{...GONE,air:'all'}],
    ['Vy','Cả nước đang nghe. Không ai chối được nữa. Cả anh.',{...GONE,air:'hide'}]]),
  heard('near',{proof:MANY,signal:['weak',null]},[['Vy','Giấy tờ có đủ, mà sóng yếu quá. Chỉ mấy khu phố nghe được.']]),
  heard('near',{proof:FEW,signal:'strong'},[['Vy','Cả nước nghe được... mà họ hỏi giấy tờ đâu. Nhiều người tắt máy rồi.']]),
  heard('near',{proof:FEW,signal:['weak',null]},[['Vy','Sóng yếu, giấy tờ lại thiếu. Không biết có ai nghe không nữa.']]),

  // How it ends: seen from the grating, by who comes up the avenue.
  {kind:'go',save:true,goal:'Ra lưới sắt phía đông, xem ai đã nghe thấy',place:'rail',on:RAIL,within:1.7,aloft:true},
  last('truth',{reach:'far',air:'all'},[
    ['Vy','Một ngọn. Hai ngọn. ...Cắt, tôi đếm không kịp nữa.'],
    ['Vy','Có cả xe cảnh sát. Chắc là tìm anh.'],['Cắt','Để họ tìm. Lần này tôi đọc kỹ rồi mới ký.',LAM],['Cắt','Để họ tìm. Tôi còn phải khai chuyện của Lâm nữa.',HA]]),
  last('truth',{reach:'far',air:'hide',...GONE},[
    ['Vy','Nhìn xuống kìa. Đèn... Họ đang kéo về chân tháp.'],['Vy','Có cả xe cảnh sát. Chắc là tìm anh.'],
    ['Cắt','Cô đọc cả tên tôi.'],['Vy','Tôi chỉ đọc thôi. Ký là anh mà.']]),
  last('heroes',{reach:'far',air:'hide',...WITH},[
    ['Vy','Họ về rồi, kín cả bãi cỏ. Họ gọi tên các anh. Họ gọi các anh là người hùng.'],
    ['Cắt','Còn cô gọi là gì?'],['Vy','Tôi giữ trang cuối. Tôi sẽ không nói. Nhưng tôi biết.',LAM],['Vy','Tôi giữ trang cuối, giữ cả chuyện của Lâm. Tôi sẽ không nói. Nhưng tôi biết.',HA]]),
  last('witness',{reach:'near',colonel:'arrest'},[
    ['Vy','Chỉ có vài ngọn đèn dưới kia. Mấy khu phố gần đây thôi.'],
    ['Khôi','Đưa máy cho tôi. Tôi là đại tá Khôi. Chính tôi ra lệnh dựng lên chuyện khí độc.'],['Cắt','Nói chậm thôi, thầy. Cho người ta kịp ghi.']]),
  last('witness',{reach:'near',colonel:'spare'},[
    ['Vy','Chỉ có vài ngọn đèn dưới kia. Khoan... có người chen vào kênh này.'],
    ['Khôi','Tôi là đại tá Khôi. Tôi ra lệnh dựng chuyện khí độc. Cậu tha tôi, Cắt. Tôi trả lại đây.'],['Cắt','Nói chậm thôi, thầy. Cho người ta kịp ghi.']]),
  last('silence',{reach:'near',colonel:'kill'},[
    ['Vy','Không có ngọn đèn nào cả. Người ra lệnh chết rồi. Còn ai nói, họ cũng bảo ta bịa.',{folk:['lost',null]}],
    ['Vy','Chỉ có người mình đứng chờ. Ngoài kia không một ngọn đèn nào tới.',{folk:'saved'}],['Vy','Người ra lệnh chết rồi. Còn ai nói, họ cũng bảo ta bịa.',{folk:'saved'}],
    ['Đài Hoàn Cầu','Hết bảy mươi hai giờ, không còn ai ở lại. Thành phố thuộc về Tập đoàn Hoàn Cầu.'],['Cắt','Còn người đây, mà không ai dám vào xem. Gõ nốt mấy cửa, đưa họ ra. Rồi ta quay lại.']]),
  // The last one home puts out the lamp (chapter 1).
  {kind:'talk',when:{nhan:'home'},lines:[['Nhạn','Em ở dưới bến đây. Tắt đèn đi anh, về cả rồi.'],['Cắt','Khoan. Để anh đếm lại đã.']]},
  {kind:'talk',when:{nhan:'lost'},lines:[['Vy','Đèn trên này, tắt nhé?'],SILENT(2.4),['Cắt','Để đó. Còn người chưa về.'],SILENT(2.6)]},
  // Who speaks last up here: her brother, or his tune. He who rang at six every
  // day does so only after the wall (passage.js, WORDS).
  {kind:'talk',tune:'ut',when:{brother:'friend'},place:'met',on:MET,lines:[[null,'',null,{for:3.9}],[brother,'Chị! Em tập mãi, vẫn sai một nốt.'],['Vy','Cứ sai đi. Lại đây.']]},
  {kind:'talk',tune:'ut',when:{brother:'bound'},lines:[[null,'',null,{for:3.9}],['Vy','Nghe không? Sai một nốt. ...Đêm qua nó trèo tường, trốn về rồi.']]},
  {kind:'talk',tune:'ut',when:{brother:'dead'},lines:[['Vy','♪ ♪ ♪',null,{for:4}],['Cắt','Sai một nốt.'],['Vy','Nó toàn sai đúng chỗ đó.'],SILENT(3),
    ['Cắt','Phong bì lợp mái, tôi vẫn giữ. Chỉ nhà cho tôi, tôi biết lợp.']]}
]
export const ten = {
  title:'Tháp Eiffel', number:10, left:'Còn 1 giờ', next:'Hết truyện', post:'e', base:CAMP, start:{position:[-290,-19.15,1278],yaw:Math.PI/2,pitch:-.09}, dark:true, knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, solids, scene, glow:[-556,40,1277,1], beats, ending, passage:true, asks:ASKS, words:WORDS,
  friend:{place:'vy',yaw:.9,seed:22}, friends:[{place:'up',yaw:1.57,seed:22},{place:'met',yaw:1.9,seed:41}]
}
// Bound she keeps low, and is gone from there once she is on her way up; on
// the second platform she does as long as there is fighting.
const up = beats.findIndex(b => b.stage === 'lift' || b.stage === 'west')
Object.assign(ten.friend,{hide:beats.flatMap((b,k) => k <= beats.findLastIndex(b => b.place === 'vy') ? [k] : []),gone:up,bound:beats.findLastIndex(b => b.kind === 'use' && b.place === 'vy')})
ten.friends[0].hide = beats.flatMap((b,k) => b.kind === 'solve' || b.kind === 'boss' ? [k] : [])

// ---- the last card --------------------------------------------------------
export const ENDINGS = {
  truth:{n:1,title:'Sự thật trọn vẹn',text:'Cả nước tin. Người dân trở về nhà. Hoàn Cầu phải ra tòa. Tổ Chim Cắt cũng ra tòa, không chối một chữ.'},
  heroes:{n:2,title:'Những người hùng',text:'Cả nước tin. Hoàn Cầu sụp đổ. Người dân trở về nhà, dựng tượng cho tổ Chim Cắt. Trang cuối nằm trong ngăn kéo của Vy.'},
  witness:{n:3,title:'Nhân chứng cuối cùng',text:'Ít người nghe thấy, nhưng Khôi đã khai. Hoàn Cầu chưa được nhận thành phố. Người dân còn phải chờ một mùa đông.'},
  silence:{n:4,title:'Thành phố bỏ hoang',text:'Không ai tin, người ra lệnh không còn để khai. Thành phố thuộc về Hoàn Cầu. Cắt và Vy lặng lẽ ra đi, mang theo giấy tờ.'}
}
// Read out against his will.
const AGAINST = 'Cả nước tin. Hoàn Cầu phải ra tòa. Người dân trở về nhà. Vy đọc cả trang cuối, nên tổ Chim Cắt cũng ra tòa.'
// She does not go with him (passage.js).
const PARTED = 'Không ai tin, người ra lệnh không còn để khai. Thành phố thuộc về Hoàn Cầu. Cắt và Vy ra đi, mỗi người một chuyến thuyền.'
// And of Khôi, where he was brought in and nobody had need of his word.
const TRIED = {arrest:'Khôi khai trước tòa, nhắc đủ bốn mươi cái tên.',spare:'Khôi đi rồi, không ai tìm thấy.'}
// What it comes to besides for one who shot Lâm himself (`held`: 'ha').
export const GUILT = {
  truth:'Ở tòa, Cắt tự khai viên đạn đã giết Lâm.',
  heroes:'Không ai hỏi Lâm chết vì đạn của ai.',
  witness:'Cắt khai ngay sau Khôi: viên đạn đã giết Lâm là của anh.',
  silence:'Không ai biết Lâm là ai, và ai đã bắn anh.'
}
// Who comes home, who does not, and who was carried off and has not been found,
// of those there is anything to say of.
export function fates(f) {
  const home = [], gone = [], sought = []
  const put = (v, yes, no, name) => { if (v === yes) home.push(name); else if (v === no) gone.push(name) }
  put(f.lam ?? 'dead','alive','dead','Lâm')
  if (f.held === 'ha') put(f.ha ?? 'dead','alive','dead','kỹ sư Hà')
  put(f.brother === 'bound' ? 'friend' : f.brother,'friend','dead','em trai Vy')
  // Found out in his stead, whoever came along (chapter 9).
  if (f.brother === 'friend') gone.push('anh bạn của em trai Vy')
  put(f.family,'saved','','gia đình ở khu phố trống')
  if (f.family === 'lost') sought.push('gia đình ở khu phố trống')
  // Who paid for what he did elsewhere (coda.js, passage.js).
  if (f.family === 'saved') gone.push('hai ông bà già ở khu phố trống')
  put(f.barge,'saved','','sáu người trên sà lan')
  put(f.barge,'','lost','sáu người trên sà lan')
  put(f.boatmen,'saved','lost','hai người lái thuyền')
  if (f.boatmen === 'saved') gone.push('bà cụ bán cháo')
  put(f.bombs,'clear','lost','bác ghi sổ ngoài đảo')
  // Of the two on the island one was got out; the other was shot there, where
  // the bombs went off, or else taken away.
  const RADIO = f.held === 'ha' ? 'cô kỹ sư sóng' : 'kỹ sư Hà', TIN = 'anh kỹ sư điện', had = f.fallen === 'tin' ? 'power' : f.fallen ? 'radio' : f.engineer
  if (had) {
    (f.fallen ? gone : home).push(had === 'power' ? TIN : RADIO)
    if (f.bombs) (f.bombs === 'lost' ? gone : sought).push(had === 'power' ? RADIO : TIN)
  }
  if (f.khoi === 'free') gone.push('bác tài quay lại đón người')
  put(f.folk,'saved','','bảy người trên xe buýt')
  if (f.folk === 'lost' && f.bus === 'stay') home.push('bốn người trên xe buýt')
  // Of the old squad: Vạc does not, whatever he did.
  put(f.ken,'spared','dead','Kền')
  if (f.vac) gone.push('Vạc')
  put(f.nhan,'home','lost','Nhạn')
  put(f.folk,'','lost',f.bus === 'stay' ? 'ba người trên xe buýt' : 'bảy người trên xe buýt')
  put(f.colonel,'','kill','Khôi')
  // Those who opened to the voice of the station (chapter 9).
  if (f.mic === 'off') sought.push('người ở cả một dãy nhà')
  return {home,gone,sought}
}
const big = t => t[0].toUpperCase()+t.slice(1)
// The chapters in which a piece of evidence was to be had and is not in hand.
const missed = f => [[1,f.family === 'saved'],[4,f.book === 'lost'],[5,f.bombs === 'lost'],[6,f.safe === 'shut'],[7,f.tape === 'lost'],[8,f.grid === 'dark' || f.deal === 'real' && f.book !== 'lost'],[9,f.order === 'lost']].filter(m => m[1]).map(m => m[0])
// `rows`: who comes home, who does not, and what it hung on (../status.js).
export function ending(f = {}) {
  const e = ENDINGS[f.end]
  if (!e) return null
  const {home,gone,sought} = fates(f), seen = endings(f.end).length, n = Math.min(MOST,Number(f.proof) || 0), out = missed(f)
  const why = `Bằng chứng ${n}/${MOST}, cần ${ENOUGH}`+(out.length ? ': hụt ở chương '+out.join(', ') : '')+'. '+(f.signal === 'strong' ? 'Sóng mạnh.' : 'Sóng yếu.')
  return {id:f.end,n:e.n,title:`Kết cục ${e.n}/4: ${e.title}`,text:[f.end === 'truth' && f.air === 'hide' ? AGAINST : f.end === 'silence' && (f.trust === 'gone' || f.brother === 'dead') ? PARTED : e.text,['truth','heroes'].includes(f.end) && TRIED[f.colonel],f.held === 'ha' && GUILT[f.end],`Đã thấy ${seen}/4 kết cục.`].filter(Boolean).join(' '),
    rows:[{name:'Về nhà',well:true,text:home.join(', ')},{name:'Không về nữa',well:false,text:gone.join(', ')},{name:'Chưa tìm thấy',well:false,text:sought.join(', ')},{name:'Vì sao',well:n >= ENOUGH && f.signal === 'strong',text:why}].filter(r => r.text).map(r => ({...r,text:big(r.text)+(r.text.endsWith('.') ? '' : '.')}))}
}
