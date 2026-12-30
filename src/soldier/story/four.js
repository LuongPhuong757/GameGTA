// Chapter 4, "Cuốn sổ": Kyoto unseen. A device at the head of one of its
// lanes tells, in cipher, which of three places holds the ledger; then the
// brother Vy lost sight of, and two ways out (kyoto.js; which of each, the
// dice say). See one.js and director.js for how a chapter is written. In a
// beat with `watch` guards stand about unaware (stealth.js), and in one with
// `quiet` they have still to call the rest: once they do, what follows is
// loud and against time. In the ones with `spares` someone stands before him:
// whoever has listened, to Vy and then behind the houses, knows who, by what he
// whistles (`tune`), before a word is said. Only the cipher can be lost for good:
// then the ledger burns, and half a page of it is left.
import {BREAKS,HIDES,SETS,STEPS,TOPS,WATCH,WAYS,WORKS,brother,kyoto} from './kyoto.js'
import {HA,LAM} from './saga.js'
import {createPart} from '../heroes.js'
import {createStealth} from './stealth.js'
import {createSummit} from './summit.js'

// On the drive there, of the brother she cannot reach.
const KNOWN = {ken:['spared','dead']}
const UT = [[.3,['Vy','Út, em tôi, gác kho ở xa. Tháng nào cũng gửi tiền lợp mái, tôi dặn giữ mà nó không nghe.']],[.3,['Cắt','Vậy cậu ấy an toàn hơn cả hai ta.']],
  // Of the night they were stopped (six.js, his notebook).
  [.46,['Cắt','Khẩu súng lục hôm đó nạp đủ đạn. Ai đi cướp mà lại nạp đạn cho mình?']],
  // Of the two whom he has not met yet; where Kền was met.
  [.62,['Cắt','Kền làm vì nợ. Hai người còn lại trong tổ tôi, Vạc với Nhạn, thì không đời nào.',KNOWN]],[.64,['Vy','Nhạn là ai?',KNOWN]],[.66,['Cắt','Đứa nhỏ nhất tổ. Đi đâu về cũng trèo cửa sổ, chưa bao giờ đi cửa chính.',KNOWN]]]
const GATE = {goal:'Tới cổng Kyoto, nơi giấu cuốn sổ',place:'gate',on:kyoto(226,239),within:12}
// Where it is, as the cipher tells it, and how he gets there.
const WHERE = [
  {goal:'Tới lầu vàng bên hồ, hạ êm lính canh',take:'Lấy cuốn sổ trong lầu vàng',by:'gold',at:kyoto(112,40),last:'Hạ êm mấy tên canh trước lầu rồi hãy vào.',lines:[
    ['Cắt','"Dưới mái vàng, sát mặt nước." Là lầu vàng bên hồ.'],
    ['Vy','Đi men theo mấy thùng hàng phía tây. Trước lầu có tên mang khiên, đợi nó quay lưng.']],loud:'Chúng khép vòng quanh hồ! Tới lầu vàng trước chúng!'},
  {goal:'Tới nhà dài cạnh vườn cát, hạ êm lính canh',take:'Lấy cuốn sổ dưới hiên nhà dài',by:'hall',at:kyoto(80,191),last:'Một tên đứng ngay cửa hiên. Hạ êm nó rồi hãy vào.',lines:[
    ['Cắt','"Sau vườn cát, dưới hiên nhà dài." Phía tây nam.'],
    ['Vy','Vườn cát trống lắm, đừng băng qua giữa. Nấp sau thùng hàng, đợi tên đi tuần quay lưng.']],loud:'Chúng tràn vào vườn cát! Tới nhà dài trước chúng!'},
  {goal:'Tới sân khấu múa, hạ êm lính canh',take:'Lấy cuốn sổ trên sân khấu múa',by:'dance',at:kyoto(318,160),last:'Hạ êm cả hai rồi hãy lên sân khấu.',lines:[
    ['Cắt','"Trước sân khấu, chỗ người múa đứng." Phía đông.'],
    ['Vy','Hai tên đi qua đi lại trước sân khấu. Nấp sau thùng, tách từng tên một ra.']],loud:'Chúng đang quây sân khấu! Tới đó trước chúng!'}]
