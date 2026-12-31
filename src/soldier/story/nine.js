// Chapter 9, "Tổng hành dinh": the one great assault of the game. Whoever the
// squad has saved may come along, and who does settles the way in; then the
// quarters round the headquarters, the first by choice and the rest against
// the clock, each player at one of his own if they are several; and with what
// is left standing the headquarters itself (nine-scene.js). See one.js to
// three.js for how a chapter is written, director.js for a beat with several
// places open, headquarters.js for the ground, allies.js for those who fight
// along. The one thing here that may be lost for good is the colonel's box of
// orders, on fire in his tent (`order`): how the bomb of chapter 10 is made, and
// a piece of evidence. That Vy is on the tower is known as it begins: what he is
// here for are the orders that prove it, and the way there. Of what was settled before: the city dark, he sends men
// once more though his radio is gone; the ledger read, he still bargains, or a
// team more comes; his safe open, his guards are on the maps. `about`: the streets its reinforcements come through (../camps.js).
// `outposts`: posts of the enemy's besides the great one. `tanks`: ../tank.js.
// `temper`: what has been done before thins those who come. Of a beat: `meet`,
// those who come along wait there; `shells`, seconds between two of the
// enemy's shells about the squad; `burns`, a fire at its place, or
// at these [x, z] from it.
import {tale} from './one.js'
import {BREAKS,DESK,DRAIN,HORNS,HQ,KEPSAKES,KEYS,MEET,MIC,OUTPOSTS,PATROL,WEST,hq} from './headquarters.js'
import {HA,LAM} from './saga.js'
import {scene} from './nine-scene.js'

// What burns behind the cabinet, from it: the corner of the tent, and what stands there.
const TENT = [[-1.6,3.4],[3,3.2],[.6,4.6]]
const BROTHER = 'Em trai Vy', BOAT = 'Người lái thuyền', FOLK = 'Người trên xe', ALL = ['rush','bomber','medic','captain']
// Who can be asked at all: one saved, or never heard of because the chapter
// is played by itself. Of Vy's brother nothing is said then.
const THERE = {brother:['friend'],boatmen:['saved',null],folk:['saved',null]}, NOT = {brother:['bound','dead',null],boatmen:['lost'],folk:['lost']}
const WHO = {
  brother:{id:'brother',title:'Em trai Vy và hai lính bỏ hàng ngũ',text:'Ba tay súng. Cậu ấy mở được cổng tây từ bên trong.'},
  boatmen:{id:'boatmen',title:'Hai người lái thuyền',text:'Hai tay súng, thêm đạn. Họ biết đường cống vào sân trong.'},
  folk:{id:'folk',title:'Bảy người trên xe buýt',text:'Không cầm súng. Họ tiếp đồ, rồi kéo lính sân ngoài ra xa.'},
  alone:{id:'alone',title:'Không gọi ai',text:'Không kéo thêm ai vào chỗ có súng. Tự phá cổng tây bằng TNT.'}}
const KINDS = ['brother','boatmen','folk']
// What one of those who live says over the radio, or else he himself.
const COMPANY = (theirs, his = theirs) => [['Lâm',theirs,{lam:'alive'}],['Hà',theirs,{ha:'alive'}],['Cắt',his,{lam:['dead',null],ha:['dead',null]}]]
// What he tells of the forty: at their names, at the sheet about the lamp, at the book.
const TOLD = [
  [['Cắt','Danh sách đêm lụt. Đủ bốn mươi cái tên, ông ta viết tay.'],['Khôi','Đêm lụt, bốn mươi lính của tôi không về. Không tờ báo nào đăng.']],
  [['Cắt','Tờ lệnh gốc: ngắt đèn bến số bốn. Đúng chữ ký của ông ta.'],['Cắt','Tờ giấy em tìm đây, Nhạn. Đèn không tự tắt.',{nhan:'lost'}]],
  [['Cắt','Sổ gửi tiền cho vợ con họ. Tháng nào cũng đủ bốn mươi nhà.']]]
// And why, which the rest hangs on: at the last of the three, whichever that is.
const WHY = [['Cắt','Sao thầy tắt đèn bến?'],['Khôi','Điện chỉ đủ một nơi: bến, hay chỗ bốn mươi lính kẹt. Tôi chọn lính. Vẫn mất cả.'],
  ['Cắt','Sao hồi đó thầy không nói?'],['Khôi','Có ai hỏi đâu, Cắt.']]
