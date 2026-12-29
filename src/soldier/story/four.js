// Chapter 4, "Cuốn sổ": Kyoto unseen. A device at the head of one of its
// lanes tells, in cipher, which of three places holds the ledger; then the
// brother Vy lost sight of, and two ways out (kyoto.js; which of each, the
// dice say). See one.js and director.js for how a chapter is written. In a
// beat with `watch` guards stand about unaware (stealth.js), and in one with
// `quiet` they have still to call the rest: once they do, what follows is
// loud and against time. In the ones with `spares` someone stands before him.
import {BREAKS,HIDES,SETS,WATCH,WAYS,WORKS,brother,kyoto} from './kyoto.js'
import {HA,LAM} from './saga.js'
import {createStealth} from './stealth.js'

const GATE = {goal:'Tới cổng lớn Kyoto',place:'gate',on:kyoto(226,239),within:12}
// Where it is, as the cipher tells it; how he gets there; and what burns if
// they are quicker.
const WHERE = [
  {goal:'Tới lầu vàng bên hồ',by:'gold',at:kyoto(112,40),last:'Hạ êm mấy tên canh trước lầu rồi hãy vào.',lines:[
    ['Cắt','"Dưới mái vàng, sát mặt nước." Là lầu vàng bên hồ.'],
    ['Vy','Đi men theo mấy thùng hàng phía tây. Trước lầu có tên mang khiên, đợi nó quay lưng.']],loud:'Chúng khép vòng quanh hồ! Tới lầu vàng trước chúng!'},
  {goal:'Tới nhà dài cạnh vườn cát',by:'hall',at:kyoto(80,191),last:'Một tên đứng ngay cửa hiên. Hạ êm nó rồi hãy vào.',lines:[
    ['Cắt','"Sau vườn cát, dưới hiên nhà dài." Phía tây nam.'],
    ['Vy','Vườn cát trống lắm, đừng băng qua giữa. Nấp sau thùng hàng, đợi tên đi tuần quay lưng.']],loud:'Chúng tràn vào vườn cát! Tới nhà dài trước chúng!'},
  {goal:'Tới sân khấu múa',by:'dance',at:kyoto(318,160),last:'Hạ êm cả hai rồi hãy lên sân khấu.',lines:[
    ['Cắt','"Trước sân khấu, chỗ người múa đứng." Phía đông.'],
    ['Vy','Hai tên đi qua đi lại trước sân khấu. Nấp sau thùng, tách từng tên một ra.']],loud:'Chúng đang quây sân khấu! Tới đó trước chúng!'}]
// Those who come with petrol for the ledger, and those who are after half of it.
const BURN = {goal:'Hạ toán lính mang xăng tới đốt sổ',force:{waves:1,size:4,shooters:2,skill:.9,roles:['rush','medic']},lines:[
  ['Vy','Chúng xách can xăng tới kìa! Đừng để tên nào lại gần chỗ cuốn sổ!']]}
const HALF = {goal:'Giữ nửa trang sổ, đánh lui toán lính',force:{waves:1,size:4,shooters:2,skill:.9,roles:['rush']},lines:[
  ['Vy','Chúng thấy anh cầm nó rồi! Nửa trang cũng phải giữ, đánh lui chúng đi!']]}
// The watch as it is changed, met at the gate; or, on foot by the kerb, those who lie in wait.
const RELIEF = {goal:'Hạ toán đổi gác ở cổng',force:{waves:1,size:4,shooters:2,skill:.86,roles:['rush']},lines:[
  ['Vy','Toán đổi gác ra sớm hơn ta tính! Hạ chúng trước khi chúng vào thay gác!']]}
