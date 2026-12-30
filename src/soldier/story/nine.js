// Chapter 9, "Tổng hành dinh": the one great assault of the game. Whoever the
// squad has saved may come along, and who does settles the way in; then the
// quarters round the headquarters, the first by choice and the rest against
// the clock, each player at one of his own if they are several; and with what
// is left standing the headquarters itself (nine-scene.js). See one.js to
// three.js for how a chapter is written, director.js for a beat with several
// places open, headquarters.js for the ground, allies.js for those who fight
// along. The one thing here that may be lost for good is the colonel's box of
// orders, on fire in his tent (`order`): how the bomb of chapter 10 is made, and
// a piece of evidence. Of what was settled before: the city dark, he sends men
// once more though his radio is gone; the ledger read, he still bargains, or a
// team more comes; his safe open, his guards are on the maps. `about`: the streets its reinforcements come through (../camps.js).
// `outposts`: posts of the enemy's besides the great one. `tanks`: ../tank.js.
// `temper`: what has been done before thins those who come. Of a beat: `meet`,
// those who come along wait there; `shells`, seconds between two of the
// enemy's shells about the squad; `burns`, a fire at its place, or
// at these [x, z] from it.
import {BREAKS,CORNER,DESK,DRAIN,HORNS,HQ,KEYS,MEET,MIC,OUTPOSTS,PATROL,WEST,hq} from './headquarters.js'
import {HA,LAM} from './saga.js'
import {scene} from './nine-scene.js'

// What burns behind the cabinet, from it: the corner of the tent, and what stands there.
const TENT = [[-1.6,3.4],[3,3.2],[.6,4.6]]
const BROTHER = 'Em trai Vy', BOAT = 'Người lái thuyền', FOLK = 'Bà con', ALL = ['rush','bomber','medic','captain']
// Who can be asked at all: one saved, or never heard of because the chapter
// is played by itself. Of Vy's brother nothing is said then.
const THERE = {brother:['friend'],boatmen:['saved',null],folk:['saved',null]}, NOT = {brother:['bound','dead',null],boatmen:['lost'],folk:['lost']}
const WHO = {
  brother:{id:'brother',title:'Em trai Vy và hai lính bỏ hàng ngũ',text:'Ba tay súng. Cậu ấy mở được cổng tây từ bên trong.'},
  boatmen:{id:'boatmen',title:'Hai người lái thuyền',text:'Hai tay súng, thêm đạn. Họ biết đường cống vào sân trong.'},
  folk:{id:'folk',title:'Bảy người trên xe buýt',text:'Không cầm súng. Họ tiếp đồ, rồi kéo lính sân ngoài ra xa.'},
  alone:{id:'alone',title:'Đi một mình',text:'Không ai phải chết vì mình. Tự phá cổng tây bằng TNT.'}}
const KINDS = ['brother','boatmen','folk']
const POSTS = ['Cắt','Giấy trong két ghi cả lính gác ở đây. Chỗ nào có người, bản đồ có chấm.',{safe:'open'}]
// One vote for every company there can be, and none where there is no one.
const votes = Array.from({length:8},(_,n) => KINDS.filter((_,k) => n >> k&1)).map(some => {
  const when = Object.fromEntries(KINDS.map(k => [k,(some.includes(k) ? THERE : NOT)[k]]))
  return some.length ? {kind:'choose',id:'ally',save:true,when,goal:'Chọn người đi cùng vào Tổng hành dinh',options:[...some,'alone'].map(k => WHO[k])}
    : {kind:'talk',when,facts:{ally:'alone'},lines:[['Cắt','Lần này không còn ai để gọi. Đi một mình, thì phải đi khéo.']]}
})
const SILENT = n => [null,'',null,{for:n}]
// They have been followed to where they meet.
const TAILED = {goal:'Đánh lui toán lính bám theo',force:{waves:1,size:4,shooters:3,skill:1,roles:ALL},lines:[['Cắt','Có đuôi! Chúng theo tôi tới tận đây. Tản ra, nấp vào!']]}
const gather = (ally, goal, gift, lines, more) => ({kind:'go',save:true,meet:true,patrol:1,wake:TAILED,when:{ally},goal,place:'meet-'+ally,on:MEET[ally],within:5,gift:{kind:gift,id:'nine-'+ally},lines,...more})