// One vote for every company there can be, and none where there is no one.
const votes = Array.from({length:8},(_,n) => KINDS.filter((_,k) => n >> k&1)).map(some => {
  const when = Object.fromEntries(KINDS.map(k => [k,(some.includes(k) ? THERE : NOT)[k]]))
  return some.length ? {kind:'choose',id:'ally',save:true,when,goal:'Chọn người đi cùng vào Tổng hành dinh',options:[...some,'alone'].map(k => WHO[k])}
    : {kind:'talk',when,facts:{ally:'alone'},lines:[['Cắt','Lần này không còn ai để gọi. Đi một mình, thì phải đi khéo.',{many:null}],['Cắt','Lần này không còn ai để gọi. Chỉ có tổ mình, thì phải đi khéo.',{many:'yes'}]]}
})
const SILENT = n => [null,'',null,{for:n}]
// They have been followed to where they meet.
const TAILED = {goal:'Đánh lui toán lính bám theo',force:{waves:1,size:4,shooters:3,skill:1,roles:ALL},lines:[['Cắt','Có đuôi! Chúng theo tôi tới tận đây. Tản ra, nấp vào!']]}
const gather = (ally, goal, gift, lines, more) => ({kind:'go',save:true,meet:true,patrol:1,wake:TAILED,when:{ally},goal,place:'meet-'+ally,on:MEET[ally],within:5,gift:{kind:gift,id:'nine-'+ally},lines,...more})

// The quarters: what is done there, and what comes of it, told once it falls.
const QUARTERS = {
  fuel:{goal:'Cho nổ kho xăng để xe tăng nằm im',fell:COMPANY('Kho xăng xong rồi. Xe tăng nằm im, súng phóng của chúng cũng hết đạn.')},
  radar:{goal:'Phá đài liên lạc để chúng hết gọi được quân',fell:COMPANY('Đài tắt rồi. Chúng có gọi cũng không ai nghe, lính bắn tỉa cũng thôi.')},
  barracks:{goal:'Cho nổ kho súng ở doanh trại',how:['Cắt','Doanh trại đông lính nhất. Gài thuốc nổ vào kho súng rồi chạy, mười giây thôi.'],
    fell:[['Cắt','Kho súng nổ rồi. Một phần ba bọn chúng giờ tay không, và hết khiên.'],['Khôi','Những người đó theo tôi mười năm.']]}}
const IDS = Object.keys(QUARTERS), rest = id => IDS.filter(k => k !== id)
// Who comes to where the first of them fell; twice (`temper`), if there is
// nothing left of the ledger to bargain for.
const HALF = ['Khôi','Nửa cuốn sổ thì chẳng ai mặc cả, Cắt. Gửi thêm một toán đến đó.',{book:'lost'}]
const SENT = {
  fuel:{goal:'Hạ toán lính chạy tới chữa cháy',force:{waves:1,size:5,shooters:3,skill:1,roles:['rush','medic']},sent:true,lines:[HALF,['Lính Khôi','Kho xăng cháy! Cả toán ra dập lửa, mau!']]},
  radar:{goal:'Hạ toán lính tới xem đài',force:{waves:1,size:4,shooters:3,skill:1.02,shields:1,roles:['captain','rush']},sent:true,lines:[HALF,['Lính Khôi','Đài sao im thế? Một toán tới xem.']]},
  barracks:{goal:'Hạ đám lính vừa thoát khỏi doanh trại',force:{waves:1,size:5,shooters:2,skill:.98,roles:['rush','rush']},sent:true,lines:[HALF,['Lính Khôi','Ai chạy thoát thì vòng lại! Nó còn quanh đây!']]}}
const first = id => ({kind:'break',save:true,when:{wing:id},post:id,what:id,goal:QUARTERS[id].goal,wake:SENT[id],gift:{kind:'tnt',id:'nine-t-'+id},lines:[QUARTERS[id].how].filter(Boolean)})
// The other two at once, against the clock.
const LEFT = {fuel:'Phá đài liên lạc và doanh trại, trước khi viện binh tới',radar:'Cho nổ kho xăng và doanh trại, trước khi viện binh tới',barracks:'Phá kho xăng và đài liên lạc, trước khi viện binh tới'}
const both = (id, more) => ({kind:'break',save:true,when:{wing:id},what:rest(id),limit:[300,350],alone:1.4,goal:LEFT[id],
  lines:[...QUARTERS[id].fell,['Cắt','Đông người thì mỗi người một nơi. Trạm điện ở xa phía tây, thừa giờ hãy tới.']],
  open:[...rest(id).map(k => ({id:k,lines:QUARTERS[k].fell})),{id:'power',lines:[['Cắt','Đèn Tổng hành dinh tắt hết rồi! Khóa điện nhả ra, cổng tây đang mở.']]}],
  count:[[['Khôi','Đánh từ ngoài vào. Bài đó tôi dạy cậu trên sân thượng.']]],...more})

