// Chapter 9, "Tổng hành dinh": the one great assault of the game. Whoever the
// squad has saved may come along, and who does settles the way in; then the
// quarters round the headquarters, the first by choice and the rest against
// the clock, each player at one of his own if they are several; and with what
// is left standing the headquarters itself (nine-scene.js). See one.js to
// three.js for how a chapter is written, director.js for a beat with several
// places open, headquarters.js for the ground, allies.js for those who fight
// along. `about`: the streets its reinforcements come through (../camps.js).
// `outposts`: posts of the enemy's besides the great one. `tanks`: ../tank.js.
// `temper`: what has been done before thins those who come. Of a beat: `meet`,
// those who come along wait there; `shells`, seconds between two of the
// enemy's shells about the squad; `burns`, a fire at its place.
import {BREAKS,CORNER,DRAIN,HORNS,HQ,MEET,OUTPOSTS,PATROL,TRACK,WEST,hq} from './headquarters.js'
import {HA,LAM} from './saga.js'
import {scene} from './nine-scene.js'

const BROTHER = 'Em trai Vy', BOAT = 'Người lái thuyền', FOLK = 'Bà con', ALL = ['rush','bomber','medic','captain']
// Who can be asked at all: one saved, or never heard of because the chapter
// is played by itself. Of Vy's brother nothing is said then.
const THERE = {brother:['friend'],boatmen:['saved',null],folk:['saved',null]}, NOT = {brother:['bound','dead',null],boatmen:['lost'],folk:['lost']}
const WHO = {
  brother:{id:'brother',title:'Em trai Vy và hai lính bỏ hàng ngũ',text:'Ba tay súng. Cậu ấy mở được cổng tây từ bên trong.'},
  boatmen:{id:'boatmen',title:'Hai người lái thuyền',text:'Hai tay súng, thêm đạn. Họ biết đường cống vào sân trong.'},
  folk:{id:'folk',title:'Bà con anh đã cứu',text:'Không cầm súng. Họ tiếp đồ, rồi kéo lính sân ngoài ra xa.'},
  alone:{id:'alone',title:'Đi một mình',text:'Không ai phải chết vì mình. Tự phá cổng tây bằng TNT.'}}
const KINDS = ['brother','boatmen','folk']
// One vote for every company there can be, and none where there is no one.
const votes = Array.from({length:8},(_,n) => KINDS.filter((_,k) => n >> k&1)).map(some => {
  const when = Object.fromEntries(KINDS.map(k => [k,(some.includes(k) ? THERE : NOT)[k]]))
  return some.length ? {kind:'choose',id:'ally',save:true,when,goal:'Chọn người đi cùng',options:[...some,'alone'].map(k => WHO[k])}
    : {kind:'talk',when,facts:{ally:'alone'},lines:[['Cắt','Lần này không còn ai để gọi. Đi một mình, thì phải đi khéo.']]}
})
// They have been followed to where they meet.
const TAILED = {goal:'Đánh lui toán lính bám theo',force:{waves:1,size:4,shooters:3,skill:1,roles:ALL},lines:[['Cắt','Có đuôi! Chúng theo tôi tới tận đây. Tản ra, nấp vào!']]}
const gather = (ally, goal, gift, lines, more) => ({kind:'go',save:true,meet:true,patrol:1,wake:TAILED,when:{ally},goal,place:'meet-'+ally,on:MEET[ally],within:5,gift:{kind:gift,id:'nine-'+ally},lines,...more})

// The quarters: what is done there, and what comes of it, told once it falls.
const QUARTERS = {
  fuel:{goal:'Cho nổ Kho xăng',how:['Cắt','Kho xăng. Đặt TNT sát bồn, rồi chạy ra xa. Không cần hạ hết lính.'],
    fell:[['Cắt','Kho xăng xong. Xe tăng hết đường chạy, súng phóng của chúng cũng hết đồ tiếp tế.'],['Khôi','Xe tăng chỉ để dọa người chưa được tôi dạy.']]},
  radar:{goal:'Phá Đài liên lạc',how:['Cắt','Đài liên lạc có ba máy. Bắn hoặc cho nổ cả ba là chúng câm.'],
    fell:[['Cắt','Đài tắt rồi. Chúng có gọi cũng không ai nghe, lính bắn tỉa cũng mất người chỉ điểm.']]},
  barracks:{goal:'Cho nổ kho súng ở Doanh trại',how:['Cắt','Doanh trại đông lính nhất. Gài thuốc nổ vào kho súng rồi chạy, mười giây thôi.'],
    fell:[['Cắt','Kho súng nổ rồi. Một phần ba bọn chúng giờ tay không, và hết khiên.'],['Khôi','Những người đó theo tôi mười năm, Cắt.']]}}