// The quarters: what is done there, and what comes of it, told once it falls.
const QUARTERS = {
  fuel:{goal:'Cho nổ kho xăng để xe tăng nằm im',how:['Cắt','Kho xăng. Đặt TNT sát bồn, rồi chạy ra xa. Không cần hạ hết lính.'],
    fell:[['Cắt','Kho xăng xong. Xe tăng hết đường chạy, súng phóng của chúng cũng hết đồ tiếp tế.'],['Khôi','Xe tăng chỉ để dọa người chưa được tôi dạy.']]},
  radar:{goal:'Phá đài liên lạc để chúng hết gọi được quân',how:['Cắt','Đài liên lạc có ba máy. Bắn hoặc cho nổ cả ba là chúng câm.'],
    fell:[['Cắt','Đài tắt rồi. Chúng có gọi cũng không ai nghe, lính bắn tỉa cũng mất người chỉ điểm.']]},
  barracks:{goal:'Cho nổ kho súng ở doanh trại',how:['Cắt','Doanh trại đông lính nhất. Gài thuốc nổ vào kho súng rồi chạy, mười giây thôi.'],
    fell:[['Cắt','Kho súng nổ rồi. Một phần ba bọn chúng giờ tay không, và hết khiên.'],['Khôi','Những người đó theo tôi mười năm, Cắt.']]}}
const IDS = Object.keys(QUARTERS), rest = id => IDS.filter(k => k !== id)
// Who comes to where the first of them fell; twice (`temper`), if there is
// nothing left of the ledger to bargain for.
const HALF = ['Khôi','Nửa cuốn sổ thì chẳng ai mặc cả, Cắt. Gửi thêm một toán tới đó.',{book:'lost'}]
const SENT = {
  fuel:{goal:'Hạ toán lính chạy tới chữa cháy',force:{waves:1,size:5,shooters:3,skill:1,roles:['rush','medic']},sent:true,lines:[HALF,['Cắt','Cả một toán chạy tới chỗ cháy. Lửa sau lưng chúng, nhìn rõ từng đứa.']]},
  radar:{goal:'Hạ toán lính tới xem đài',force:{waves:1,size:4,shooters:3,skill:1.02,shields:1,roles:['captain','rush']},sent:true,lines:[HALF,['Cắt','Đài im là có người tới hỏi ngay. Đón chúng ở cổng.']]},
  barracks:{goal:'Hạ đám lính vừa thoát khỏi doanh trại',force:{waves:1,size:5,shooters:2,skill:.98,roles:['rush','rush']},sent:true,lines:[HALF,['Cắt','Còn một đám chạy thoát, đang quay lại tìm tôi. Tốt, đỡ phải đi tìm.']]}}
const first = id => ({kind:'break',save:true,when:{wing:id},post:id,what:id,goal:QUARTERS[id].goal,wake:SENT[id],gift:{kind:'tnt',id:'nine-t-'+id},lines:[QUARTERS[id].how]})
// The other two at once, against the clock.
const LEFT = {fuel:'Phá đài liên lạc và doanh trại, trước khi viện binh tới',radar:'Cho nổ kho xăng và doanh trại, trước khi viện binh tới',barracks:'Phá kho xăng và đài liên lạc, trước khi viện binh tới'}
const both = (id, more, lines) => ({kind:'break',save:true,when:{wing:id},what:rest(id),limit:[300,350],alone:1.4,goal:LEFT[id],
  lines:[...QUARTERS[id].fell,...lines,['Cắt','Đông người thì mỗi người một nơi. Trạm điện ở xa phía tây, thừa giờ hãy tới.']],
  open:[...rest(id).map(k => ({id:k,lines:QUARTERS[k].fell})),{id:'power',lines:[['Cắt','Đèn Tổng hành dinh tắt hết rồi! Khóa điện nhả ra, cổng tây đang mở.']]}],
  count:[[['Khôi','Bẻ từng ngón tay trước, rồi mới tới cánh tay. Bài đó tôi dạy.']]],...more})

