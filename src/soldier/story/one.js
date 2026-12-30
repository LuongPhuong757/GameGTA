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
// Whom Vy knows by a seven, and her brother: told here, met later.
const SIX = [
  ['Vy','Người viết số bảy đó sáng nào cũng gọi tôi lúc sáu giờ, đọc số đo. Bốn năm liền.'],
  ['Vy','Câu cuối luôn là "Ăn sáng chưa?". Hai sáng nay máy không reo.']]
const UT = [
  ['Vy','Em tôi, thằng Út, mười chín tuổi, gác kho ở xa. Tháng nào cũng gửi tiền về sửa mái nhà.'],
  ['Vy','Hôm cả thành phố đi, nó không bắt máy. Tôi vẫn gọi.']]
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
    early:{bell:'family-early',before:now => (now.facts.first ?? null) === null,facts:() => ({first:'family'}),lines:() => [['Vy','Anh tới thẳng đó rồi à? Vậy cứu họ trước. Xe thùng thì đành để nó chạy.']]}}],
  friend:{place:'family',yaw:.4,seed:52}, friends:[{place:'family',yaw:-.6,seed:29,dx:1.4,dz:.3},{place:'family',yaw:1,seed:64,dx:-1.3,dz:.5}],
  beats:[
    {kind:'talk',lines:[
      [HER,'Có ai nghe không? Tám triệu người đi hết rồi, mà tôi vẫn thấy anh đứng đó.'],
      ['Cắt','Ai đấy? Sao cô thấy tôi?'],
      [HER,'Camera đường phố. Tôi làm ở đài, vẫn còn xem được.'],
      ['Cắt','Giọng này... Chính cô đọc tin khí độc, bảo cả thành phố phải đi.'],
      [HER,'Ừ, tôi đọc. Rồi tôi mở cửa sổ hai ngày nay, mà vẫn thở đây.'],
      ['Cắt','Xe tôi vừa bị phục kích thì cô gọi. Trùng hợp quá.'],
      [HER,'Vậy đừng tin tôi. Gần anh có trạm đo khí của Hoàn Cầu, tự tới mà xem.']]},
    {kind:'go',save:true,patrol:1,goal:'Xem số đo của trạm không khí',place:'meter',prop:'meter',far:[54,72],lines:[
      ['Cắt','Có một phát súng, tôi ngã. Tỉnh dậy, mũ thủng một lỗ mà đầu không sao.'],
      ['Cắt','Chúng lấy hết đồ, chừa mỗi khẩu súng lục. Cô thấy ai làm không?'],
      [HER,'Không. Cướp sạch mà chừa lại khẩu súng, lạ thật. Họ vẫn quanh đây.']],
      at:[[.45,['Cắt','Tổ tôi còn Kền, Vạc, Nhạn. Đi chuyến xe trước, gọi mãi không ai trả lời.']]]},
    {kind:'use',timed:true,goal:'Xem số đo của trạm không khí',place:'meter',time:3,lines:[['Cắt','Số không. Không khí sạch hoàn toàn.'],[HER,'Vậy là tôi đã đuổi tám triệu người khỏi nhà, vì một tin giả.'],['Cắt','...Tôi là Cắt.'],['Vy','Tôi tên Vy.']]},
    {kind:'clear',save:true,timed:true,patrol:2,captors:2,goal:'Giành tủ lưu số đo trước chúng',place:'store',prop:'safe',far:[58,74],lines:[
      ['Vy','Một máy có thể hỏng. Số đo cả tháng nằm trong tủ ở phố bên, lính Hoàn Cầu sắp tới dọn đi!']]},
    {kind:'use',timed:true,goal:'Xem số đo cả tháng trong tủ',place:'store',time:3,lines:[
      ['Cắt','Ba mươi ngày, ngày nào cũng số không. Chép tay, số bảy nào cũng gạch hai gạch.'],
      ['Vy','Hai gạch? ...Cả thành phố này chỉ có một người viết như thế.']]},

    // Found out: shot down before they can call the others, or run from.
    {kind:'fight',save:true,cut:true,roll:['found',0],limit:[150,180],goal:'Hạ toán lính trước khi chúng gọi thêm quân',force:{waves:1,shooters:1,skill:.7},lines:[
      ['Vy','Có người tới, có súng! Một tên đang gọi thêm quân. Hạ hết trước khi hắn gọi xong!']]},
    {kind:'go',save:true,cut:true,roll:['found',1],limit:[150,180],goal:'Chạy thoát toán lính',place:'hide',far:[60,74],within:4,force:{waves:1,shooters:1,skill:.7},lines:[
      ['Vy','Có người tới, có súng! Đông quá, đừng đánh. Chạy theo mũi tên, tôi mở cửa sau cho anh!']]},
    {kind:'go',timed:true,roll:['found',1],goal:'Chạy thoát toán lính',place:'hide-2',far:[60,74],within:4,force:{waves:1,shooters:1,skill:.7},lines:[
      ['Vy','Khoá này tôi không mở được! Sang cửa khác, cuối phố bên kia!']],
      wake:{goal:'Chặn chúng ở cửa, đừng để chúng thấy lối anh đi',force:{waves:1,shooters:1,skill:.72,size:3},lines:[['Vy','Cửa mở rồi, nhưng chúng bám sát quá! Hạ mấy tên này đã, không thì chúng theo vào tận trong!']]}},
    {kind:'talk',cut:true,roll:['found',1],lines:[['Cắt','Cô mở cửa đúng lúc đấy.'],['Cắt','Cắt đuôi được rồi. Chúng lên súng giống hệt tôi. Cùng một thầy dạy.'],...SIX]},
    {kind:'talk',roll:['found',0],lines:[['Cắt','Cô báo đúng lúc đấy.'],['Cắt','Số bảy hai gạch. Cô biết người đó à?'],...SIX]},

    {kind:'go',save:true,patrol:2,goal:'Lấy bộ đàm, dò sóng của chúng',place:'case',prop:'case',far:[58,74],gift:{kind:'grenade',id:'first'},lines:[
      ['Vy','Chúng đánh rơi súng thì nhặt mà dùng. Để ý đạn, giờ viên nào cũng quý.'],
      ['Vy','Có thùng lựu đạn gần anh. Bấm G để cầm, giữ chuột trái để nhắm, thả ra để ném.'],
      ['Vy','Chúng còn để lại một bộ đàm. Quanh đó có hai tốp đi tuần, nấp cho qua hoặc hạ cả tốp.']]},
    {kind:'solve',save:true,timed:true,riddle:'radio',level:1,limit:[150,180],goal:'Lấy bộ đàm, dò sóng của chúng',place:'case',force:{waves:1,size:3,shooters:1,skill:.7},facts:{radio:'heard'},
      stake:{name:'Sóng của chúng',won:'Bạn biết sớm quân tới từ đâu, và bớt được một tốp tuần.',lost:'Chúng đổi sóng: bạn bị phục kích trên đường, thêm một tốp tuần.',later:'chương 2, 3'},lines:[
      ['Vy','Chúng quay lại tìm bộ đàm kìa! Hạ chúng trước, rồi hãy dò sóng.'],
      ['Vy','Chúng đổi sóng liên tục. Chỉnh núm cho khớp sóng mẫu rồi ghi lại các con số.']],
      fail:{facts:{radio:'lost'},lines:[['Vy','Chúng đổi mã mất rồi! Tôi chỉ nghe được nửa câu. Chúng sẽ đề phòng hơn đấy.']]}},
    {kind:'talk',lines:[
      ['Giọng lạ','Các tổ chú ý. Chim về tổ trước khi trời tối. Nhắc lại, chim về tổ.'],
      ['Cắt','Câu đó của một người đã chết. Trong tổ tôi ai cũng thuộc.'],
      ['Vy','Chúng nói tới hai chỗ: ba người dân sắp bị chở đi, và một xe thùng Hoàn Cầu nổ lốp. Cùng lúc!']]},
    {kind:'choose',id:'first',save:true,quiet:'family-early',goal:'Chọn nơi tới trước',options:[
      {id:'family',title:'Cứu gia đình',text:'Ba người dân sắp bị chở đi. Người được cứu sẽ nhớ ơn bạn.'},
      {id:'truck',title:'Chặn xe thùng',text:'Trong xe có giấy tờ của Hoàn Cầu. Bằng chứng này về sau rất đáng giá.'}]},

    // Those who were not overheard are more on their guard.
    {kind:'clear',save:true,when:{first:'family',radio:'heard'},captors:3,limit:[150,180],goal:'Cứu gia đình trước khi xe tới',place:'family',indoors:true,wake:VAN,lines:[
      ['Vy','Họ bị nhốt trong nhà khoá cửa. Tên mũ xanh dương canh ngoài giữ chìa, hạ hắn. Xe sắp tới đón rồi!'],
      ['Vy','Gần cửa có thùng TNT. Phá cửa thì nhanh, nhưng cả bọn đều nghe. Ngắm kỹ, đừng bắn trúng họ.']]},
    {kind:'clear',save:true,when:{first:'family',radio:'lost'},captors:4,limit:[160,190],goal:'Cứu gia đình trước khi xe tới',place:'family',indoors:true,wake:VAN,lines:[
      ['Vy','Chúng gọi thêm người canh, xe sắp tới! Cửa nhà nhốt họ khoá, tên mũ xanh dương canh ngoài giữ chìa.'],
      ['Vy','Chúng ở cả trong lẫn ngoài. Ngắm kỹ, đừng bắn trúng họ.']]},
    {kind:'use',save:true,when:{first:'family'},goal:'Cởi trói cho gia đình',place:'family',time:3,within:3.2,facts:{family:'saved'},lines:[
      ['Người mẹ','Chúng tôi không chịu đi. Có ai ho, có ai ngất đâu mà khí độc.'],
      ['Người mẹ','Anh tôi có chiếc thuyền ở bến. Lúc nào cần, cứ nói tên tôi.']]},
    {kind:'talk',when:{first:'family'},lines:[['Vy','Xe thùng chạy mất rồi. Nhưng ba người còn sống. Tôi chọn giống anh.'],...UT]},
    {kind:'clear',save:true,when:{first:'truck',radio:'heard'},captors:3,limit:[150,180],goal:'Chiếm xe thùng trước khi thay xong lốp',place:'truck',prop:'cargo',far:[56,72],wake:LORRY,lines:[
      ['Vy','Ba tên đang thay lốp. Xong là chúng chạy, nhanh lên!']]},
    {kind:'clear',save:true,when:{first:'truck',radio:'lost'},captors:4,limit:[160,190],goal:'Chiếm xe thùng trước khi thay xong lốp',place:'truck',prop:'cargo',far:[56,72],wake:LORRY,lines:[
      ['Vy','Chúng gọi thêm người, nhiều tên giữ xe hơn. Thay lốp xong là chúng chạy, nhanh lên!']]},
    {kind:'use',save:true,when:{first:'truck'},goal:'Lấy giấy tờ trong thùng',place:'truck',time:4,within:4,facts:{proof:'+1',family:'lost'},lines:[
      ['Cắt','Thùng rỗng. Phiếu ghi: "Đặt quanh trạm đo, đợi lệnh". Khí độc là chúng tự dựng lên.']]},
    {kind:'talk',when:{first:'truck'},lines:[['Vy','Đó là bằng chứng đầu tiên. Còn ba người kia... tôi đang gọi, chưa ai trả lời.'],...UT]},

    {kind:'fight',save:true,goal:'Hạ toán trưởng, cả toán sẽ rối loạn',gift:{kind:'grenade',id:'ring'},force:{waves:1,size:5,shooters:2,skill:.75,roles:['captain','rush']},lines:[
      ['Vy','Lại một toán nữa! Tên mũ xanh dương là toán trưởng. Hạ hắn trước thì bọn còn lại hoảng loạn.']]},
    {kind:'go',save:true,patrol:2,goal:'Bật cột phát sóng',place:'fuse',prop:'breaker',far:[58,74],lines:[
      ['Vy','Có người gọi cầu cứu, sóng rất yếu... Là Lâm, người viết số bảy, sáng nào cũng gọi tôi!'],
      ['Vy','Gần đây có cột phát, bật lên là bắt được cả câu. Nhưng cột mất điện, tìm hộp điện trước đã.']],
      // What there is of home, before anyone of it is met.
      hush:true,at:[[.2,['Cắt','Ở nhà, mũ ai nấy treo sau cửa. Có cái lúc nào cũng đầy vụn bánh mì.']],[.22,['Cắt','Cả bọn này một thầy dạy, lớn lên dưới một mái nhà.',{many:'yes'}]]]},
    {kind:'use',timed:true,goal:'Bật cột phát sóng',place:'fuse',time:4,lines:[['Cắt','Ở nhà, ai về sau cùng thì tắt đèn. Lần này chắc là tôi.'],['Vy','Vậy tôi để đèn cho anh.']]},
    {kind:'clear',save:true,timed:true,patrol:1,captors:3,goal:'Bật cột phát sóng',place:'mast',prop:'mast',far:[58,74],gift:{kind:'rocket',id:'mast',by:'mast'},lines:[
      ['Vy','Có điện rồi. Vài tên đang giữ chân cột, hạ chúng đi. Cạnh đó có thùng tên lửa của chúng.']]},
    {kind:'use',save:true,timed:true,goal:'Bật cột phát sóng',place:'mast',time:5,lines:[
      ['Lâm','...số đo là giả! Bản gốc tôi giữ, ở khu Venice... họ gõ cửa nhà bên rồi... họ tới...']]},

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
    {kind:'talk',cut:true,lines:[
      ['Vy','Tờ tin tôi đọc hôm đó do Lâm viết, theo lệnh trên. Lâm chết thì không ai chứng minh được gì.'],
      ['Cắt','Venice cách đây bao xa?'],
      ['Vy','Đủ xa để chúng tới chỗ Lâm trước anh. Chạy đi. Sáu giờ sáng mai tôi muốn nghe máy reo.']]}
  ]
}
// Bound till they are cut loose, low while there is shooting, and then gone.
one.locks[0].from = one.beats.findIndex(b => b.kind === 'choose')
const freed = one.beats.findIndex(b => b.kind === 'use' && b.place === 'family')
for (const f of [one.friend,...one.friends]) Object.assign(f,{hide:one.beats.map((_,k) => k).filter(k => k <= freed),gone:freed+2,bound:freed})