// While she still says more to him than she must.
const TALKS = {brother:['friend','bound']}
// Those who come with petrol for the ledger, and those who are after half of it.
const BURN = {goal:'Hạ toán lính mang xăng tới đốt sổ',force:{waves:1,size:4,shooters:2,skill:.9,roles:['rush','medic']},lines:[
  ['Vy','Chúng xách can xăng tới kìa! Đừng để tên nào lại gần chỗ cuốn sổ!']]}
const HALF = {goal:'Giữ nửa trang sổ, đánh lui toán lính',force:{waves:1,size:4,shooters:2,skill:.9,roles:['rush']},lines:[
  ['Vy','Chúng thấy anh cầm nó rồi! Nửa trang cũng phải giữ, đánh lui chúng đi!']]}
// The watch as it is changed, met at the gate; or, on foot by the kerb, those who lie in wait.
const RELIEF = {goal:'Hạ toán đổi gác ở cổng',force:{waves:1,size:4,shooters:2,skill:.86,roles:['rush']},lines:[
  ['Vy','Toán đổi gác ra sớm hơn ta tính! Hạ chúng trước khi chúng vào thay gác!']]}
const OUT = [
  {far:'Thoát khỏi Kyoto: tới chân đồi phía đông',door:'Phá cổng lên đền, lối thoát khỏi Kyoto',hold:'Hạ toán lính giữ đền, chúng chặn lối thoát',end:'Thoát khỏi Kyoto qua đền trên đồi',rear:'Dưới chân đồi',
    cold:'Cổng lớn khoá rồi. Tôi ra lối đền trên đồi phía đông, cầm theo TNT.',say:'Cổng lớn bị chặn. Đường ngàn cổng đỏ phía đông lên đền, sau đền là lối ra.',
    top:'Trên đền có một toán mạnh giữ sẵn: toán trưởng, khiên, một tay bắn tỉa trên chòi.',below:'Bọn còn sót dưới này mà nghe súng thì sẽ lên bít đường sau lưng anh. Dọn trước, hoặc chịu hai đầu.',clean:'Dưới này sạch rồi, sẽ không ai bít đường sau lưng anh. Lên đi.',
    many:'Bọn dưới kia lên tới rồi! Anh bị kẹp hai đầu!',none:'Dưới kia sạch rồi, dồn sức lên trên đi.',front:'Sau đền còn một tốp nữa, chúng vòng ra kìa!',
    coldTop:'Trên đền có một toán. Mạnh.',coldBelow:'Bọn dưới này nghe súng sẽ lên theo.',coldClean:'Dưới này sạch.',coldMany:'Bọn dưới lên. Hai đầu.',coldNone:'Dưới sạch. Còn trên đó.',coldFront:'Thêm một tốp, sau đền.'},
  {far:'Thoát khỏi Kyoto: tới rừng tre phía bắc',door:'Phá cổng bắc, lối thoát khỏi Kyoto',hold:'Hạ toán lính chặn lối thoát ngoài cổng bắc',end:'Thoát ra ngã tư ngoài cổng bắc',rear:'Trong vườn sau lưng',
    cold:'Cổng lớn khoá rồi. Tôi ra cổng bắc qua rừng tre, cầm theo TNT.',say:'Cổng lớn bị chặn. Ta ra lối cổng bắc, đi xuyên qua rừng tre phía sau tháp.',
    top:'Ngoài cổng bắc có một toán mạnh chặn ngã tư: toán trưởng, khiên, một tay bắn tỉa.',below:'Bọn còn sót trong vườn mà nghe súng thì sẽ ra bít cổng sau lưng anh. Dọn trước, hoặc chịu hai đầu.',clean:'Trong vườn sạch rồi, sẽ không ai bít cổng sau lưng anh. Ra đi.',
    many:'Bọn trong vườn ra tới cổng rồi! Anh bị kẹp hai đầu!',none:'Trong vườn sạch rồi, dồn sức ra phía trước đi.',front:'Còn một tốp nữa từ đầu phố kia, chúng tới kìa!',
    coldTop:'Ngoài cổng có một toán. Mạnh.',coldBelow:'Bọn trong vườn nghe súng sẽ ra theo.',coldClean:'Trong vườn sạch.',coldMany:'Bọn trong vườn ra. Hai đầu.',coldNone:'Trong vườn sạch. Còn ngoài đó.',coldFront:'Thêm một tốp, đầu phố.'}]