const OUT = [
  {far:'Chạy tới đường ngàn cổng',run:'Chạy lên đường ngàn cổng',door:'Phá cổng lên đền',end:'Lên ngôi đền trên đồi',
    cold:'Đường ngàn cổng, phía đông.',say:'Cổng lớn bị chặn. Còn đường ngàn cổng đỏ phía đông, dẫn lên ngôi đền trên đồi.',after:'Chúng bám theo lên đồi! Đừng dừng lại, còn mấy bậc nữa thôi!'},
  {far:'Chạy tới rừng tre',run:'Chạy xuyên rừng tre',door:'Phá cổng bắc',end:'Chạy ra khỏi cổng bắc',
    cold:'Rừng tre, phía bắc.',say:'Cổng lớn bị chặn. Còn cổng bắc, đi xuyên qua rừng tre phía sau tháp.',after:'Chúng bám theo sau! Xe tôi gửi ở bên phải, ngoài cổng!'}]

// Seen, and the bell has rung: hard, and against time. What sank with the
// ammunition ship they do without.
const alarm = (bell, id, lines) => [['loose',null],'sunk'].map((arms,k) => ({kind:'fight',save:true,loud:bell,when:{arms},limit:[150,180],goal:'Phá vòng vây trước khi cả khu kéo tới',gift:{kind:k ? 'grenade' : 'rocket',id:id+k},
  force:{waves:1,size:k ? 4 : 5,shields:1,shooters:2,skill:.9,roles:k ? ['rush','medic'] : ['rush','bomber','medic']},facts:{kyoto:'loud'},lines}))

// How he leaves, by what became of the one who stood before him: the doors
// opened and the men called off; a bar to blow; or all of them after him.
const leave = OUT.flatMap((o, k) => {
  const way = WAYS[k], roll = ['out',k], end = {place:'out',on:way.end,within:way.within}, foot = {place:'foot',on:way.foot,within:6}
  return [
    {kind:'go',save:true,roll,when:{brother:'friend'},limit:[150,180],goal:o.far,...foot,lines:[['Vy',o.say],['Vy','Nó gọi chúng sang cổng tây rồi. Đường này đang trống, đi ngay đi.']]},
    {kind:'go',timed:true,roll,when:{brother:'friend'},goal:o.end,...end,force:{waves:1,size:3,shooters:1,skill:.88,roles:['rush']},lines:[
      ['Em trai Vy','Chúng biết bị lừa rồi. Cửa mở sẵn đấy, chạy đi!'],['Vy',o.after]],
      wake:{goal:'Chặn tốp bám theo, cho em trai Vy kịp trốn',force:{waves:1,size:3,shooters:1,skill:.88,roles:['rush']},lines:[['Vy','Bọn bám theo thấy ai mở cửa thì em tôi chết mất! Đừng để tên nào quay về báo!']]}},

    {kind:'go',save:true,roll,when:{brother:'bound'},patrol:1,limit:[210,240],goal:o.far,...foot,gift:{kind:'tnt',id:'four-b'+k},lines:[
      ['Vy',o.say],['Vy','Cửa ở đó khoá, cầm theo TNT. Có một tốp đang lùng, nấp hoặc hạ cả tốp.']]},
    {kind:'go',save:true,roll,when:{brother:'dead'},limit:[200,230],goal:o.far,...foot,gift:{kind:'tnt',id:'four-d'+k},force:{waves:1,size:4,shooters:2,skill:.92,roles:['rush','bomber']},lines:[
      ['Vy',o.cold],['Vy','Cửa khoá. Cầm TNT theo.']]},
    {kind:'go',timed:true,roll,when:{brother:['bound','dead']},goal:o.run,place:'bar',on:way.bar,within:5,force:{waves:1,size:4,shooters:2,skill:.92,roles:['rush']},lines:[
      ['Vy','Chúng thấy anh rồi! Chạy đi, tới cửa thì đặt TNT!']]},
    {kind:'break',timed:true,least:100,roll,when:{brother:['bound','dead']},force:{waves:1,size:4,shooters:2,skill:.92,roles:['rush']},goal:o.door,place:'bar',what:way.id,on:way.bar,gift:{kind:'tnt',id:'four-t'+k},lines:[['Cắt','Cửa sắt. Năm giây.'],['Vy','Chúng tới sau lưng anh kìa! Hạ chúng thì mới yên mà đi tiếp!']]},
    {kind:'go',timed:true,roll,when:{brother:'bound'},goal:o.end,...end,force:{waves:1,size:4,shooters:2,skill:.9,roles:['rush']},lines:[['Vy',o.after]]},
    {kind:'go',timed:true,roll,when:{brother:'dead'},goal:o.end,...end,force:{waves:1,size:5,shooters:2,skill:.94,roles:['captain','rush','bomber']},lines:[['Giọng lạ','Hắn giết người của ta! Không để hắn ra khỏi đây!']]}]
})

