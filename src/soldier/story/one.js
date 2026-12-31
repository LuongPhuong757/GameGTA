// Chapter 1, "Thành phố trống": plain data for the director (director.js).
// A line is [who, what]. `place` names a spot found when it is first needed;
// `prop` is what stands there (props.js). `save`: a beat to come back to.
// `gift`: a box put out for it (ordnance/), near the squad or `by` a place;
// from the first of its kind on, men shot down leave that kind too.
// He is hunted, with next to nothing: how it begins and how he gets away are
// drawn anew each time (`roll`), and whom he goes for first is his to choose.
// The family is held inside one of the city's open houses (houses.js).
// What was overheard with the radio case is worth in the chapters after: their
// `temper` (director.js).
export const overheard = (force, now) => now.facts.radio === 'heard' ? {...force,early:6} : force
// What she goes by until she has said her name: he does not trust her before he
// has seen the meter himself (../speech.js, ALIAS: it is her voice).
const HER = 'Giọng trên sóng'
// What tells the story waits till no one is after him (director.js, `hush`).
export const tale = (who, text, when = null) => [who,text,when,{hush:true}]
// Whom Vy knows by a seven, and her brother: told here, met later.
const SIX = [
  ['Cắt','Cạnh máy có tờ chép tay: ba mươi ngày toàn số không. Số bảy nào cũng gạch hai gạch.'],
  ['Vy','Hai gạch? Người đó sáng nào cũng gọi tôi lúc sáu giờ, đọc số đo. Bốn năm, tôi ghi băng đủ.'],
  ['Vy','Câu cuối luôn là "Ăn sáng chưa?". Hai sáng nay máy không reo.']]
const UT = [
  ['Vy','Em tôi, thằng Út, mười chín tuổi, gác kho ở xa. Tháng nào cũng gửi tiền về sửa mái nhà.'],
  ['Vy','Hôm cả thành phố đi, nó không bắt máy. Tôi vẫn gọi.']]
// Three of them who come up the street behind him while the two still talk
// (../patrol.js, `visit`), and stop at its other end. Who stands about in the open
// is seen by them; who keeps low, as Vy tells him, is let be. They
// are out of his sight round the corner till Vy has said how she sees him.
const PASS = [[67,76],[46,-38]].map(at => ({name:'pass',ends:[at],yaw:0,away:[46,-40],glance:.45,low:.35,told:'Đã hạ tốp đi ngang'}))
// Who comes for the three just as their guards are down, or for the lorry.
const VAN = {goal:'Chặn toán lính trên xe tới đón',force:{waves:1,shooters:2,skill:.72,roles:['rush']},lines:[
  ['Vy','Xe tới đón rồi, cả một toán nhảy xuống! Cởi trói sau, đừng để chúng vào tới chỗ ba người đó!']]}
const LORRY = {goal:'Giữ xe thùng, hạ toán tới lấy lại',force:{waves:1,shooters:2,skill:.72,roles:['rush']},lines:[
  ['Vy','Chúng cho người quay lại lấy xe! Nấp quanh thùng xe mà đánh, giấy tờ còn trong đó!']]}