// Seen, and the bell has rung: hard, and against time. What sank with the
// ammunition ship they do without.
const alarm = (bell, id, lines) => [['loose',null],'sunk'].map((arms,k) => ({kind:'fight',save:true,loud:bell,when:{arms},limit:[150,180],goal:'Phá vòng vây trước khi cả khu kéo tới',gift:{kind:k ? 'grenade' : 'rocket',id:id+k},
  force:{waves:1,size:k ? 4 : 5,shields:1,shooters:2,skill:.9,roles:k ? ['rush','medic'] : ['rush','bomber','medic']},facts:{kyoto:'loud'},lines}))

// How he leaves, by what became of the one who stood before him: the doors
// opened and the men called off; a bar to blow; or all of them after him. At the
// end of either way a strong team stands (summit.js), whatever he chose; who
// was left alive on the way there (`counts`) comes up behind him then.
const leave = OUT.flatMap((o, k) => {
  const way = WAYS[k], roll = ['out',k], end = {place:'out',on:way.end,within:way.within}, foot = {place:'foot',on:way.foot,within:6}, counts = {counts:true,rear:o.rear}
  const door = {kind:'break',timed:true,roll,...counts,top:k,goal:o.door,place:'bar',what:way.id,on:way.bar}
  const hold = {kind:'clear',save:true,roll,rear:o.rear,top:k,goal:o.hold,place:'summit',on:TOPS[k].at,stand:{men:6,more:[4,4],shields:1,high:1}}
  // What she says of those left behind him: before he goes on, and once there is shooting.
  const words = {some:['Vy',o.below],clean:['Vy',o.clean],many:['Vy',o.many],none:['Vy',o.none],front:['Vy',o.front]}
  const cold = {some:['Vy',o.coldBelow],clean:['Vy',o.coldClean],many:['Vy',o.coldMany],none:['Vy',o.coldNone],front:['Vy',o.coldFront]}
  return [
    {kind:'go',save:true,...counts,roll,when:{brother:'bound'},patrol:1+k,limit:[210,240],goal:o.far,...foot,gift:{kind:'tnt',id:'four-b'+k},lines:[
      ['Vy',o.say],['Vy','Cửa ở đó khoá, cầm theo TNT. Có một tốp đang lùng: hạ chúng ở đây, hoặc chúng sẽ bám theo anh.']]},
    {kind:'go',save:true,...counts,roll,when:{brother:'dead'},limit:[200,230],patrol:k,goal:o.far,...foot,gift:{kind:'tnt',id:'four-d'+k},force:{waves:1,size:5,shooters:2,skill:.92,roles:['rush','bomber']},lines:[['Cắt',o.cold]]},
    {...door,when:{brother:'bound'},patrol:1,words,gift:{kind:'tnt',id:'four-tb'+k},lines:[['Vy',o.top]]},
    {...door,when:{brother:'dead'},patrol:2,words:cold,gift:{kind:'tnt',id:'four-td'+k},lines:[['Vy',o.coldTop]]},
    {...hold,when:{brother:'friend'},words,lines:[['Vy',o.say],['Vy',o.top],['Em trai Vy','Cửa tôi mở rồi, nhưng toán đó không nghe lệnh tôi. Anh phải tự qua thôi.']]},
    {...hold,when:{brother:'bound'},words,lines:[['Cắt','Cổng mở rồi. Tôi đi đây.']]},
    {...hold,when:{brother:'dead'},words:cold,lines:[['Giọng lạ','Hắn đây rồi! Không để hắn ra khỏi đây!']]},
    {kind:'go',timed:true,roll,goal:o.end,...end}]
})