export const nine = {
  title:'Tổng hành dinh', number:9, left:'Còn 4 giờ', next:'Chương 10: Tháp Eiffel', post:'h', base:HQ, outposts:OUTPOSTS, from:[-588,430], dark:true, knows:['grenade','rocket'],
  about:{x:-630,z:800,half:110,within:170}, breaks:BREAKS, glow:[-706,-6,846,1.25], scene, temper,
  // Whether the city has light was settled in chapter 8; the headquarters has
  // its own, till its power house is gone.
  power:{post:'h',cut:'power',yard:1.5,city:now => now.facts.grid !== 'dark'},
  beats:[
    // Where she is, and what he is here for: she is up the tower, the way there
    // goes by this place, and what lies here proves it.
    {kind:'talk',lines:[
      ['Khôi','Cậu gõ xong cánh cửa cuối là tôi bắt đầu đếm giờ. Còn bốn tiếng.'],
      ...COMPANY('Vy ở trên tháp rồi, Cắt. Muốn lên đó phải qua Tổng hành dinh của ông ta.','Vy ở trên tháp. Muốn lên đó phải qua Tổng hành dinh của ông ta.'),
      ['Cắt','Lệnh nào ông ta ký cũng cất trong đó. Có chúng thì ông ta hết đường chối.'],
      ['Khôi','Cậu từng đưa tôi đồ thật. Tôi rút bớt một toán cho cậu. Nhưng nói thật: đừng vào.',{deal:'real'}],
      ['Khôi','Cậu đưa tôi đồ giả. Đêm nay không ai ở đây bắt tù binh đâu.',{deal:'fake'}]]},
    {kind:'talk',when:{deal:'refused'},gift:{kind:'rocket',id:'nine-no'},lines:[['Khôi','Cậu từ chối tôi một lần. Tôi không mời lần hai.'],['Cắt','Kho súng trong trại của ông, tôi mang hết theo đây.']]},
    {kind:'talk',when:{nhan:'home'},gift:{kind:'flash',id:'nine-nhan'},lines:[
      ['Nhạn','Em để lại một thùng cho anh. Em ra bến, thắp lại cái đèn.']]},
    ...votes,
    {kind:'talk',when:{brother:'dead'},lines:[['Cắt','Ngoài phố có tên lính huýt sáo. Không phải điệu đó.'],SILENT(4)]},
    {kind:'talk',tune:'ut',when:{ally:'brother'},lines:[['Cắt','Góc phố phía bắc có người huýt sáo. Vẫn sai đúng nốt đó.',null,{for:4}]]},

    gather('brother','Gặp em trai Vy','rocket',[
      [BROTHER,'Em đây. Hai anh này cũng bỏ súng của họ rồi, giờ cầm súng của ta.'],
      tale('Cắt','Mái nhà còn dột không?'),
      tale(BROTHER,'Còn. Xong việc này em về lợp.')]),
    gather('boatmen','Gặp hai người lái thuyền','grenade',[
      [BOAT,'Chúng tôi kéo xe đạn từ bến lên, đang đợi ở phố phía bắc.'],
      [BOAT,'Dưới phố này có đường cống cũ, nước rút rồi. Nó lên ngay trong sân của chúng.']],{prop:'cargo'}),
    gather('folk','Gặp bảy người trên xe buýt','rocket',[
      [FOLK,'Anh kéo chúng tôi ra khỏi xe buýt. Giờ đến lượt chúng tôi.'],
      ['Cắt','Không ai được lại gần chỗ có súng.'],
      [FOLK,'Vậy phần súng để anh. Phần còi để chúng tôi.']],{prop:'cargo'}),
    {kind:'go',save:true,when:{ally:'alone'},patrol:2,goal:'Đi một vòng dò quanh khu Tổng hành dinh',place:'look',on:MEET.boatmen,within:5,lines:[
      ['Cắt','Không có ai yểm trợ thì đừng gây tiếng động. Thấy tốp tuần thì nằm im, chờ chúng qua.']]},
    gather('alone','Đi một vòng dò quanh khu Tổng hành dinh','tnt',[
      ['Cắt','Kho xăng ở phía này. Doanh trại phía bên kia, qua đó nhìn nốt.']],{patrol:2,meet:false,timed:true,wake:undefined}),

    // Those who live, each with what they are like; for the others there is the
    // moment in which they would have spoken. And then where to strike.
    {kind:'talk',hush:true,lines:[
      ['Lâm','Khóa cổng ở đó ăn điện: tắt trạm điện là nó nhả.',{lam:'alive'}],['Hà','Khóa cổng ở đó ăn điện: tắt trạm điện là nó nhả.',{ha:'alive'}],
      ['Cắt','Lâm, khóa cổng ở đó ăn điện hay ăn chìa?',{...LAM,lam:'dead'}],[null,'',{...LAM,lam:'dead'},{for:3.5}],['Cắt','...Để tôi tự tìm.',{...LAM,lam:'dead'}],
      ['Cắt','Lâm, Hà. Khóa cổng ở đó ăn điện hay ăn chìa?',{...HA,ha:'dead'}],[null,'',{...HA,ha:'dead'},{for:3.5}],['Cắt','Không ai cãi nhau cả.',{...HA,ha:'dead'}],
      ['Kỹ sư điện','Tôi cắt giúp hai cầu dao trạm điện từ xa rồi. Kéo nốt cái cuối là chúng tối om.',{engineer:'power'}],
      ['Kỹ sư Hà','Tôi đang phá sóng của chúng. Chúng gọi mười, chưa đến năm người nghe thấy.',{engineer:'radio',...LAM}],
      ['Kỹ sư sóng','Tôi đang phá sóng của chúng. Chúng gọi mười, chưa đến năm người nghe thấy.',{engineer:'radio',...HA}]]},
    {kind:'talk',hush:true,when:{tape:'kept'},gift:{kind:'rocket',id:'nine-tape'},lines:[
      ['Vy (băng ghi)','"Trên sóng chúng hay lo cho ba chỗ: kho xăng, đài liên lạc, doanh trại. Đánh vào đó trước."']]},
    {kind:'talk',hush:true,when:{tape:['lost',null]},lines:COMPANY('Quanh đó có kho xăng, đài liên lạc và doanh trại. Phá chúng trước, rồi mới vào trong.')},
    {kind:'choose',id:'wing',save:true,goal:'Chọn nơi đánh trước',options:[
      {id:'fuel',title:'Kho xăng',text:'Xe tăng nằm im. Chúng hết lựu đạn để ném.'},
      {id:'radar',title:'Đài liên lạc',text:'Không ai gọi được viện binh, tháp canh hết bắn tỉa.'},
      {id:'barracks',title:'Doanh trại',text:'Mọi nơi khác bớt một phần ba lính, không còn khiên.'}]},
    ...IDS.map(first),
    both('fuel',{force:{waves:2,shooters:2,skill:1.02,shields:1,roles:['rush','medic']}}),
    both('radar',{}),
    both('barracks',{force:{waves:2,shooters:2,skill:1,roles:['rush','bomber']}}),
    {kind:'talk',hush:true,when:{book:'read',deal:['fake','refused',null]},gift:{kind:'rocket',id:'nine-k'},lines:[
      ['Khôi','Cuốn sổ đó vẫn đổi được cô ấy, Cắt. Lần cuối tôi hỏi.']]},
    // The way in, by who has come.
    {kind:'talk',hush:true,when:{bombs:'clear'},gift:{kind:'tnt',id:'nine-b'},lines:[['Cắt','Còn thuốc nổ tháo từ mấy quả bom của chúng. Giờ trả lại chủ.']]},
    {kind:'go',save:true,when:{ally:'brother'},unless:'side',goal:'Vào Tổng hành dinh qua cổng tây',place:'west',on:WEST,within:3.4,patrol:2,sets:'side',lines:[
      [BROTHER,'Em báo mật khẩu cho lính gác cổng tây rồi. Tới sát cổng, nó sẽ mở.']]},
    {kind:'go',save:true,when:{ally:'boatmen'},goal:'Vào Tổng hành dinh qua đường cống',place:'hole',on:DRAIN.hole,within:1.8,patrol:2,sets:'drain',lines:[
      [BOAT,'Nắp cống ở phố phía tây, sát bức tường. Cả tổ xuống cùng lúc, lên ngay sau lều chỉ huy.']]},
    {kind:'go',save:true,when:{ally:'folk'},goal:'Vào Tổng hành dinh cùng bà con',place:'horns',prop:'cargo',on:HORNS,within:6,sets:'lure',lines:[
      [FOLK,'Chúng tôi có một xe hàng và rất nhiều còi. Anh đến nơi là chúng tôi bấm.']]},
    {kind:'break',save:true,when:{ally:'alone'},unless:'side',goal:'Phá cổng tây bằng TNT',place:'west',what:'side',on:WEST,patrol:1,gift:{kind:'tnt',id:'nine-w'},lines:[
      ['Cắt','Cổng chính có xe tăng và cả một sân lính. Cổng tây chỉ có một ổ khóa.']]},

    {kind:'post',save:true,timed:true,goal:'Chiếm Tổng hành dinh, tìm lệnh có chữ ký Khôi',post:'h',gift:{kind:'rocket',id:'nine-r'},lines:[['Cắt','Vào! Tìm tên chỉ huy, lấy thẻ của hắn.']],
      near:{on:hq(0,-60).slice(0,2),within:112,lines:[['Khôi','Phố tối thế này, cậu không thấy quân tôi tới từ đâu. Đội sau, đánh vào lưng cậu ta.',{grid:'dark'}]],each:{
        lure:[null,[[FOLK,'Bấm còi! Chúng chạy ra phía chúng tôi rồi, sân ngoài vắng bớt đấy. Vào đi anh!']]],
        power:[[['Cắt','Cổng trong khóa điện. Bảng điều khiển ngay cạnh cổng, hoặc đặt TNT.']],[['Cắt','Đèn tắt, cổng mở. Tối thế này phải lại gần chúng mới thấy mình.']]]}}},

    // His orders, in a box that burns: how the bomb on the tower is made.
    {kind:'solve',save:true,cut:true,riddle:'cipher',level:2,limit:[155,185],goal:'Mở hộp lệnh của Khôi trước khi nó cháy',place:'desk',prop:'case',on:DESK,panel:'bang-ma',panelOn:KEYS,reader:'Bảng mã của chúng',burns:true,
      force:{waves:1,size:4,shooters:2,skill:1.04,roles:['rush','medic']},facts:{order:'got',proof:'+1'},
      stake:{name:'Hộp lệnh của Khôi',won:'Thêm một bằng chứng, và quả bom ở chặng cuối dễ gỡ hơn.',lost:'Mất một bằng chứng. Quả bom ở chặng cuối khó hơn, lính đông hơn.',later:'chương 10'},lines:[
        ['Khôi','Đốt hết giấy tờ. Ngay.'],
        ['Cắt','Hộp lệnh của ông ta khóa bằng chữ, đang cháy. Bảng mã dựng ở phía đông sân.']],
      fail:{facts:{order:'lost'},lines:[['Cắt','Lửa trùm cả hộp rồi. Bỏ!']]}},
    {kind:'talk',hush:true,when:{order:'got'},lines:[['Cắt','"Gài bom dưới cột phát." Vẽ đủ dây thật, dây giả, có chữ ký Khôi. Tờ này tôi giữ.']]},
    {kind:'talk',hush:true,when:{order:'lost'},lines:[['Cắt','Còn mỗi góc giấy: "...bom dưới cột phát, dây..." Phần sau thành tro.'],
      ['Khôi','Cháy tờ giấy thôi, Cắt. Người của tôi vẫn nhớ lệnh, và tôi vừa gửi thêm người.']]},
    // On the wall of the tent beside it, and what he keeps about them: nobody is
    // left in the yard, and nobody comes. Three things to look at, in any order,
    // and what the forty were to him, told at each. Why the lamp went out that
    // night is his to tell, and before the tower; who pays he does not say yet.
    {kind:'wipe',save:true,cut:true,mood:'still',goal:'Xem ba thứ Khôi giữ lại từ đêm lụt',place:'mu',on:KEPSAKES[0].on,of:'thứ',spots:KEPSAKES.map((s,k) => ({id:s.id,on:s.on,lines:TOLD[k]})),time:8,within:1.9,least:50,lines:[
      ['Cắt','Bốn mươi cái mũ, treo thành hàng. Cái nào cũng còn bùn.'],SILENT(2.5)],last:WHY},
    // Her voice, out of a loudspeaker: she is up the tower, and is only heard. What
    // she is about nobody can know yet; there is as much to be said for her as
    // against her, and one may not ask her. The cabinet can only shut her microphone
    // off: burnt down it leaves it as it was. One vote, and none is the wrong one
    // (`mic`); chapter 10 tells. Behind the cabinet the tent burns.
    {kind:'go',save:true,mood:'tense',goal:'Nghe tiếng Vy trong loa, cạnh lều chỉ huy',place:'mic',prop:'mic',stands:true,on:MIC,within:4.2,burns:TENT,lines:[
      ['Vy','Đọc thử: ai còn ở trong nhà, xin mở cửa. Xe đang tới đón từng nhà.'],SILENT(2.5)]},
    {kind:'talk',place:'mic',on:MIC,burns:TENT,mood:'tense',lines:[
      ['Cắt','Vy? ...Cô đang đọc cái gì thế?'],['Vy','Cắt? ...Tôi phải đọc. Đừng tắt micro.'],
      ['Nhạn','Lúc em giao chị ấy, chị ấy tự xin đọc tin cho ông Khôi. Không ai ép.',{nhan:'home'}],['Nhạn','Em từng tin một ngọn đèn. Anh đừng tin một giọng nói.',{nhan:'home'}],
      ['Cắt','Trên máy kẹp tờ giấy, chữ Vy: "Tôi xin được đọc bản tin này."',{nhan:['lost',null]}],
      ['Khôi','Đừng động vào. Tám triệu người đi vì giọng cô ấy. Chỉ giọng đó gọi được người trốn ra.'],
      ['Cắt','Hôm sơ tán cô ấy cũng thế. Sáng nghe Lâm đọc số không, chiều vẫn đọc tin.'],
      ['Cắt','Lịch ghi một giờ nữa phát thật, từ trên tháp. Tủ này cháy là hết tắt được. Quyết ngay.']]},
    {kind:'choose',id:'mic',save:true,place:'mic',on:MIC,burns:TENT,goal:'Chọn: để Vy nói, hay tắt micro của cô ấy',options:[
      {id:'on',title:'Để cô ấy nói',text:'Tin cô ấy có lý do. Nếu sai, người trốn trong nhà sẽ mở cửa cho lính.'},
      {id:'off',title:'Tắt micro của Vy',text:'Không ai bị giọng cô ấy gọi ra. Nếu sai, bạn bịt miệng người duy nhất nói được với họ.'}]},
    {kind:'talk',when:{mic:'on'},mood:'tense',lines:[['Cắt','Chuyện tờ tin là cô ấy tự kể. Muốn lừa tôi thì đã giấu.']]},
    // By his own hand, and in the middle of what she says.
    {kind:'use',save:true,when:{mic:'off'},goal:'Tắt micro của Vy',place:'mic',on:MIC,burns:TENT,mood:'tense',time:3,at:[[.5,['Vy','Khoan. Nghe tôi một câu đã, tôi—']]]},
    {kind:'talk',when:{mic:'off'},mood:'still',lines:[SILENT(3)]},
    // One of his staff makes off to call the guns down on them all.
    {kind:'chase',save:true,cut:true,roll:['end',1],sets:'side',goal:'Đuổi theo tên tham mưu, đừng để hắn gọi pháo',quarry:{who:'lam',seed:45,way:[[-742,852],[-742,905],[-738,924],[-706,928],[-668,934],[-664,950],[-664,1004]],far:72},
      wake:{goal:'Giữ máy gọi pháo, hạ toán hộ tống',force:{waves:1,size:5,shooters:3,skill:1.08,roles:['captain','rush','medic']},lines:[['Khôi','Lấy lại cái máy. Pháo binh đang đợi lệnh.']]},lines:[
      ['Khôi','Đọc xong rồi chứ? Tổng hành dinh không còn là của ta nữa. Gọi pháo san phẳng nó.'],
      ['Cắt','Tên tham mưu ôm máy bộ đàm, chạy ra cổng tây!']]},

    // He shells his own headquarters: out, before it is gone.
    // `free`: they are to get out, not to stay and fight.
    {kind:'break',save:true,cut:true,free:true,roll:['end',0],limit:[185,215],goal:'Phá cổng nam, thoát khỏi vùng pháo',place:'south',what:'south',on:hq(0,26.4),shells:2,force:{waves:1,size:4,shooters:2,skill:1.08,roles:['rush','bomber']},gift:{kind:'tnt',id:'nine-s'},lines:[
      ['Khôi','Đọc xong rồi chứ? Pháo binh, Tổng hành dinh không còn là của ta nữa. San phẳng nó.'],
      ['Cắt','Ra cổng nam! Nó bị hàn kín, phải dùng TNT.']]},
    {kind:'go',cut:true,timed:true,roll:['end',0],goal:'Chạy khỏi vùng pháo, ra đường đến tháp',place:'road',on:[-667,1010,-19.2],within:9,shells:1.5,force:{waves:1,size:4,shooters:2,skill:1.08,roles:['rush']},lines:[
      ['Cắt','Cổng nổ rồi! Ra ngay, đừng đánh nhau dưới làn pháo!'],['Khôi','Pháo binh, đuổi theo cậu ta đến cuối phố.']]},

    {kind:'talk',hush:true,cut:true,lines:[['Cắt','Ra được rồi. Tôi thấy ngọn tháp, đèn trên đỉnh còn sáng.']]},
    // What it cost that he was trusted in chapter 4: one of the two who had left
    // with him, here at his side or in his stead.
    {kind:'talk',hush:true,when:{ally:'brother'},mood:'sorrow',lines:[
      [BROTHER,'Anh... một anh bạn em nằm lại ở cổng tây rồi. Anh ấy mở cửa cho mình.'],SILENT(2.4),
      [BROTHER,'Em đến sau nhé. Ở tháp ai cũng biết mặt em.']]},
    {kind:'talk',hush:true,when:{brother:'friend',ally:['boatmen','folk','alone']},mood:'sorrow',lines:[
      [BROTHER,'Anh Cắt, chúng tra ra ai mở cửa ở Kyoto rồi. Anh bạn em nhận thay em.'],SILENT(2.4),
      [BROTHER,'...Chúng bắn anh ấy rồi.']]},
    {kind:'talk',hush:true,when:{ally:'boatmen'},lines:[[BOAT,'Chúng tôi xuống giữ bến. Khi nào xong, anh cứ ra bờ sông, thuyền luôn ở đó.']]},
    {kind:'talk',hush:true,when:{ally:'folk'},lines:[[FOLK,'Chúng tôi đi gọi mọi người quay về. Khi cô ấy lên tiếng, sẽ có người nghe.']]},
    {kind:'talk',hush:true,when:{ally:'alone',brother:['bound','dead',null]},lines:[['Cắt','Đi một mình. Đỡ phải đếm.',{many:null}],['Cắt','Chỉ có tổ mình. Dễ đếm.',{many:'yes'}]]}
  ]
}