const IDS = Object.keys(QUARTERS), rest = id => IDS.filter(k => k !== id)
// Who comes to where the first of them fell.
const SENT = {
  fuel:{goal:'Hạ toán lính chạy tới chữa cháy',force:{waves:1,size:5,shooters:3,skill:1,roles:['rush','medic']},lines:[['Cắt','Cả một toán chạy tới chỗ cháy. Lửa sau lưng chúng, nhìn rõ từng đứa.']]},
  radar:{goal:'Hạ toán lính tới xem đài',force:{waves:1,size:4,shooters:3,skill:1.02,shields:1,roles:['captain','rush']},lines:[['Cắt','Đài im là có người tới hỏi ngay. Đón chúng ở cổng.']]},
  barracks:{goal:'Hạ đám lính vừa thoát khỏi doanh trại',force:{waves:1,size:5,shooters:2,skill:.98,roles:['rush','rush']},lines:[['Cắt','Còn một đám chạy thoát, đang quay lại tìm tôi. Tốt, đỡ phải đi tìm.']]}}
const first = id => ({kind:'break',save:true,when:{wing:id},post:id,what:id,goal:QUARTERS[id].goal,wake:SENT[id],gift:{kind:'tnt',id:'nine-t-'+id},lines:[QUARTERS[id].how]})
// The other two at once, against the clock; who has not done with them in time
// has them against him at the headquarters.
const LEFT = {
  fuel:[['Cắt','Hết giờ. Bên nào còn đứng thì đành để nó đứng. Vào Tổng hành dinh ngay!']],
  radar:[['Cắt','Hết giờ, xe của chúng tới đầu phố rồi. Bỏ phần còn lại, vào thẳng Tổng hành dinh!']],
  barracks:[['Cắt','Hết giờ. Còn sót gì thì gặp lại nó ở Tổng hành dinh. Đi!']]}
const both = (id, more, lines) => ({kind:'break',save:true,when:{wing:id},what:rest(id),limit:[300,350],alone:1.4,goal:'Phá hai nơi còn lại trước khi viện binh tới',
  lines:[...QUARTERS[id].fell,...lines,['Cắt','Đông người thì mỗi người một nơi. Trạm điện ở xa phía tây, thừa giờ hãy tới.']],
  open:[...rest(id).map(k => ({id:k,lines:QUARTERS[k].fell})),{id:'power',lines:[['Cắt','Đèn Tổng hành dinh tắt hết rồi! Khóa điện nhả ra, cổng tây đang mở.']]}],
  count:[[['Khôi','Bẻ từng ngón tay trước, rồi mới tới cánh tay. Bài đó tôi dạy.']]],fail:{lines:LEFT[id]},...more})