export const nine = {
  title:'Tổng hành dinh', number:9, left:'Còn 4 giờ', next:'Chương 10: Tháp Eiffel', post:'h', base:HQ, outposts:OUTPOSTS, from:[-588,430], dark:true, knows:['grenade','rocket'],
  about:{x:-630,z:800,half:110,within:170}, breaks:BREAKS, glow:[-706,-6,846,1.25], scene, temper,
  // Whether the city has light was settled in chapter 8; the headquarters has
  // its own, till its power house is gone.
  power:{post:'h',cut:'power',yard:1.5,city:now => now.facts.grid !== 'dark'},
  beats:[
    {kind:'talk',lines:[
      ['Khôi','Cậu ghi xong cửa cuối cùng thì tôi bấm đồng hồ. Bốn giờ nữa là bản tin cuối.'],
      ['Cắt','Ông giấu cô ấy ở đâu?'],
      ['Khôi','Tờ giấy ghi chỗ giữ cô ấy nằm trong Tổng hành dinh của tôi. Vào mà đọc.']]},
    {kind:'talk',when:{deal:'real'},lines:[['Khôi','Cậu từng đưa tôi đồ thật. Vì thế tôi mới nói thật: đừng vào.']]},
    {kind:'talk',when:{deal:'fake'},lines:[['Khôi','Cậu đưa tôi đồ giả. Đêm nay không ai ở đây bắt tù binh đâu.']]},
    {kind:'talk',when:{deal:'refused'},lines:[['Khôi','Cậu từ chối tôi một lần. Tôi không mời lần hai.']]},
    {kind:'talk',when:{grid:'dark'},lines:[['Cắt','Cả thành phố còn tối, chỉ chỗ ông ta sáng đèn. Khỏi cần bản đồ.']]},
    // Nhạn, as it went at the station.
    {kind:'talk',cut:true,when:{nhan:'lost'},lines:[['Cắt','Có người thấy Nhạn sau trạm điện. Em ấy chết rồi, cách chỗ tôi đứng mười bước.'],SILENT(5)]},
    {kind:'talk',when:{nhan:'home'},gift:{kind:'flash',id:'nine-nhan'},lines:[
      ['Nhạn','Em để lại một thùng cho anh. Em vào trước, bằng cửa sổ.'],['Cắt','Đừng đi một mình.'],['Nhạn','Thế thì anh đi nhanh lên.']]},
    {kind:'talk',when:{vac:'asked'},lines:[['Cắt','Sổ của Vạc ghi cả cự ly từng tháp canh ở đây. Anh ấy đo sẵn cho tôi rồi.']]},
    {kind:'talk',when:{tape:'kept'},gift:{kind:'rocket',id:'nine-tape'},lines:[
      ['Vy (băng ghi)','"Tổng hành dinh có ba chỗ mềm: kho xăng, đài liên lạc, doanh trại. Đánh mấy chỗ đó trước."'],POSTS]},
    {kind:'talk',when:{tape:['lost',null]},lines:[['Cắt','Quanh đó có kho xăng, đài liên lạc và doanh trại. Phá chúng trước, rồi mới vào trong.'],POSTS]},
    ...votes,
    {kind:'talk',when:{brother:'dead'},lines:[['Cắt','Ngoài phố có tên lính huýt sáo. Không phải điệu đó.'],SILENT(4)]},
    {kind:'talk',tune:'ut',when:{ally:'brother'},lines:[['Cắt','Góc phố phía bắc có người huýt sáo. Vẫn sai đúng nốt đó.',null,{for:4}]]},

    gather('brother','Gặp em trai Vy','rocket',[
      [BROTHER,'Em đây. Hai anh này cũng bỏ súng của họ rồi, giờ cầm súng của ta.'],
      ['Cắt','Mái nhà còn dột không?'],
      [BROTHER,'Còn. Xong việc này em về lợp.']]),
    gather('boatmen','Gặp hai người lái thuyền','grenade',[
      [BOAT,'Chúng tôi kéo xe đạn từ bến lên, đang đợi ở phố phía bắc.'],
      [BOAT,'Dưới phố này có đường cống cũ, nước rút rồi. Nó lên ngay trong sân của chúng.']],{prop:'cargo'}),
    gather('folk','Gặp bảy người trên xe buýt','rocket',[
      [FOLK,'Anh kéo chúng tôi ra khỏi xe buýt. Giờ tới lượt chúng tôi.'],
      ['Cắt','Không ai được lại gần chỗ có súng.'],
      ['Cô Thảo','Vậy phần súng để anh. Bảy người, tôi đếm rồi, lát về tôi đếm lại.']],{prop:'cargo'}),
    {kind:'go',save:true,when:{ally:'alone'},patrol:2,goal:'Đi một vòng dò quanh khu Tổng hành dinh',place:'look',on:MEET.boatmen,within:5,lines:[
      ['Cắt','Chúng đi tuần từng tốp. Đi một mình thì im lặng là bạn: đi khom, nấp cho chúng qua.']]},
    gather('alone','Đi một vòng dò quanh khu Tổng hành dinh','tnt',[
      ['Cắt','Kho xăng ở phía này. Doanh trại phía bên kia, qua đó nhìn nốt.']],{patrol:2,meet:false,timed:true,wake:undefined}),

    // Those who live, each with what they are like; for the others there is the
    // moment in which they would have spoken.
    {kind:'talk',when:{lam:'alive'},lines:[['Lâm','Tôi pha hai cốc cà phê, một cốc đang nguội. Khóa cổng ở đó ăn điện: tắt trạm điện là nhả.']]},
    {kind:'talk',when:{...LAM,lam:'dead'},lines:[['Cắt','Lâm, khóa cổng ở đó ăn điện hay ăn chìa?'],SILENT(3.5),['Cắt','...Để tôi tự tìm.']]},
    {kind:'talk',when:{ha:'alive'},lines:[['Hà','Hà đây. Khóa cổng ăn điện, 47,5 vôn, Lâm ghi 47 là thiếu. Trạm điện tắt là cổng nhả.']]},
    {kind:'talk',when:{...HA,ha:'dead'},lines:[['Cắt','Lâm, Hà. Khóa cổng ở đó mấy vôn?'],SILENT(3.5),['Cắt','Không ai cãi nhau cả.']]},
    {kind:'talk',when:{engineer:'power'},lines:[['Kỹ sư Tín','Tôi cắt giúp hai cầu dao trạm điện từ xa rồi. Kéo nốt con Đốm là chúng tối om.']]},
    {kind:'talk',when:{engineer:'radio'},lines:[['Kỹ sư Hà','Tôi đang phá sóng của chúng. Gọi mười người thì 4,6 người nghe thấy. Đừng hỏi sao lẻ.',LAM],
      ['Kỹ sư Nguyệt','Nguyệt đây. Tôi dỗ được máy phá sóng rồi. Chúng gọi mười, chắc chỉ năm người nghe thấy.',HA]]},
    {kind:'talk',when:{engineer:'dead'},lines:[
      ['Cắt','Trạm điện của chúng còn đủ ba cầu dao. Tín mà ở đây thì con nào cũng có tên rồi.',{fallen:'tin'}],
      ['Cắt','Sóng của chúng rõ mồn một, gọi mười là đủ mười. Không có số lẻ nào.',{fallen:'ha'}],
      ['Cắt','Bộ đàm của tôi rè quá. ...Xin lỗi nhé, để tao mở nắp mày ra.',{fallen:'nguyet'}],SILENT(3.5)]},
    {kind:'talk',when:{grid:'lit',engineer:['radio',null]},lines:[['Cắt','Thành phố có điện lại, trạm điện của chúng nhả sẵn một cầu dao. Còn hai cái phải kéo.']]},
    {kind:'choose',id:'wing',save:true,goal:'Chọn nơi đánh trước',options:[
      {id:'fuel',title:'Kho xăng',text:'Xe tăng nằm im. Chúng hết lựu đạn để ném.'},
      {id:'radar',title:'Đài liên lạc',text:'Không ai gọi được viện binh, tháp canh hết bắn tỉa.'},
      {id:'barracks',title:'Doanh trại',text:'Mọi nơi khác bớt một phần ba lính, không còn khiên.'}]},
    ...IDS.map(first),
    both('fuel',{force:{waves:2,shooters:2,skill:1.02,shields:1,roles:['rush','medic']}},[['Cắt','Còn đài liên lạc là chúng còn gọi được quân. Phá sớm thì đỡ một đợt.']]),
    both('radar',{},[['Cắt','Không có viện binh, nhưng doanh trại còn nguyên lính, và xe tăng còn xăng.']]),
    both('barracks',{force:{waves:2,shooters:2,skill:1,roles:['rush','bomber']}},[['Cắt','Đài còn chạy, chúng đang gọi người từ ngoài phố về.']]),
    {kind:'talk',when:{khoi:'hurt'},lines:[['Cắt','Vết thương làm ông ta thở nặng lắm. Mấy toán trưởng đang lo cho ông ta, không ra trận.']]},
    {kind:'talk',when:{book:'read',deal:['fake','refused',null]},gift:{kind:'rocket',id:'nine-k'},lines:[
      ['Khôi','Cuốn sổ đó vẫn đổi được cô ấy, Cắt. Thùng đồ gần chỗ cậu, coi như tôi đặt cọc.'],
      ['Cắt','Còn mặc cả, nghĩa là cô ấy còn sống.']]},
    // Khôi strikes back: with men, or with shells and men at his heels.
    {kind:'fight',save:true,cut:true,roll:['blow',0],limit:[150,180],goal:'Phá toán phản kích trước khi bị vây kín',gift:{kind:'grenade',id:'nine-g'},force:{waves:1,size:6,shooters:3,skill:1.1,shields:1,roles:ALL},lines:[
      ['Khôi','Đủ rồi. Đội dự bị, khép vòng lại quanh cậu ta.'],['Cắt','Chúng vây từ mấy phía. Đánh thủng một bên trước khi vòng khép kín!']]},
    {kind:'go',save:true,cut:true,roll:['blow',1],limit:[150,180],goal:'Chạy khỏi vùng pháo, tới góc phố phía bắc',place:'corner',on:CORNER,within:7,shells:1.7,
      wake:{goal:'Hạ toán lính đi sau làn pháo',shells:null,force:{waves:1,size:5,shooters:3,skill:1.08,shields:1,roles:['rush','captain']},lines:[['Cắt','Pháo ngừng rồi, nghĩa là bộ binh tới. Quay lại đón chúng!']]},force:{waves:1,size:4,shooters:2,skill:1.05,roles:['rush','captain']},lines:[
      ['Khôi','Pháo binh, dập nát chỗ cậu ta đứng. Tính cả đồ của mình.'],['Cắt','Pháo! Đừng dừng lại, chạy!']]},

    // The way in, by who has come.
    {kind:'talk',when:{bombs:'clear'},gift:{kind:'tnt',id:'nine-b'},lines:[['Cắt','Còn thuốc nổ tháo từ mấy quả bom của chúng. Giờ trả lại chủ.']]},
    {kind:'go',save:true,when:{ally:'brother'},unless:'side',goal:'Vào Tổng hành dinh qua cổng tây',place:'west',on:WEST,within:3.4,patrol:2,sets:'side',lines:[
      [BROTHER,'Em báo mật khẩu cho lính gác cổng tây rồi. Tới sát cổng, nó sẽ mở.']]},
    {kind:'go',save:true,when:{ally:'boatmen'},goal:'Vào Tổng hành dinh qua đường cống',place:'hole',on:DRAIN.hole,within:1.8,patrol:2,sets:'drain',lines:[
      [BOAT,'Nắp cống ở phố phía tây, sát bức tường. Cả tổ xuống cùng lúc, lên ngay sau lều chỉ huy.']]},
    {kind:'go',save:true,when:{ally:'folk'},goal:'Vào Tổng hành dinh cùng bà con',place:'horns',prop:'cargo',on:HORNS,within:6,sets:'lure',lines:[
      [FOLK,'Chúng tôi có một xe hàng và rất nhiều còi. Anh tới nơi là chúng tôi bấm.']]},
    {kind:'break',save:true,when:{ally:'alone'},unless:'side',goal:'Phá cổng tây bằng TNT',place:'west',what:'side',on:WEST,patrol:1,gift:{kind:'tnt',id:'nine-w'},lines:[
      ['Cắt','Cổng chính có xe tăng và cả một sân lính. Cổng tây chỉ có một ổ khóa.']]},

    {kind:'talk',when:{book:'read'},lines:[['Cắt','Trong cuốn sổ có ghi: chỉ huy chỗ này luôn đứng trước cái lều lớn, phía nam.']]},
    {kind:'post',save:true,timed:true,goal:'Chiếm Tổng hành dinh, tìm chỗ giữ Vy',post:'h',gift:{kind:'rocket',id:'nine-r'},lines:[['Cắt','Vào! Tìm tên chỉ huy, lấy thẻ của hắn.']],
      near:{on:hq(0,-60).slice(0,2),within:112,lines:[['Cắt','Trên tháp canh không còn ai. Tốt.'],['Khôi','Phố tối thế này, cậu không thấy quân tôi tới từ đâu. Đội sau, đánh vào lưng cậu ta.',{grid:'dark'}]],each:{
        lure:[null,[[FOLK,'Bấm còi! Chúng chạy ra phía chúng tôi rồi, sân ngoài vắng bớt đấy. Vào đi anh!']]],
        power:[[['Cắt','Cổng trong khóa điện. Bảng điều khiển ngay cạnh cổng, hoặc đặt TNT.']],[['Cắt','Đèn tắt, cổng mở. Tối thế này phải lại gần chúng mới thấy mình.']]]}},
      at:[[1,['Cắt','Chỉ huy của chúng gục rồi. Tổng hành dinh là của ta.']]]},

    // His orders, in a box that burns: how the bomb on the tower is made.
    {kind:'solve',save:true,cut:true,riddle:'cipher',level:2,limit:[155,185],goal:'Mở hộp lệnh của Khôi trước khi nó cháy',place:'desk',prop:'case',on:DESK,panel:'bang-ma',panelOn:KEYS,reader:'Bảng mã của chúng',burns:true,
      force:{waves:1,size:4,shooters:2,skill:1.04,roles:['rush','medic']},facts:{order:'got',proof:'+1'},
      stake:{name:'Hộp lệnh của Khôi',won:'Thêm một bằng chứng, và quả bom ở chặng cuối dễ gỡ hơn.',lost:'Mất một bằng chứng. Quả bom ở chặng cuối khó hơn, lính đông hơn.',later:'chương 10'},lines:[
        ['Khôi','Đốt hết giấy tờ. Ngay.'],
        ['Cắt','Cái bàn trong lều đang cháy. Hộp lệnh của ông ta khóa bằng chữ, chìa là mật mã.'],
        ['Cắt','Bảng mã dựng ở phía đông sân. Hạ bọn đốt giấy trước, rồi người ở hộp, người ở bảng.']],
      fail:{facts:{order:'lost'},lines:[['Cắt','Lửa trùm cả hộp rồi. Bỏ!']]}},
    {kind:'talk',when:{order:'got'},lines:[['Cắt','"Gài bom dưới cột phát." Vẽ đủ dây thật, dây giả, có chữ ký Khôi. Tờ này tôi giữ.']]},
    {kind:'talk',when:{order:'lost'},lines:[['Cắt','Còn mỗi góc giấy: "...bom dưới cột phát, dây..." Phần sau thành tro.'],
      ['Khôi','Cháy tờ giấy thôi, Cắt. Người của tôi vẫn nhớ lệnh, và tôi vừa gửi thêm người.']]},
    // On the wall of the tent beside it.
    {kind:'talk',lines:[['Cắt','Bốn mươi cái mũ, treo thành hàng. Cái nào cũng còn bùn.'],SILENT(2.5),['Cắt','Bốn mươi lính của ông ta chết đêm lụt. Không báo nào đăng.',{bombs:['lost',null]}],['Cắt','Đúng bốn mươi cái tên bác Mẫn ghi đêm lụt. Toàn là lính của ông ta.',{bombs:'clear'}],SILENT(2)]},
    // Her voice, out of a loudspeaker: she is not here, and is only heard. What
    // she is about nobody can know yet; there is as much to be said for her as
    // against her, and one may not ask her. One vote, and none is the wrong one
    // (`mic`); chapter 10 tells. Behind the cabinet the tent burns.
    {kind:'go',save:true,mood:'tense',goal:'Nghe tiếng Vy trong loa, cạnh lều chỉ huy',place:'mic',prop:'mic',stands:true,on:MIC,within:4.2,burns:TENT,lines:[
      ['Vy','Đọc thử: ai còn ở trong nhà, xin mở cửa. Xe đang tới đón từng nhà.'],SILENT(2.5)]},
    {kind:'talk',place:'mic',on:MIC,burns:TENT,mood:'tense',lines:[
      ['Cắt','Vy? ...Cô đang đọc cái gì thế?'],['Vy','Cắt? ...Tôi phải đọc. Đừng tắt micro.'],
      ['Nhạn','Lúc em giao chị ấy, chị ấy tự xin đọc tin cho ông Khôi. Không ai ép.',{nhan:'home'}],['Nhạn','Em từng tin một ngọn đèn. Anh đừng tin một giọng nói.',{nhan:'home'}],
      ['Cắt','Trên máy kẹp tờ giấy, chữ Vy: "Tôi xin được đọc bản tin này."',{nhan:['lost',null]}],
      ['Khôi','Đừng động vào cái tủ đó, Cắt. Tôi cần cô ấy gọi họ ra.'],
      ['Cắt','Hôm sơ tán cô ấy cũng thế. Sáng nghe Lâm đọc số không, chiều vẫn đọc tin.'],
      ['Cắt','Loa im rồi. Lịch trên máy ghi một giờ nữa phát thật. Tủ điện sắp cháy, phải quyết ngay.']]},
    {kind:'choose',id:'mic',save:true,place:'mic',on:MIC,burns:TENT,goal:'Chọn: để Vy nói, hay tắt micro của cô ấy',options:[
      {id:'on',title:'Để cô ấy nói',text:'Tin là cô ấy có lý do. Nếu tin sai, người trốn trong nhà sẽ mở cửa cho lính.'},
      {id:'off',title:'Tắt micro của Vy',text:'Không ai bị giọng cô ấy gọi ra nữa. Nếu ngờ sai, bạn bịt miệng người duy nhất còn nói được với họ.'}]},
    {kind:'talk',when:{mic:'on'},mood:'tense',lines:[['Cắt','Nhưng chuyện đó cô ấy tự kể tôi. Người gian thì giấu.']]},
    // By his own hand, and in the middle of what she says.
    {kind:'use',save:true,when:{mic:'off'},goal:'Tắt micro của Vy',place:'mic',on:MIC,burns:TENT,mood:'tense',time:3,at:[[.5,['Vy','Khoan. Nghe tôi một câu đã, tôi—']]]},
    {kind:'talk',when:{mic:'off'},mood:'still',lines:[SILENT(3)]},
    // Where she is: on the wall of the tent, or in the pocket of who runs off with it.
    {kind:'talk',roll:['end',0],lines:[['Cắt','Còn tờ giấy ghi chỗ giữ Vy, ghim trên vách lều. Lửa chưa bén tới.']]},
    {kind:'chase',save:true,cut:true,roll:['end',1],sets:'side',goal:'Đuổi theo tên cầm giấy ghi chỗ giữ Vy',quarry:{who:'lam',seed:45,way:[[-742,852],[-742,905],[-738,924],[-706,928],[-668,934],[-664,950],[-664,1004]],far:72},
      wake:{goal:'Giữ tờ giấy, hạ toán hộ tống',force:{waves:1,size:5,shooters:3,skill:1.08,roles:['captain','rush','medic']},lines:[['Khôi','Để hắn chết cũng được. Lấy lại tờ giấy.'],['Cắt','Hộ tống của hắn quay lại. Đọc sau, đánh trước.']]},lines:[
      ['Cắt','Vách lều thiếu một tờ: tờ ghi chỗ giữ Vy. Một tên tham mưu cầm nó chạy ra cổng tây!']]},
    {kind:'talk',cut:true,lines:[
      ['Cắt','"Phát thanh viên: đưa tới tháp Eiffel. Đọc bản tin cuối khi hết giờ." Ký tên: Khôi.'],
      ['Cắt','Vậy là Vy còn sống.']]},

    // He shells his own headquarters: out, before it is gone.
    // `free`: they are to get out, not to stay and fight.
    {kind:'break',save:true,cut:true,free:true,roll:['end',0],limit:[185,215],goal:'Phá cổng nam, thoát khỏi vùng pháo',place:'south',what:'south',on:hq(0,26.4),shells:2,force:{waves:1,size:4,shooters:2,skill:1.08,roles:['rush','bomber']},gift:{kind:'tnt',id:'nine-s'},lines:[
      ['Khôi','Đọc xong rồi chứ? Pháo binh, Tổng hành dinh không còn là của ta nữa. San phẳng nó.'],
      ['Cắt','Ra cổng nam! Nó bị hàn kín, phải dùng TNT.']]},
    {kind:'go',cut:true,timed:true,roll:['end',0],goal:'Chạy khỏi vùng pháo, ra đường tới tháp',place:'road',on:[-667,1010,-19.2],within:9,shells:1.5,force:{waves:1,size:4,shooters:2,skill:1.08,roles:['rush']},lines:[
      ['Cắt','Cổng nổ rồi! Ra ngay, đừng đánh nhau dưới làn pháo!'],['Khôi','Pháo binh, đuổi theo cậu ta tới cuối phố.'],['Cắt','Đường tới tháp ở phía nam!']]},

    {kind:'talk',cut:true,lines:[['Cắt','Ra được rồi. Tôi thấy ngọn tháp, đèn trên đỉnh còn sáng.']]},
    {kind:'talk',when:{ally:'brother'},lines:[
      [BROTHER,'Ở đó ai cũng biết mặt em, em tới sau. ...Tháp đó có cầu thang bộ không anh?']]},
    {kind:'talk',when:{ally:'boatmen'},lines:[[BOAT,'Chúng tôi xuống giữ bến. Khi nào xong, anh cứ ra bờ sông, thuyền luôn ở đó.']]},
    {kind:'talk',when:{ally:'folk'},lines:[[FOLK,'Chúng tôi đi gọi mọi người quay về. Khi cô ấy lên tiếng, sẽ có người nghe.']]},
    {kind:'talk',when:{ally:'alone'},lines:[['Cắt','Không thêm ai phải nằm lại vì tôi nữa. Còn một đoạn nữa thôi.']]},
    {kind:'talk',lines:[['Khôi','Còn một giờ, Cắt. Tôi đợi dưới chân tháp. Bản tin cuối sẽ do cô ấy đọc.']]}
  ]
}