// Those whom a beat calls, as they come once this or that has been done: no
// store of arms, fewer and without shields; no radio, or one shouted down,
// a team less; no fuel store, or their ammunition sunk in chapter 3, no one to
// throw grenades; and no leader where Khôi was hurt and is not up yet. One who
// was sold a false book has more shields about him; one who was given the true
// one sends a team less; one who was refused, his own store is used against him. To where the first quarter
// fell (`sent`) a team more comes if the ledger was lost.
export function temper(force, {broken, facts}, beat = null) {
  const {waves, size = 4, shields = 0, roles = []} = force, few = broken.barracks
  const barred = [...broken.fuel || facts.arms === 'sunk' ? ['bomber'] : [],...facts.khoi === 'hurt' ? ['captain'] : []]
  return {...force,waves:Math.max(1,waves-(broken.radar || facts.engineer === 'radio' ? 1 : 0)-(facts.deal === 'real' ? 1 : 0))+(beat?.sent && facts.book === 'lost' ? 1 : 0),size:few ? Math.max(3,size-1) : size,
    shields:few ? 0 : shields+(facts.deal === 'fake' ? 1 : 0),roles:roles.filter(r => !barred.includes(r))}
}

// The beats in which the tank is out: in the street, while the other quarters
// are fought for.
const at = is => nine.beats.flatMap((b,k) => is(b) ? [k] : [])
nine.tanks = [{id:'tank8',x:PATROL[0][0],z:PATROL[0][1],y:-19.2,yaw:-Math.PI/2,path:PATROL.toReversed(),beats:at(b => b.open),unless:'still'}]
// The first beat of the assault; those met on the way are where they are needed by then.
nine.raid = at(b => b.id === 'wing')[0]