export const four = {
  title:'Cuốn sổ', number:4, lastShot:true, left:'Còn 44 giờ', next:'Chương 5: Đảo San Hô', post:'b', from:[-580,-235], knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, solids:() => STEPS, scene:env => burning(env,createSummit(env,createStealth(env,{teams:WATCH,spares:brother,calls:facts => facts.radio === 'heard' ? 14 : 10}),{tops:TOPS,stones:STEPS})),
  beats:[
    {kind:'talk',lines:[
      ['Vy','Ta đang ở sau lưng Chốt B. Kyoto cuối đại lộ này, Lâm giấu cuốn sổ trong đó.'],
      ['Vy','Lâm ghi chỗ giấu bằng mã, trong một cái máy ở đó. Chúng giữ máy, nhưng chưa giải được.']]},
    // The gates of the canal in chapter 2, open or stuck.
    {kind:'talk',when:{canal:'open'},gift:{kind:'medkit',id:'four-canal'},lines:[
      ['Người chèo thuyền','Nước kênh chảy lại, tôi chở lên được thùng thuốc. Tôi để sẵn gần chỗ anh đó.']]},
    {kind:'talk',when:{canal:'shut'},lines:[
      ['Vy','Cổng kênh Venice còn kẹt, không thuyền nào chở đồ lên cho anh được.']]},
    {kind:'talk',when:{boatmen:'saved'},gift:{kind:'rocket',id:'four-boat'},lines:[
      ['Người lái thuyền','Người lái thuyền đây. Mạng tôi còn là nhờ anh. Tôi để sẵn cho anh một thùng.']]},
    {kind:'talk',tune:'vy',lines:[
      ['Cắt','Lại bài đó.',null,{for:4.2}],
      ['Vy','Bài của Út, em tôi. Tôi ngân lúc chờ máy, mà nó vẫn không bắt.']]},

    // By car, before the watch is changed; or past those who wait at the kerb.
    {kind:'go',save:true,roll:['road',0],limit:[150,180],...GATE,goal:'Tới Kyoto tìm cuốn sổ, trước giờ đổi gác',facts:{shift:'in'},wake:RELIEF,at:UT,lines:[
      ['Vy','Sắp tới giờ đổi gác, cổng vắng được một lúc. Lấy một chiếc xe, chạy thẳng lên phía bắc!']]},
    {kind:'clear',save:true,roll:['road',1],sides:[[-572,-320]],captors:4,shields:1,goal:'Phá ổ phục kích trên đường tới Kyoto',place:'kerb',on:[-568,-566,-19.2],lines:[
      ['Vy','Lấy một chiếc xe mà đi. Chúng phục sẵn dọc đường: một tốp gần đây, ổ chính ở giữa phố.'],
      ['Vy','Không dọn ổ đó thì lúc về ta kẹt giữa hai đầu. Nấp sau xe mà bắn!']]},
    {kind:'go',save:true,timed:true,roll:['road',1],sides:[[-568,-700]],...GATE,at:UT,lines:[
      ['Vy','Thông rồi. Kyoto ở cuối đường, coi chừng còn một tốp trước cổng.']]},
    {kind:'talk',when:{barge:'saved'},lines:[
      ['Ông Tư','Ông Tư lái đò đây. Bà con vừa đốt pháo ngoài bờ sông, vài tên gác cổng chạy ra đó rồi.']]},

    // The lane, and the man at the device.
    ...SETS.flatMap((s,k) => [
      {kind:'go',save:true,watch:true,quiet:'bell',roll:['set',k],goal:'Lẻn tới máy mã ghi chỗ giấu sổ, hạ êm tên giữ',place:'lane',on:s.lane,within:4,gift:{kind:'grenade',id:'four-k'+k},lines:[
        ['Vy','Bỏ xe lại, từ đây phải đi êm. Bấm nhanh Shift để đi khom, chúng khó thấy và khó nghe hơn.'],
        ['Vy',k ? 'Đừng đi giữa phố. Có một hẻm nhỏ bên phải, sau dãy nhà.' : 'Đừng đi giữa phố. Có một hẻm nhỏ bên trái, sau dãy nhà.'],
        ['Vy','Bị thấy thì một tên sẽ gọi bộ đàm. Hạ tên có dấu đỏ trước khi hắn gọi xong!']]},
      {kind:'clear',save:true,timed:true,watch:true,quiet:'bell',roll:['set',k],goal:'Lẻn tới máy mã ghi chỗ giấu sổ, hạ êm tên giữ',place:'set',on:s.on,lines:[
        ['Vy','Bấm X cầm dao, đi khom tới sau lưng, một nhát là xong. Xác nằm giữa lối đi thì chúng sẽ thấy.'],
        ['Vy','Máy mã ở cuối hẻm, một tên đang giữ.']]}]),
    ...alarm('bell','four-l',[
      ['Vy','Cả khu biết rồi! Phá một phía mà ra, đừng để chúng khép vòng!'],
      ['Vy','Tên đi đầu mang khiên! Vòng ra sau, bắn vào chân, hoặc ném lựu đạn.']]),
    ...SETS.map((s,k) => ({kind:'solve',save:true,watch:true,roll:['set',k],riddle:'cipher',level:3,limit:[150,180],goal:'Giải mã xem cuốn sổ giấu ở đâu',place:'set',prop:'case',on:s.on,panel:'sheet',panelProp:'panel',panelOn:s.sheet,lines:[
      ['Vy','Máy ghi chỗ giấu bằng mã. Bảng khoá treo ở phía '+(k ? 'đông' : 'tây')+', cách đó một đoạn.']],
      stake:{name:'Mã chỗ giấu sổ',won:'Có trọn cuốn sổ làm bằng chứng, và biết ca gác ở chương sau.',lost:'Sổ cháy còn nửa trang. Chương sau có thêm một tốp lính chờ bạn.',later:'chương 5, 8, 9'},
      fail:{facts:{book:'lost'},lines:[['Vy','Máy tự khoá rồi! Khoan... có khói kìa. Chúng tìm ra cuốn sổ trước ta, đang đốt nó!']]}})),
    // Someone goes by beyond the houses, and has seen him.
    {kind:'talk',when:{book:null},tune:'ut',lines:[['Cắt','Có ai đang huýt sáo sau dãy nhà. Đứng im đã.',null,{for:4.3}]]},
    {kind:'talk',lines:[
      ['Giọng lính','Đội tìm kiếm đây. Tôi thấy một người bên máy mã... À không, con mèo thôi. Hết.'],
      ['Vy','Khoan. Cho tôi nghe lại giọng đó...']]},

    // To where it is, unseen, or with them after him; or to what is left.
    // Those who stand right before it have to go first.
    ...WHERE.map((w,k) => ({kind:'clear',save:true,watch:true,quiet:'bell-2',when:{book:null},roll:['hide',k],goal:w.goal,place:w.by,on:w.at,lines:[...w.lines,['Vy',w.last]]})),
    ...WHERE.map((w,k) => ({kind:'go',save:true,timed:true,watch:true,quiet:'bell-2',when:{book:null},roll:['hide',k],goal:w.take,place:'ledger',prop:'ledger',on:HIDES[k].ledger,within:3.2})),
    ...WHERE.map((w,k) => ({kind:'go',save:true,loud:'bell-2',when:{book:null},roll:['hide',k],limit:[150,180],facts:{kyoto:'loud'},goal:w.take,place:'ledger',prop:'ledger',on:HIDES[k].ledger,within:3.2,force:{waves:1,size:3,shooters:1,skill:.88,roles:['rush']},lines:[['Vy','Chuông lại kêu! Chúng biết anh tìm gì rồi.'],['Vy',w.loud]],
      wake:BURN})),
    ...WHERE.map((w,k) => ({kind:'go',save:true,when:{book:'lost'},roll:['hide',k],limit:[170,200],goal:'Tới chỗ khói, cứu cuốn sổ đang cháy',place:'ledger',prop:'ledger',on:HIDES[k].ledger,within:3.4,force:{waves:1,size:4,shooters:2,skill:.88,roles:['rush']},lines:[
      ['Vy','Theo cột khói mà chạy! Lửa chưa cháy hết đâu!']]})),
    {kind:'use',save:true,when:{book:null},goal:'Đọc cuốn sổ',place:'ledger',prop:'ledger',time:6,facts:{book:'read',proof:'+1'},lines:[
      ['Cắt','Số đo từng giờ, chép tay, số bảy nào cũng gạch hai gạch. Chưa bao giờ có khí độc.'],
      ['Cắt','Kẹp cuối sổ là tờ báo cáo giả, nói có khí độc. Tổ Chim Cắt của tôi ký, mà không đọc.'],
      ['Vy','Tổ của anh đã ký vào đó sao?'],
      ['Cắt','Ừ. Còn đây là hai người cùng đo với Lâm: kỹ sư Hà, kỹ sư Tín.',LAM],
      ['Cắt','Ừ. Còn đây là ba người cùng đo với Lâm: kỹ sư Hà, kỹ sư Tín, kỹ sư Nguyệt.',HA]]},
    {kind:'use',timed:true,when:{book:'lost'},goal:'Dập lửa, cứu trang sổ',place:'ledger',prop:'ledger',time:5,sets:'fire',wake:HALF,lines:[
      ['Cắt','Cháy gần hết. Còn mấy số đo thật, và chữ ký tổ Chim Cắt dưới tờ báo cáo khí độc giả.'],
      ['Cắt','Có tên hai người cùng đo: kỹ sư Hà, kỹ sư Tín. Nửa trang này không đủ để ai tin.',LAM],
      ['Vy','Vậy thì ta cần chính hai người đó.',LAM],
      ['Cắt','Có tên ba người cùng đo: Hà, Tín, Nguyệt. Nửa trang này không đủ để ai tin.',HA],
      ['Vy','Vậy thì ta cần chính những người đó.',HA]]},
    {kind:'talk',when:{kyoto:null},gift:{kind:'cover',id:'four-still'},facts:{kyoto:'quiet'},lines:[
      ['Vy','Anh đi êm quá, nửa trại của chúng còn đang ngủ. Lúc ra sẽ bớt hẳn một toán.',{book:'read'}],
      ['Vy','Chỉ toán đốt sổ biết anh ở đây, nửa trại kia chưa hay. Lúc ra sẽ bớt hẳn một toán.',{book:'lost'}]]},

    // Who let him go by the device comes round the corner, and stands before him.
    ...HIDES.map((h,k) => ({kind:'talk',cut:true,spares:true,tune:'ut',roll:['hide',k],goal:'Đứng yên',place:'soldier',on:h.brother.stand,lines:[
      [null,'',null,{for:3.9}],
      ['Giọng lính','Đứng yên! Khoan... là anh à. Hồi nãy tôi thấy anh, tôi không báo.'],
      ['Cắt','Vậy sao giờ cậu chĩa súng vào tôi?'],
      ['Vy','Út? Là em à, Út? Cắt, đó là em trai tôi!'],
      ['Giọng lính','Chị Vy...? Người ta nói chị chết vì khí độc rồi mà.'],
      ['Vy','Em nói em gác kho ở xa mà.'],
      ['Em trai Vy','Gác kho thì bao giờ mới đủ tiền lợp mái, chị.'],
      ['Vy','Mái dột thì lấy chậu mà hứng. Về đi, Út.']]})),
    {kind:'choose',id:'brother',spares:true,save:true,goal:'Quyết định về em trai Vy',options:[
      {id:'friend',title:'Tin cậu ấy',text:'Cậu ấy hứa mở cửa và gọi lính đi chỗ khác. Nếu nói dối, cả khu sẽ biết bạn ở đâu.'},
      {id:'bound',title:'Trói lại',text:'Không ai phải chết. Nhưng bạn phải tự tìm đường ra.'},
      {id:'dead',title:'Bắn',text:'Cậu ta mặc áo lính địch, đã thấy mặt bạn, tay cầm bộ đàm. Vy sẽ nghe thấy hết.'}]},
    ...WAYS.map((w,k) => ({kind:'talk',cut:true,roll:['out',k],when:{brother:'friend'},sets:w.id,lines:[
      ['Em trai Vy','Đội tìm kiếm đây! Hắn chạy về cổng tây, tất cả qua đó!'],
      ['Em trai Vy','Cửa tôi mở rồi, anh đi đi. Chị à... tháng này em chưa gửi tiền được.'],
      ['Vy','Không cần gửi. Em về là được.']]})),
    {kind:'use',cut:true,save:true,when:{brother:'bound'},goal:'Trói em trai Vy lại',place:'soldier',time:3,lines:[
      ['Em trai Vy','Anh trói chặt vào, để chúng tin là tôi bị đánh úp.'],
      ['Vy','Nằm yên nhé Út. Bảy tầng nhà chị còn cõng em được, chị sẽ quay lại.']]},
    // She does not get to the end of it: his rifle goes off in the middle of a
    // word (stealth.js, deed.js), and that shot has a sound of its own, with
    // nothing beside it (last-shot.js): no music from here on, and she somewhat
    // lower. Told once; who falls after it begins past it.
    {kind:'talk',mood:'still',cut:true,save:true,spares:true,when:{brother:'dead'},lines:[
      ['Vy','Khoan! Cắt, đừng! Nó là em tôi, nó mới có mười ch—',null,{for:3.2,sets:'brother-shot',early:.05,low:.45}],
      [null,'',null,{for:5}],
      ['Cắt','Vy.'],
      [null,'',null,{for:1.6}],
      ['Cắt','Vy, trả lời tôi đi.'],
      [null,'',null,{for:2.4}]]},
    // Whoever calls them does not know how many are down: only that nobody
    // answers. Unseen till then: the post by where they stand; else all of them.
    ...HIDES.map((h,k) => ({kind:'talk',mood:'still',spares:true,roll:['hide',k],when:{brother:'dead',kyoto:'quiet'},lines:[
      ['Giọng lạ',`Chốt ${h.post}, trả lời đi.`],
      [null,'',null,{for:2.5}],
      ['Giọng lạ',`...Chốt ${h.post}?`],
      [null,'',null,{for:1.5}],
      ['Giọng lạ','Khoá hết các lối ra. Tìm cho ra hắn!']]})),
    {kind:'talk',mood:'still',spares:true,when:{brother:'dead',kyoto:'loud'},lines:[
      ['Giọng lạ','Đội tìm kiếm, trả lời đi.'],
      [null,'',null,{for:2.5}],
      ['Giọng lạ','Cả toán không còn ai trả lời. Tìm cho ra hắn!']]},
    {kind:'fight',save:true,when:{kyoto:'loud',brother:['bound','dead']},limit:[150,180],goal:'Thoát khỏi Kyoto: phá toán lính chặn đường',gift:{kind:'grenade',id:'four-out'},force:{waves:1,size:4,shields:1,shooters:2,skill:.92,roles:['captain','medic']},lines:[
      ['Giọng lạ','Hắn còn trong khu! Toán trưởng đâu, dẫn quân chặn hết các lối ra!']]},
    ...leave,

    {kind:'talk',cut:true,roll:['out',1],when:{family:'saved'},gift:{kind:'grenade',id:'four-kin'},lines:[
      ['Người mẹ','Gia đình anh cứu trong thành phố đây. Chúng tôi để sẵn cho anh ít đồ ở ngã tư.']]},
    {kind:'talk',cut:true,when:{book:'read'},lines:[
      ['Cắt','Cuốn sổ còn nguyên. Nhưng tổ tôi đã ký vào tờ báo cáo giả kẹp trong đó.'],
      ['Vy','Một cuốn sổ thì chúng bảo ta bịa. Phải có thêm giấy tờ, và người đo làm chứng.',TALKS],
      ['Cắt','Kẹp cuối sổ còn tờ ca gác của một hòn đảo, chép tay từng giờ.']]},
    {kind:'talk',cut:true,when:{book:'lost'},lines:[
      ['Cắt','Chỉ còn nửa trang giấy cháy.'],
      ['Vy','Nửa trang có hai cái tên. Người thì chúng không đốt được.',{...LAM,...TALKS}],
      ['Vy','Nửa trang có ba cái tên. Người thì chúng không đốt được.',{...HA,...TALKS}]]},
    {kind:'talk',when:{brother:'friend'},lines:[
      ['Vy','Em tôi vừa nhắn: kỹ sư Hà và kỹ sư Tín bị giam trên Đảo San Hô, giữa cửa sông.',LAM],
      ['Vy','Em tôi vừa nhắn: kỹ sư Tín và kỹ sư Nguyệt bị giam trên Đảo San Hô, giữa cửa sông.',HA],
      ['Cắt','Cậu ấy còn ở trong đó à?'],
      ['Vy','Nó nói ở lại thì giúp được nhiều hơn. Ta đi cứu hai người kia trước.',LAM],
      ['Vy','Nó nói ở lại thì giúp được nhiều hơn. Ta ra đảo trước, rồi lên lâu đài đón Hà.',HA]]},
    {kind:'talk',when:{brother:'bound'},tune:'ut',lines:[
      ['Cắt','Kênh của chúng có tiếng huýt sáo.',null,{for:4}],
      ['Vy','Chúng cởi trói cho nó rồi. Ít nhất nó còn sống.']]},
    {kind:'talk',when:{brother:'bound'},lines:[
      ['Vy','Tôi tìm ra rồi: kỹ sư Hà và kỹ sư Tín bị giam trên Đảo San Hô, giữa cửa sông.',LAM],
      ['Vy','Tôi tìm ra rồi: kỹ sư Tín và kỹ sư Nguyệt bị giam trên Đảo San Hô, giữa cửa sông.',HA]]},
    {kind:'talk',when:{brother:'dead'},lines:[
      ['Cắt','Trong áo cậu ấy có phong bì tiền. Ngoài ghi: "Lợp mái".'],
      [null,'',null,{for:4}],
      ['Vy','Kỹ sư Hà với kỹ sư Tín bị giam trên Đảo San Hô, giữa cửa sông.',LAM],
      ['Vy','Kỹ sư Tín với kỹ sư Nguyệt bị giam trên Đảo San Hô, giữa cửa sông.',HA],
      ['Vy','Cứu họ đi.']]}
  ]
}

// Where the ledger lies the smoke goes up once they have set fire to it, till
// it is put out. And he who spares the player, the only one here whom no round
// may touch, has his own face.
function burning(env, guards) {
  const own = env.ctx?.scene && env.kit ? createPart(env.ctx,'ut-s','ut') : null, face = () => own?.step(env.foes.men.find(m => m.on && !m.dead && m.safe) ?? null)
  function burn(dt, now) {
    if (now?.facts?.book !== 'lost' || now.broken.fire) return
    const [x,z,y] = HIDES[now.run.rolls.hide].ledger
    env.blaze?.burn({x,y:y+.4,z:z-1.9},dt,.45,1.1,1,0)
  }
  return Object.assign(Object.create(guards),{
    step(dt, now, story) { guards.step(dt,now,story); burn(dt,now); face() },
    watch(dt, told, now, story) { guards.watch(dt,told,now,story); burn(dt,now); face() }})
}