export const nine = {
  title:'Tổng hành dinh', number:9, left:'Còn 4 giờ', next:'Chương 10: Tháp Eiffel', post:'h', base:HQ, outposts:OUTPOSTS, from:[-588,430], dark:true, knows:['grenade','rocket'],
  about:{x:-630,z:800,half:110,within:170}, breaks:BREAKS, glow:[-706,-6,846,1.25], scene, temper,
  // Whether the city has light was settled in chapter 8; the headquarters has
  // its own, till its power house is gone.
  power:{post:'h',cut:'power',yard:1.5,city:now => now.facts.grid !== 'dark'},
  friends:[[.4,64,-1.9,-.6],[-.5,87,1.8,.4],[.1,52,-.4,-2]].map(([yaw,seed,dx,dz]) => ({place:'meet-folk',yaw,seed,dx,dz})).concat({place:'horns',yaw:.6,seed:64,dx:-1.9,dz:-.8,late:true}),
  beats:[
    {kind:'talk',lines:[
      ['Khôi','Bốn giờ nữa, Cắt. Cậu vẫn còn đi tìm à?'],
      ['Cắt','Ông giấu cô ấy ở đâu?'],
      ['Khôi','Tờ lệnh nằm trên bàn, trong Tổng hành dinh của tôi. Vào mà đọc.']]},
    {kind:'talk',when:{deal:'real'},lines:[['Khôi','Cậu từng đưa tôi đồ thật. Vì thế tôi mới nói thật: đừng vào.']]},
    {kind:'talk',when:{deal:'fake'},lines:[['Khôi','Cậu đưa tôi đồ giả. Đêm nay không ai ở đây bắt tù binh đâu.']]},
    {kind:'talk',when:{deal:'refused'},lines:[['Khôi','Cậu từ chối tôi một lần. Tôi không mời lần hai.']]},
    {kind:'talk',when:{grid:'dark'},lines:[['Cắt','Cả thành phố còn tối, chỉ chỗ ông ta sáng đèn. Khỏi cần bản đồ.']]},
    {kind:'talk',when:{tape:'kept'},gift:{kind:'rocket',id:'nine-tape'},lines:[
      ['Vy (băng ghi)','"Tổng hành dinh có ba chỗ mềm: kho xăng, đài liên lạc, doanh trại. Đánh mấy chỗ đó trước."']]},
    {kind:'talk',when:{tape:['lost',null]},lines:[['Cắt','Quanh đó có kho xăng, đài liên lạc và doanh trại. Phá chúng trước, rồi mới vào trong.']]},
    ...votes,

    gather('brother','Gặp em trai Vy','rocket',[
      [BROTHER,'Tôi đợi ở góc phố phía bắc. Hai anh này cũng bỏ súng của họ rồi, giờ cầm súng của ta.'],
      ['Cắt','Chị cậu biết chuyện này chưa?'],
      [BROTHER,'Chưa. Để tôi đưa chị ấy về đã rồi mới nói.']]),
    gather('boatmen','Gặp hai người lái thuyền','grenade',[
      [BOAT,'Chúng tôi kéo xe đạn từ bến lên, đang đợi ở phố phía bắc.'],
      [BOAT,'Dưới phố này có đường cống cũ, nước rút rồi. Nó lên ngay trong sân của chúng.']],{prop:'cargo'}),
    gather('folk','Gặp bà con','rocket',[
      [FOLK,'Hồi trước anh đưa chúng tôi ra. Giờ tới lượt chúng tôi.'],
      ['Cắt','Không ai được lại gần chỗ có súng.'],
      [FOLK,'Vậy phần súng để anh, phần khiêng vác để chúng tôi.']],{prop:'cargo'}),
    {kind:'go',save:true,when:{ally:'alone'},patrol:2,goal:'Đi một vòng dò quanh khu Tổng hành dinh',place:'look',on:MEET.boatmen,within:5,lines:[
      ['Cắt','Chúng đi tuần từng tốp. Đi một mình thì im lặng là bạn: đi khom, nấp cho chúng qua.']]},
    gather('alone','Đi một vòng dò quanh khu Tổng hành dinh','tnt',[
      ['Cắt','Kho xăng ở phía này. Doanh trại phía bên kia, qua đó nhìn nốt.']],{patrol:2,meet:false,timed:true,wake:undefined}),

    {kind:'talk',when:{lam:'alive'},lines:[['Lâm','Cắt, tôi còn thở đây. Nhớ này: khóa cổng ở đó ăn điện. Trạm điện tắt là cổng nhả.']]},
    {kind:'talk',when:{ha:'alive'},lines:[['Hà','Cắt, Hà đây. Khóa cổng ở đó ăn điện: trạm điện tắt là cổng nhả. ...Đi rồi nhớ về.']]},
    {kind:'talk',when:{engineer:'power'},lines:[['Kỹ sư Tín','Trạm điện tôi đã cắt giúp hai cầu dao từ xa. Còn một cái, kéo nốt là chúng tối om.']]},
    {kind:'talk',when:{engineer:'radio'},lines:[['Kỹ sư Hà','Tôi đang phá sóng của chúng. Gọi mười, chắc chỉ có năm người nghe thấy.',LAM],
      ['Kỹ sư Nguyệt','Nguyệt đây, tôi đang phá sóng của chúng. Gọi mười, chắc chỉ có năm người nghe thấy.',HA]]},
    {kind:'choose',id:'wing',save:true,goal:'Chọn nơi đánh trước',options:[
      {id:'fuel',title:'Kho xăng',text:'Xe tăng nằm im. Chúng hết lựu đạn để ném.'},
      {id:'radar',title:'Đài liên lạc',text:'Không ai gọi được viện binh, tháp canh hết bắn tỉa.'},
      {id:'barracks',title:'Doanh trại',text:'Mọi nơi khác bớt một phần ba lính, không còn khiên.'}]},
    ...IDS.map(first),
    both('fuel',{force:{waves:2,shooters:2,skill:1.02,shields:1,roles:['rush','medic']}},[['Cắt','Còn đài liên lạc là chúng còn gọi được quân. Phá sớm thì đỡ một đợt.']]),
    both('radar',{},[['Cắt','Không có viện binh, nhưng doanh trại còn nguyên lính, và xe tăng còn xăng.']]),
    both('barracks',{force:{waves:2,shooters:2,skill:1,roles:['rush','bomber']}},[['Cắt','Đài còn chạy, chúng đang gọi người từ ngoài phố về.']]),
    {kind:'talk',when:{khoi:'hurt'},lines:[['Cắt','Vết thương làm ông ta thở nặng lắm. Mấy toán trưởng đang lo cho ông ta, không ra trận.']]},
    // Khôi strikes back: with men, or with shells and men at his heels.
    {kind:'fight',save:true,cut:true,roll:['blow',0],limit:[150,180],goal:'Phá toán phản kích trước khi bị vây kín',gift:{kind:'grenade',id:'nine-g'},force:{waves:1,size:6,shooters:3,skill:1.1,shields:1,roles:ALL},lines:[
      ['Khôi','Đủ rồi. Đội dự bị, khép vòng lại quanh cậu ta.'],['Cắt','Chúng vây từ mấy phía. Đánh thủng một bên trước khi vòng khép kín!']]},
    {kind:'go',save:true,cut:true,roll:['blow',1],limit:[150,180],goal:'Chạy khỏi vùng pháo, tới góc phố phía bắc',place:'corner',on:CORNER,within:7,shells:1.7,
      wake:{goal:'Hạ toán lính đi sau làn pháo',shells:null,force:{waves:1,size:5,shooters:3,skill:1.08,shields:1,roles:['rush','captain']},lines:[['Cắt','Pháo ngừng rồi, nghĩa là bộ binh tới. Quay lại đón chúng!']]},force:{waves:1,size:4,shooters:2,skill:1.05,roles:['rush','captain']},lines:[
      ['Khôi','Pháo binh, dập nát chỗ cậu ta đứng. Tính cả đồ của mình.'],['Cắt','Pháo! Đừng dừng lại, chạy!']]},

    // The way in, by who has come.
    {kind:'talk',when:{bombs:'clear'},gift:{kind:'tnt',id:'nine-b'},lines:[['Cắt','Còn thuốc nổ tháo từ mấy quả bom của chúng. Giờ trả lại chủ.']]},
    {kind:'go',save:true,when:{ally:'brother'},unless:'side',goal:'Vào Tổng hành dinh qua cổng tây',place:'west',on:WEST,within:3.4,patrol:2,sets:'side',lines:[
      [BROTHER,'Tôi báo mật khẩu cho lính gác cổng tây rồi. Tới sát cổng, nó sẽ mở.']]},
    {kind:'go',save:true,when:{ally:'boatmen'},goal:'Vào Tổng hành dinh qua đường cống',place:'hole',on:DRAIN.hole,within:1.8,patrol:2,sets:'drain',lines:[
      [BOAT,'Nắp cống ở phố phía tây, sát bức tường. Cả tổ xuống cùng lúc, lên ngay sau lều chỉ huy.']]},
    {kind:'go',save:true,when:{ally:'folk'},goal:'Vào Tổng hành dinh cùng bà con',place:'horns',prop:'cargo',on:HORNS,within:6,sets:'lure',lines:[
      [FOLK,'Chúng tôi có mấy xe hàng và rất nhiều còi. Anh tới nơi là chúng tôi bấm.']]},
    {kind:'break',save:true,when:{ally:'alone'},unless:'side',goal:'Phá cổng tây bằng TNT',place:'west',what:'side',on:WEST,patrol:1,gift:{kind:'tnt',id:'nine-w'},lines:[
      ['Cắt','Cổng chính có xe tăng và cả một sân lính. Cổng tây chỉ có một ổ khóa.']]},

    {kind:'talk',when:{book:'read'},lines:[['Cắt','Trong cuốn sổ có ghi: tướng giữ chỗ này luôn đứng trước cái lều lớn, phía nam.']]},
    {kind:'post',save:true,timed:true,goal:'Chiếm Tổng hành dinh',post:'h',gift:{kind:'rocket',id:'nine-r'},lines:[['Cắt','Vào! Tìm tên tướng, lấy thẻ của hắn.']],
      near:{on:hq(0,-60).slice(0,2),within:112,each:{
        lure:[null,[[FOLK,'Bấm còi! Chúng chạy ra phía chúng tôi rồi, sân ngoài vắng bớt đấy. Vào đi anh!']]],
        still:[[['Cắt','Có tiếng xe tăng đi lại ở sân trước. Nấp hai bên, dùng súng phóng.']]],
        radar:[[['Cắt','Tháp canh còn bắn tỉa, và chúng còn gọi được quân. Thấy tia đỏ thì nấp ngay.']],[['Cắt','Trên tháp không còn ai. Tốt.']]],
        power:[[['Cắt','Cổng trong khóa điện. Bảng điều khiển ngay cạnh cổng, hoặc đặt TNT.']],[['Cắt','Đèn tắt, cổng mở. Tối thế này phải lại gần chúng mới thấy mình.']]]}},
      at:[[1,['Cắt','Tướng của chúng gục rồi. Tổng hành dinh là của ta.']]]},
    {kind:'break',save:true,roll:['tank',0],unless:'still',goal:'Hạ xe tăng',what:'tank9',force:{waves:1,size:4,shooters:2,skill:1.06,roles:['rush','bomber','medic']},lines:[
      ['Cắt','Xe tăng vẫn chạy ngoài sân trước. Không hạ nó thì không ra được. Còn ai sót lại thì đang bám theo nó.']]},
    // The other throw of it: there is none, and he is told why.
    {kind:'talk',roll:['tank',1],lines:[['Cắt','Dấu xích còn mới. Xe tăng của chúng đi rồi, về hướng tháp.']]},

    // The order: out of the fire, or out of the pocket of who runs off with it.
    {kind:'use',save:true,cut:true,roll:['end',0],limit:[180,210],goal:'Cứu tờ lệnh khỏi đám cháy',place:'desk',prop:'case',on:hq(-2.6,8.2),time:5,burns:true,lines:[
      ['Khôi','Đốt hết giấy tờ. Ngay.'],['Cắt','Cái bàn trong lều chỉ huy đang cháy!']]},
    {kind:'chase',save:true,cut:true,roll:['end',1],sets:'side',goal:'Đuổi theo tên tham mưu giữ tờ lệnh',quarry:{who:'lam',seed:45,way:[[-742,852],[-742,905],[-738,924],[-706,928],[-668,934],[-664,950],[-664,1004]],far:72},
      wake:{goal:'Giữ tờ lệnh, hạ toán hộ tống',force:{waves:1,size:5,shooters:3,skill:1.08,roles:['captain','rush','medic']},lines:[['Khôi','Để hắn chết cũng được. Lấy lại tờ giấy.'],['Cắt','Hộ tống của hắn quay lại. Đọc sau, đánh trước.']]},lines:[
      ['Cắt','Bàn trống không. Có người thay đồ dân, vừa chạy ra cổng tây. Hắn cầm tờ lệnh!']]},
    {kind:'talk',cut:true,timed:true,lines:[
      ['Cắt','"Phát thanh viên: đưa tới tháp Eiffel. Đọc bản tin cuối khi hết giờ." Ký tên: Khôi.'],
      ['Cắt','Vậy là Vy còn sống.']]},

    // He shells his own headquarters: out, before it is gone.
    {kind:'break',cut:true,timed:true,roll:['end',0],goal:'Phá cổng nam, thoát khỏi vùng pháo',place:'south',what:'south',on:hq(0,26.4),shells:2,force:{waves:1,size:4,shooters:2,skill:1.08,roles:['rush','bomber']},gift:{kind:'tnt',id:'nine-s'},lines:[
      ['Khôi','Đọc xong rồi chứ? Pháo binh, Tổng hành dinh không còn là của ta nữa. San phẳng nó.'],
      ['Cắt','Ra cổng nam! Nó bị hàn kín, phải dùng TNT.']]},
    {kind:'go',cut:true,timed:true,roll:['end',0],goal:'Chạy khỏi vùng pháo, ra đường tới tháp',place:'road',on:[-667,1010,-19.2],within:9,shells:1.5,force:{waves:1,size:4,shooters:2,skill:1.08,roles:['rush']},lines:[
      ['Khôi','Pháo binh, đuổi theo cậu ta tới cuối phố.'],['Cắt','Chạy, đừng bắn lại! Đường tới tháp ở phía nam!']]},

    {kind:'talk',cut:true,lines:[['Cắt','Ra được rồi. Tôi thấy ngọn tháp, đèn trên đỉnh còn sáng.']]},
    {kind:'talk',when:{ally:'brother'},lines:[
      [BROTHER,'Tôi không đi tiếp được, ở đó ai cũng biết mặt tôi. Nói với chị ấy... thôi, để tôi tự nói.']]},
    {kind:'talk',when:{ally:'boatmen'},lines:[[BOAT,'Chúng tôi xuống giữ bến. Khi nào xong, anh cứ ra bờ sông, thuyền luôn ở đó.']]},
    {kind:'talk',when:{ally:'folk'},lines:[[FOLK,'Chúng tôi đi gọi mọi người quay về. Khi cô ấy lên tiếng, sẽ có người nghe.']]},
    {kind:'talk',when:{ally:'alone'},lines:[['Cắt','Đêm nay không ai phải nằm lại vì tôi. Còn một đoạn nữa thôi.']]},
    {kind:'talk',lines:[['Khôi','Còn một giờ, Cắt. Tôi đợi dưới chân tháp. Bản tin cuối sẽ do cô ấy đọc.']]}
  ]
}