export const four = {
  title:'Cuốn sổ', number:4, left:'Còn 44 giờ', next:'Chương 5: Đảo San Hô', post:'b', from:[-580,-235], knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, scene:env => burning(env,createStealth(env,{teams:WATCH,spares:brother,calls:facts => facts.radio === 'heard' ? 14 : 10})),
  beats:[
    {kind:'talk',lines:[
      ['Vy','Tôi thả anh ở sau lưng Chốt B, chúng không biết đâu. Kyoto ở cuối đại lộ này.'],
      ['Cắt','Lâm giấu cuốn sổ ở chỗ nào trong đó?',LAM],
      ['Cắt','Trước khi mất, Lâm chỉ kịp nói cuốn sổ ở Kyoto. Chỗ nào trong đó?',HA],
      ['Vy','Chỉ có một máy mã trong khu ghi lại. Và chúng cũng đang tìm nó để đốt.']]},
    {kind:'talk',when:{boatmen:'saved'},gift:{kind:'rocket',id:'four-boat'},lines:[
      ['Người lái thuyền','Tôi chở thêm cho anh một thùng đây. Mạng tôi còn là nhờ anh.']]},

    // By car, before the watch is changed; or past those who wait at the kerb.
    {kind:'go',save:true,roll:['road',0],limit:[150,180],...GATE,goal:'Tới Kyoto trước giờ đổi gác',facts:{shift:'in'},wake:RELIEF,lines:[
      ['Vy','Sắp tới giờ đổi gác, cổng vắng được một lúc. Lấy một chiếc xe, chạy thẳng lên phía bắc!']],
      fail:{facts:{shift:'late'},lines:[['Vy','Đổi gác xong rồi. Giờ trong đó đông hơn, anh phải cẩn thận hơn đấy.']]}},
    {kind:'go',save:true,timed:true,roll:['road',0],when:{shift:'late'},...GATE},
    {kind:'clear',save:true,roll:['road',1],sides:[[-572,-320]],captors:4,shields:1,goal:'Phá ổ phục kích trên đường tới Kyoto',place:'kerb',on:[-568,-566,-19.2],lines:[
      ['Vy','Lấy một chiếc xe mà đi. Chúng phục sẵn dọc đường: một tốp gần đây, ổ chính ở giữa phố.'],
      ['Vy','Không dọn ổ đó thì lúc về ta kẹt giữa hai đầu. Nấp sau xe mà bắn!']]},
    {kind:'go',save:true,timed:true,roll:['road',1],sides:[[-568,-700]],...GATE,lines:[
      ['Vy','Thông rồi. Kyoto ở cuối đường, coi chừng còn một tốp trước cổng.']]},
    {kind:'talk',when:{barge:'saved'},lines:[
      ['Người lái đò','Người trên sà lan vừa đốt pháo ngoài bờ sông. Vài tên gác cổng chạy ra đó rồi.']]},

    // The lane, and the man at the device.
    ...SETS.flatMap((s,k) => [
      {kind:'go',save:true,watch:true,quiet:'bell',roll:['set',k],goal:'Lẻn tới máy mã, hạ êm tên giữ',place:'lane',on:s.lane,within:4,gift:{kind:'grenade',id:'four-k'+k},lines:[
        ['Vy','Bỏ xe lại, từ đây phải đi êm. Bấm nhanh Shift để đi khom, chúng khó thấy và khó nghe hơn.'],
        ['Vy',k ? 'Đừng đi giữa phố. Có một hẻm nhỏ bên phải, sau dãy nhà.' : 'Đừng đi giữa phố. Có một hẻm nhỏ bên trái, sau dãy nhà.'],
        ['Vy','Bị thấy thì một tên sẽ gọi bộ đàm. Hạ tên có dấu đỏ trước khi hắn gọi xong!']]},
      {kind:'clear',save:true,timed:true,watch:true,quiet:'bell',roll:['set',k],goal:'Lẻn tới máy mã, hạ êm tên giữ',place:'set',on:s.on,lines:[
        ['Vy','Bấm X cầm dao, đi khom tới sau lưng, một nhát là xong. Xác nằm giữa lối đi thì chúng sẽ thấy.'],
        ['Vy','Máy mã ở cuối hẻm, một tên đang giữ.']]}]),
    ...alarm('bell','four-l',[
      ['Vy','Cả khu biết rồi! Phá một phía mà ra, đừng để chúng khép vòng!'],
      ['Vy','Tên đi đầu mang khiên! Vòng ra sau, bắn vào chân, hoặc ném lựu đạn.']]),
    ...SETS.map((s,k) => ({kind:'solve',save:true,watch:true,roll:['set',k],riddle:'cipher',level:3,limit:[150,180],goal:'Giải mã: cuốn sổ ở đâu',place:'set',prop:'case',on:s.on,panel:'sheet',panelProp:'panel',panelOn:s.sheet,lines:[
      ['Vy','Máy ghi chỗ giấu bằng mã. Bảng khoá treo ở phía '+(k ? 'đông' : 'tây')+', cách đó một đoạn.']],
      fail:{facts:{book:'lost'},lines:[['Vy','Máy tự khoá rồi! Khoan... có khói kìa. Chúng tìm ra cuốn sổ trước ta, đang đốt nó!']]}})),
    {kind:'talk',lines:[
      ['Giọng lính','Đội tìm kiếm đây. Tôi thấy một người bên máy mã... À không, con mèo thôi. Hết.'],
      ['Vy','Khoan. Cho tôi nghe lại giọng đó...']]},

    // To where it is, unseen, or with them after him; or to what is left.
    // Those who stand right before it have to go first.
    ...WHERE.map((w,k) => ({kind:'clear',save:true,watch:true,quiet:'bell-2',when:{book:null},roll:['hide',k],goal:w.goal,place:w.by,on:w.at,lines:[...w.lines,['Vy',w.last]]})),
    ...WHERE.map((w,k) => ({kind:'go',save:true,timed:true,watch:true,quiet:'bell-2',when:{book:null},roll:['hide',k],goal:w.goal,place:'ledger',prop:'ledger',on:HIDES[k].ledger,within:3.2})),
    ...WHERE.map((w,k) => ({kind:'go',save:true,loud:'bell-2',when:{book:null},roll:['hide',k],limit:[150,180],facts:{kyoto:'loud'},goal:w.goal,place:'ledger',prop:'ledger',on:HIDES[k].ledger,within:3.2,force:{waves:1,size:3,shooters:1,skill:.88,roles:['rush']},lines:[['Vy','Chuông lại kêu! Chúng biết anh tìm gì rồi.'],['Vy',w.loud]],
      wake:BURN,fail:{facts:{book:'lost',kyoto:'loud'},lines:[['Vy','Chậm mất rồi, chúng châm lửa rồi! Cứu được trang nào hay trang ấy!']]}})),
    ...WHERE.map((w,k) => ({kind:'go',save:true,when:{book:'lost'},roll:['hide',k],limit:[170,200],goal:'Tới chỗ khói bốc lên',place:'ledger',prop:'ledger',on:HIDES[k].ledger,within:3.4,force:{waves:1,size:4,shooters:2,skill:.88,roles:['rush']},lines:[
      ['Vy','Theo cột khói mà chạy! Lửa chưa cháy hết đâu!']]})),
    {kind:'use',save:true,when:{book:null},goal:'Đọc cuốn sổ',place:'ledger',prop:'ledger',time:6,facts:{book:'read',proof:'+1'},lines:[
      ['Cắt','Số đo từng giờ, chép tay. Không có khí độc. Chưa bao giờ có.'],
      ['Cắt','Trang cuối có chữ ký của tổ Chim Cắt. Và tên hai người cùng đo: kỹ sư Hà, kỹ sư Tín.',LAM],
      ['Cắt','Trang cuối có chữ ký của tổ Chim Cắt. Và ba người cùng đo: kỹ sư Hà, kỹ sư Tín, kỹ sư Nguyệt.',HA],
      ['Vy','Tổ của anh đã ký vào đó sao?']]},
    {kind:'use',timed:true,when:{book:'lost'},goal:'Dập lửa, cứu trang sổ',place:'ledger',prop:'ledger',time:5,sets:'fire',wake:HALF,lines:[
      ['Cắt','Cháy gần hết. Còn nửa trang: chữ ký của tổ Chim Cắt, với tên hai người đo.',LAM],
      ['Cắt','Cháy gần hết. Còn nửa trang: chữ ký của tổ Chim Cắt, với tên ba người đo.',HA],
      ['Cắt','Kỹ sư Hà, kỹ sư Tín. Nửa trang này không đủ để ai tin.',LAM],
      ['Vy','Vậy thì ta cần chính hai người đó.',LAM],
      ['Cắt','Kỹ sư Hà, kỹ sư Tín, kỹ sư Nguyệt. Nửa trang này không đủ để ai tin.',HA],
      ['Vy','Vậy thì ta cần chính những người đó.',HA]]},
    {kind:'talk',when:{kyoto:null},gift:{kind:'cover',id:'four-still'},facts:{kyoto:'quiet'},lines:[
      ['Vy','Anh đi êm quá, nửa trại của chúng còn đang ngủ. Lúc ra sẽ bớt hẳn một toán.']]},

    // Who let him go by the device stands before him.
    ...HIDES.map((h,k) => ({kind:'talk',cut:true,spares:true,roll:['hide',k],goal:'Đứng yên',place:'soldier',on:h.brother.stand,lines:[
      ['Giọng lính','Đứng yên! Khoan... là anh à. Hồi nãy tôi thấy anh, tôi không báo.'],
      ['Cắt','Vậy sao giờ cậu chĩa súng vào tôi?'],
      ['Vy','Út? Là em hả Út? Cắt, đó là em trai tôi!'],
      ['Giọng lính','Chị Vy...? Người ta nói chị chết vì khí độc rồi mà.']]})),
    {kind:'choose',id:'brother',spares:true,save:true,goal:'Quyết định về em trai Vy',options:[
      {id:'friend',title:'Tin cậu ấy',text:'Để cậu ấy đi, cậu ấy hứa mở cửa và gọi lính đi chỗ khác.'},
      {id:'bound',title:'Trói lại',text:'Không ai phải chết. Nhưng bạn phải tự tìm đường ra.'},
      {id:'dead',title:'Bắn',text:'Cậu ta vẫn mặc áo lính địch. Vy sẽ nghe thấy hết.'}]},
    ...WAYS.map((w,k) => ({kind:'talk',cut:true,roll:['out',k],when:{brother:'friend'},sets:w.id,lines:[
      ['Em trai Vy','Đội tìm kiếm đây! Hắn chạy về cổng tây, tất cả qua đó!'],
      ['Em trai Vy','Tôi mở cửa cho anh rồi. Nói với chị tôi... tôi xin lỗi.'],
      ['Vy','Chị nghe rồi. Sống sót đi, rồi nói trực tiếp với chị.']]})),
    {kind:'use',cut:true,save:true,when:{brother:'bound'},goal:'Trói cậu ấy lại',place:'soldier',time:3,lines:[
      ['Em trai Vy','Anh trói chặt vào, để chúng tin là tôi bị đánh úp.'],
      ['Vy','Cảm ơn anh đã không bắn. Út, nằm yên đó, chị sẽ quay lại.']]},
    {kind:'talk',cut:true,when:{brother:'dead'},lines:[
      ['Cắt','Vy.'],
      ['Cắt','Vy, trả lời tôi đi.'],
      ['Giọng lạ','Có tiếng súng! Một người của ta chết rồi. Khoá cả khu lại, tìm cho ra hắn!']]},
    {kind:'fight',save:true,when:{kyoto:'loud',brother:['bound','dead']},limit:[150,180],goal:'Phá toán lính chặn đường ra',gift:{kind:'grenade',id:'four-out'},force:{waves:1,size:4,shields:1,shooters:2,skill:.92,roles:['captain','medic']},lines:[
      ['Giọng lạ','Hắn còn trong khu! Toán trưởng đâu, dẫn quân chặn hết các lối ra!']]},
    ...leave,

    {kind:'talk',cut:true,roll:['out',1],when:{family:'saved'},gift:{kind:'grenade',id:'four-kin'},lines:[
      ['Người mẹ','Gia đình tôi canh xe cho anh đây. Chìa khoá để sẵn, có ít đồ trong cốp.']]},
    {kind:'talk',cut:true,when:{book:'read'},lines:[
      ['Cắt','Cuốn sổ còn nguyên. Nhưng chữ ký của tổ tôi nằm trong đó.'],
      ['Vy','Chúng sẽ nói ta viết ra nó. Phải có người đo đứng ra làm chứng.']]},
    {kind:'talk',cut:true,when:{book:'lost'},lines:[
      ['Cắt','Chỉ còn nửa trang giấy cháy.'],
      ['Vy','Nửa trang có hai cái tên. Người thì chúng không đốt được.',LAM],
      ['Vy','Nửa trang có ba cái tên. Người thì chúng không đốt được.',HA]]},
    {kind:'talk',when:{brother:'friend'},lines:[
      ['Vy','Em tôi vừa nhắn: kỹ sư Hà và kỹ sư Tín bị giam trên Đảo San Hô, giữa cửa sông.',LAM],
      ['Vy','Em tôi vừa nhắn: kỹ sư Tín và kỹ sư Nguyệt bị giam trên Đảo San Hô, giữa cửa sông.',HA],
      ['Cắt','Cậu ấy còn ở trong đó à?'],
      ['Vy','Nó nói ở lại thì giúp được nhiều hơn. Ta đi cứu hai người kia trước.',LAM],
      ['Vy','Nó nói ở lại thì giúp được nhiều hơn. Ta ra đảo trước, rồi lên lâu đài đón Hà.',HA]]},
    {kind:'talk',when:{brother:'bound'},lines:[
      ['Vy','Tôi tìm ra rồi: kỹ sư Hà và kỹ sư Tín bị giam trên Đảo San Hô, giữa cửa sông.',LAM],
      ['Vy','Tôi tìm ra rồi: kỹ sư Tín và kỹ sư Nguyệt bị giam trên Đảo San Hô, giữa cửa sông.',HA],
      ['Cắt','Còn em trai cô?'],
      ['Vy','Chúng cởi trói cho nó rồi. Ít nhất nó còn sống.']]},
    {kind:'talk',when:{brother:'dead'},lines:[
      ['Cắt','Vy, tôi...'],
      ['Vy','Đừng. Kỹ sư Hà với kỹ sư Tín bị giam trên Đảo San Hô, giữa cửa sông.',LAM],
      ['Vy','Đừng. Kỹ sư Tín với kỹ sư Nguyệt bị giam trên Đảo San Hô, giữa cửa sông.',HA],
      ['Vy','Đi cứu họ đi. Đừng nói gì với tôi lúc này.']]}
  ]
}

// Where the ledger lies the smoke goes up once they have set fire to it, till
// it is put out.
function burning(env, guards) {
  function burn(dt, now) {
    if (now?.facts?.book !== 'lost' || now.broken.fire) return
    const [x,z,y] = HIDES[now.run.rolls.hide].ledger
    env.blaze?.burn({x,y:y+.4,z:z-1.9},dt,.45,1.1,1,0)
  }
  return Object.assign(Object.create(guards),{
    step(dt, now, story) { guards.step(dt,now,story); burn(dt,now) },
    watch(dt, told, now) { guards.watch(dt,told); burn(dt,now) }})
}