// Those whom a beat calls, as they come once this or that has been done: no
// store of arms, fewer and without shields; no radio, or one shouted down,
// a team less; no fuel store, or their ammunition sunk in chapter 3, no one to
// throw grenades; and no leader where Khôi was hurt and is not up yet. One who
// was sold a false book has more shields about him. To where the first quarter
// fell (`sent`) a team more comes if the ledger was lost.
export function temper(force, {broken, facts}, beat = null) {
  const {waves, size = 4, shields = 0, roles = []} = force, few = broken.barracks
  const barred = [...broken.fuel || facts.arms === 'sunk' ? ['bomber'] : [],...facts.khoi === 'hurt' ? ['captain'] : []]
  return {...force,waves:Math.max(1,waves-(broken.radar || facts.engineer === 'radio' ? 1 : 0))+(beat?.sent && facts.book === 'lost' ? 1 : 0),size:few ? Math.max(3,size-1) : size,
    shields:few ? 0 : shields+(facts.deal === 'fake' ? 1 : 0),roles:roles.filter(r => !barred.includes(r))}
}

// The beats in which the tank is out: in the street, while the other quarters
// are fought for.
const at = is => nine.beats.flatMap((b,k) => is(b) ? [k] : [])
nine.tanks = [{id:'tank8',x:PATROL[0][0],z:PATROL[0][1],y:-19.2,yaw:-Math.PI/2,path:PATROL.toReversed(),beats:at(b => b.open),unless:'still'}]
// The first beat of the assault; those met on the way are where they are needed by then.
nine.raid = at(b => b.id === 'wing')[0]