export const one = {
  title:'Thành phố trống', number:1, left:'Còn 72 giờ', next:'Chương 2: Nước đứng', post:'t',
  // Theirs is shut (locks.js). To break in while one is still asked where to go
  // first is an answer too.
  locks:[{id:'family',place:'family',look:'wood',key:'family',when:{first:['family',null]},
    early:{bell:'family-early',before:now => (now.facts.first ?? null) === null,facts:() => ({first:'family'}),lines:() => [['Vy','Anh đến thẳng đó rồi à? Vậy cứu họ trước. Xe thùng thì đành để nó chạy.']]}}],
  friend:{place:'family',yaw:.4,seed:52}, friends:[{place:'family',yaw:-.6,seed:29,dx:1.4,dz:.3},{place:'family',yaw:1,seed:64,dx:-1.3,dz:.5}],
  beats:[
    {kind:'talk',hush:true,visit:PASS[0],size:3,lines:[
      [HER,'Có ai nghe không? Tám triệu người đi hết rồi, mà tôi vẫn thấy anh đứng đó.',{many:null}],
      [HER,'Có ai nghe không? Tám triệu người đi hết rồi, mà tôi vẫn thấy các anh đứng đó.',{many:'yes'}],
      ['Cắt','Ai đấy? Sao cô thấy tôi?'],
      [HER,'Camera đường phố. Tôi làm ở đài, vẫn còn xem được.']]},
    {kind:'talk',hush:true,visit:PASS[1],size:3,lines:[
      ['Cắt','Giọng này... Chính cô đọc tin khí độc, bảo cả thành phố phải đi.'],
      [HER,'Vậy đừng tin tôi. Gần anh có trạm đo khí của Hoàn Cầu, tự đến mà xem.']]},
    // The first ten minutes are to be short of errands: one stage from here to
    // the choice, and no team that comes only to fill the time (`least`).
    // Why anybody stands guard over it is for him to wonder; what it shows he
    // sees before a word is said of it. Nobody rings the bell of `quiet`: it is
    // for the hint how to keep low (../lessons.js).
    {kind:'clear',save:true,visit:PASS[1],size:3,captors:2,quiet:'pass-seen',goal:'Đến xem số đo của trạm không khí',place:'meter',prop:'meter',far:[58,74],lines:[
      [HER,'Sau lưng anh có một tốp lính đi tới! Ngồi thấp xuống, nép vào tường cho chúng qua.'],
      [HER,'Có lính đứng canh cái trạm đo đó. Canh một cái máy đo khí để làm gì?'],
      tale('Cắt','Có một phát súng, tôi ngã. Tỉnh dậy, mũ thủng một lỗ mà đầu không sao.',{many:null}),
      tale('Cắt','Có mấy phát súng, cả tổ ngã. Tỉnh dậy, mũ ai cũng thủng một lỗ mà đầu không sao.',{many:'yes'}),
      tale('Cắt','Chúng lấy hết đồ, để lại mỗi khẩu súng lục. Cô thấy ai làm không?'),
      tale(HER,'Không. Cướp sạch mà để lại khẩu súng, lạ thật. Họ vẫn quanh đây.')]},
    {kind:'use',timed:true,goal:'Xem số đo của trạm không khí',place:'meter',time:2,within:2.6,lines:[[null,'',null,{for:2.4}],
      ['Cắt','Số không. Không khí sạch hoàn toàn.']]},
    {kind:'talk',hush:true,lines:[
      [HER,'Hai ngày nay tôi mở cửa sổ mà vẫn thở. ...Tôi đã đuổi tám triệu người, vì một tin giả.'],
      ['Cắt','Hôm đó tôi cũng ký một xấp giấy. Ký xong là đi gõ cửa.'],['Cắt','...Tôi là Cắt.'],['Vy','Tôi tên Vy.']]},

    // Found out: shot down before they can call the others, or run from.
    {kind:'fight',save:true,cut:true,roll:['found',0],least:0,limit:[150,180],goal:'Hạ toán lính trước khi chúng gọi thêm quân',force:{waves:1,shooters:1,skill:.7},lines:[
      ['Vy','Có người tới, có súng! Một tên đang gọi thêm quân. Hạ hết trước khi hắn gọi xong!']]},
    {kind:'go',save:true,cut:true,roll:['found',1],limit:[150,180],goal:'Chạy thoát toán lính',place:'hide',far:[60,74],within:4,force:{waves:1,shooters:1,skill:.7},lines:[
      ['Vy','Có người tới, có súng! Đông quá, đừng đánh. Chạy theo mũi tên, tôi mở cửa sau cho anh!']]},
    {kind:'go',timed:true,roll:['found',1],goal:'Chạy thoát toán lính',place:'hide-2',far:[60,74],within:4,force:{waves:1,shooters:1,skill:.7},lines:[
      ['Vy','Khoá này tôi không mở được! Sang cửa khác, cuối phố bên kia!']],
      wake:{goal:'Chặn chúng ở cửa, đừng để chúng thấy lối anh đi',least:0,force:{waves:1,shooters:1,skill:.72,size:3},lines:[['Vy','Cửa mở rồi, nhưng chúng bám sát quá! Hạ mấy tên này đã, không thì chúng theo vào tận trong!']]}},
    // What that team had with it lies close by, and is put there as the last of
    // them falls.
    ...[1,0].map(k => ({kind:'talk',cut:true,hush:true,roll:['found',k],place:'case',prop:'case',far:[10,18],lines:[...k ? [['Cắt','Thoát rồi. Chúng lên súng giống hệt tôi. Cùng một thầy dạy.']] : [],...SIX]})),
    {kind:'solve',save:true,riddle:'radio',level:1,limit:[150,180],goal:'Lấy bộ đàm, dò sóng của chúng',place:'case',gift:{kind:'grenade',id:'first'},facts:{radio:'heard'},
      stake:{name:'Sóng của chúng',won:'Bạn biết sớm quân tới từ đâu, và bớt được một tốp tuần.',lost:'Chúng đổi sóng: bạn bị phục kích trên đường, thêm một tốp tuần.',later:'chương 2, 3'},lines:[
      ['Vy','Chúng bỏ lại súng với cả bộ đàm, ngay gần anh. Nhặt lấy, dò sóng của chúng.'],
      ['Vy','Chúng đổi sóng liên tục. Chỉnh núm cho khớp sóng mẫu rồi ghi lại các con số.']],
      fail:{facts:{radio:'lost'},lines:[['Vy','Chúng đổi mã mất rồi! Tôi chỉ nghe được nửa câu. Chúng sẽ đề phòng hơn đấy.']]}},
    {kind:'talk',hush:true,lines:[
      ['Giọng lạ','Các tổ chú ý. Chim về tổ trước khi trời tối. Nhắc lại, chim về tổ.'],
      ['Cắt','Câu đó chỉ tổ tôi dùng. Mà sóng rè quá, không nghe ra ai.']]},
    // Who may pay for either choice is named before it is made (coda.js).
    {kind:'talk',hush:true,lines:[
      ['Vy','Chúng vừa nhắc hai chỗ, cùng lúc: ba người dân sắp bị chở đi, và một xe thùng nổ lốp.'],
      ['Vy','Xe đó chở thùng gì tới trước nhà hai ông bà già. Ông bà cũng không chịu đi.']]},
    {kind:'choose',id:'first',save:true,quiet:'family-early',goal:'Chọn nơi đến trước',options:[
      {id:'family',title:'Cứu gia đình',text:'Ba người dân sắp bị chở đi. Nhưng cứu họ thì xe thùng sẽ tới được nhà hai ông bà già.'},
      {id:'truck',title:'Chặn xe thùng',text:'Trong xe có giấy tờ của Hoàn Cầu, về sau rất đáng giá. Và xe không tới được nhà hai ông bà già.'}]},

    // Those who were not overheard are more on their guard.
    {kind:'clear',save:true,when:{first:'family',radio:'heard'},captors:3,limit:[150,180],goal:'Cứu gia đình trước khi xe tới',place:'family',indoors:true,wake:VAN,lines:[
      ['Vy','Họ bị nhốt trong nhà khoá cửa. Tên canh ngoài giữ chìa. Xe sắp tới đón rồi!'],
      ['Vy','Có TNT thì phá cửa cho nhanh, nhưng cả bọn đều nghe. Ngắm kỹ, đừng bắn trúng họ.']]},
    {kind:'clear',save:true,when:{first:'family',radio:'lost'},captors:4,limit:[160,190],goal:'Cứu gia đình trước khi xe tới',place:'family',indoors:true,wake:VAN,lines:[
      ['Vy','Chúng gọi thêm người canh, xe sắp tới! Cửa nhà nhốt họ khoá, tên canh ngoài giữ chìa.'],
      ['Vy','Chúng ở cả trong lẫn ngoài. Ngắm kỹ, đừng bắn trúng họ.']]},
    {kind:'use',save:true,when:{first:'family'},goal:'Cởi trói cho gia đình',place:'family',time:3,within:3.2,facts:{family:'saved'},lines:[
      tale('Người mẹ','Chúng tôi không chịu đi. Có ai ho, có ai ngất đâu mà khí độc.'),
      tale('Người mẹ','Anh tôi có chiếc thuyền ở bến. Lúc nào cần, cứ bảo em gái gửi.')]},
    {kind:'talk',hush:true,when:{first:'family'},lines:[['Vy','Xe thùng chạy mất rồi. Nhưng ba người còn sống. Là tôi, tôi cũng làm thế.'],...UT]},
    {kind:'clear',save:true,when:{first:'truck',radio:'heard'},captors:3,limit:[150,180],goal:'Chiếm xe thùng trước khi thay xong lốp',place:'truck',prop:'cargo',far:[56,72],wake:LORRY,lines:[
      ['Vy','Ba tên đang thay lốp. Xong là chúng chạy, nhanh lên!']]},
    {kind:'clear',save:true,when:{first:'truck',radio:'lost'},captors:4,limit:[160,190],goal:'Chiếm xe thùng trước khi thay xong lốp',place:'truck',prop:'cargo',far:[56,72],wake:LORRY,lines:[
      ['Vy','Chúng gọi thêm người, nhiều tên giữ xe hơn. Thay lốp xong là chúng chạy, nhanh lên!']]},
    {kind:'use',save:true,when:{first:'truck'},goal:'Lấy giấy tờ trong thùng',place:'truck',time:4,within:4,facts:{proof:'+1',family:'lost'},lines:[
      tale('Cắt','Thùng rỗng mà sơn chữ "khí độc". Phiếu ghi: "Đặt trước nhà còn người, đợi lệnh".')]},
    {kind:'talk',hush:true,when:{first:'truck'},lines:[['Vy','Đó là bằng chứng đầu tiên. Còn ba người kia... tôi đang gọi, chưa ai trả lời.'],...UT]},

    {kind:'fight',save:true,goal:'Hạ toán trưởng (mũ xanh dương), cả toán sẽ rối loạn',gift:{kind:'grenade',id:'ring'},force:{waves:1,size:5,shooters:2,skill:.75,roles:['captain','rush']},lines:[
      ['Vy','Lại một toán nữa! Hạ tên toán trưởng trước thì bọn còn lại hoảng loạn.']]},
    {kind:'talk',hush:true,lines:[
      ['Vy','Có người gọi cầu cứu, sóng rất yếu... Là Lâm, người viết số bảy, sáng nào cũng gọi tôi!']]},
    {kind:'clear',save:true,patrol:2,captors:3,goal:'Bật cột phát sóng',place:'mast',prop:'mast',far:[58,74],gift:{kind:'rocket',id:'mast',by:'mast'},hush:true,
      // Who is missing, and what there is of home, before anyone of it is met.
      at:[[.2,['Cắt','Tổ tôi còn thiếu ba người: Kền, Vạc, Nhạn. Đi chuyến xe trước, gọi mãi không ai trả lời.']],[.3,['Cắt','Tổ tôi có lệ: ai về sau cùng thì tắt đèn. Lần này chắc là tôi.']],[.32,['Vy','Vậy tôi để đèn cho anh.']]],
      wake:{goal:'Hạ toán lính chạy tới giữ cột phát',force:{waves:1,shooters:2,skill:.78,roles:['rush']},lines:[['Vy','Chúng đoán ra ta định bật cột rồi! Một toán đang chạy tới, chặn chúng đã!']]},lines:[
      ['Vy','Bật cột phát gần đó lên mới nghe được cả câu. Vài tên đang giữ chân cột, hạ chúng đi.']]},
    {kind:'use',save:true,timed:true,goal:'Bật cột phát sóng',place:'mast',time:5},
    {kind:'talk',hush:true,lines:[
      ['Lâm','...số đo là giả! Bản gốc tôi giấu kỹ rồi. Tôi đang ở khu Venice... họ gõ cửa nhà bên... họ tới...']]},

    // And away: by the way down to the trains, or through those who come.
    {kind:'go',save:true,cut:true,roll:['away',0],limit:[150,180],goal:'Xuống ga tàu điện trước khi bị vây',place:'switch',prop:'lock',far:[60,74],within:3,force:{waves:1,shooters:2,skill:.78,roles:['rush']},lines:[
      ['Vy','Bật cột là chúng thấy ngay! Hai toán đang khép lại. Xuống ga tàu điện mà thoát!'],
      ['Vy','Cửa ga bị khoá. Chạy tới hộp mở cửa trước đã!']]},
    {kind:'use',timed:true,roll:['away',0],goal:'Xuống ga tàu điện trước khi bị vây',place:'switch',time:3},
    {kind:'go',timed:true,roll:['away',0],goal:'Xuống ga tàu điện trước khi bị vây',place:'metro',far:[60,74],within:4,force:{waves:1,size:3,shooters:2,skill:.78,roles:['rush']},lines:[
      ['Vy','Cửa ga mở rồi! Chạy tới đó, đừng dừng lại giữa phố!']],
      wake:{goal:'Hạ tốp chặn cửa ga',force:{waves:1,shooters:2,skill:.78,roles:['rush']},lines:[['Vy','Khoan, có một tốp chờ sẵn ở cửa ga! Hạ chúng thì mới xuống được!']]}},
    {kind:'fight',save:true,cut:true,roll:['away',1],limit:[150,180],goal:'Phá vòng vây trước khi chúng khép lại',gift:{kind:'rocket',id:'away'},force:{waves:1,size:5,shooters:2,skill:.78,roles:['rush','bomber']},lines:[
      ['Vy','Bật cột là chúng thấy ngay! Đánh thủng một phía rồi chạy, đừng để chúng khép vòng.']]},
    {kind:'talk',cut:true,hush:true,lines:[
      ['Vy','Tờ tin tôi đọc là do Lâm viết, theo lệnh trên. Bản gốc có chữ ký cũng chỉ anh ấy giữ.'],
      ['Cắt','Venice... cái khu xây cho khách du lịch ấy à?'],
      ['Vy','Ừ. Thành phố này chép lại nửa thế giới: Venice, Kyoto, có cả tháp Eiffel.'],
      ['Vy','Chạy đi, trước khi chúng tới chỗ Lâm. Sáu giờ sáng mai tôi muốn nghe máy reo.']]}
  ]
}
// Bound till they are cut loose, low while there is shooting, and then gone.
one.locks[0].from = one.beats.findIndex(b => b.kind === 'choose')
const freed = one.beats.findIndex(b => b.kind === 'use' && b.place === 'family')
for (const f of [one.friend,...one.friends]) Object.assign(f,{hide:one.beats.map((_,k) => k).filter(k => k <= freed),gone:freed+2,bound:freed})