// Those whom a beat calls, as they come once this or that has been done: no
// store of arms, fewer and without shields; no radio, or one shouted down,
// a team less; no fuel store, or their ammunition sunk in chapter 3, no one to
// throw grenades; and no leader where Khôi was hurt and is not up yet. One who
// was sold a false book has more shields about him.
export function temper(force, {broken, facts}) {
  const {waves, size = 4, shields = 0, roles = []} = force, few = broken.barracks
  const barred = [...broken.fuel || facts.arms === 'sunk' ? ['bomber'] : [],...facts.khoi === 'hurt' ? ['captain'] : []]
  return {...force,waves:Math.max(1,waves-(broken.radar || facts.engineer === 'radio' ? 1 : 0)),size:few ? Math.max(3,size-1) : size,
    shields:few ? 0 : shields+(facts.deal === 'fake' ? 1 : 0),roles:roles.filter(r => !barred.includes(r))}
}

// The beats in which one or the other tank is out: the street while the other
// quarters are fought for, the outer yard from the assault on.
const at = is => nine.beats.flatMap((b,k) => is(b) ? [k] : [])
nine.tanks = [
  {id:'tank8',x:PATROL[0][0],z:PATROL[0][1],y:-19.2,yaw:-Math.PI/2,path:PATROL.toReversed(),beats:at(b => b.open),unless:'still'},
  {id:'tank9',x:TRACK[1][0],z:TRACK[1][1],y:-19.2,yaw:Math.PI,path:TRACK,beats:at(b => b.post === 'h' || b.what === 'tank9'),unless:'still'}]
// The first beat of the assault; those met on the way are gone by then.
nine.raid = at(b => b.id === 'wing')[0]
for (const f of nine.friends) if (!f.late) f.gone = nine.raid+1
