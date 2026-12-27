// Chapter 1, "Thành phố trống": plain data for the director (director.js).
// A line is [who, what]. `place` names a spot found when it is first needed;
// `prop` is what stands there (props.js). `save`: a beat to come back to.
// `gift`: a box put out for it (ordnance/), near the squad or `by` a place;
// from the first of its kind on, men shot down leave that kind too.
export const one = {
  title:'Thành phố trống', number:1, left:'Còn 72 giờ', next:'Chương 2: Nước đứng', post:'t',
  friend:{place:'family',yaw:.4,seed:52}, friends:[{place:'family',yaw:-.6,seed:29,dx:1.4,dz:.3},{place:'family',yaw:1,seed:64,dx:-1.3,dz:.5}],
  beats:[
    {kind:'talk',lines:[
      ['Vy','Có ai nghe không? Tám triệu người đi hết rồi, mà tôi vẫn thấy anh đứng đó.'],
      ['Cắt','Tắt máy đi. Ở đây có khí độc.'],
      ['Vy','Tôi mở cửa sổ hai ngày nay rồi. Khí nào?']]},
    {kind:'go',save:true,goal:'Tới trạm đo không khí',place:'meter',prop:'meter',far:[48,72],lines:[
      ['Vy','Gần anh có một trạm đo của Hoàn Cầu. Tới xem nó ghi gì.'],
      ['Cắt','Xe đón tôi bị phục kích, mất hết đồ. Tôi chỉ còn khẩu súng lục. Cô biết ai làm không?'],
      ['Vy','Không. Nhưng họ vẫn đang đi quanh đây.']]},
    {kind:'use',goal:'Đọc trạm đo',place:'meter',time:4,lines:[['Cắt','Đang đọc số.']]},
    {kind:'fight',save:true,cut:true,goal:'Hạ toán lính',force:{waves:1,shooters:1,skill:0.7},lines:[
      ['Cắt','Số không. Không khí sạch hoàn toàn.'],
      ['Vy','Vậy họ đuổi cả thành phố đi vì cái gì? Khoan, có người tới. Có súng!']]},
    {kind:'go',save:true,patrol:1,goal:'Tìm bộ đàm của bọn lính',place:'case',prop:'case',far:[48,72],gift:{kind:'grenade',id:'first'},lines:[
      ['Vy','Anh còn đó không? Nói gì đi.'],
      ['Cắt','Còn. Chúng lên súng giống hệt tôi. Cùng một thầy dạy.'],
      ['Vy','Chúng đánh rơi súng đấy, nhặt mà dùng. Để ý đạn, giờ viên nào cũng quý.'],
      ['Vy','Có thùng lựu đạn gần anh. Bấm G để cầm, giữ chuột trái để nhắm, thả ra để ném. Đừng đứng gần.'],
      ['Vy','Chúng còn để lại một thùng máy. Tôi nghe được sóng của nó.'],
      ['Vy','Có một tốp đi tuần quanh đó. Nấp cho chúng đi qua, hoặc hạ cả tốp.']]},
    {kind:'use',goal:'Nghe bộ đàm',place:'case',time:7,lines:[
      ['Giọng lạ','Các tổ chú ý. Chim về tổ trước khi trời tối. Nhắc lại, chim về tổ.'],
      ['Cắt','Câu đó... chỉ một người từng dùng. Người đó chết rồi.']]},
    {kind:'clear',save:true,captors:3,goal:'Giải cứu gia đình bị bắt',place:'family',far:[46,70],lines:[
      ['Vy','Chờ đã. Trên sóng đó chúng nói tới "ba người còn sót". Có một gia đình chưa đi!'],
      ['Cắt','Ở đâu?'],
      ['Vy','Gần thôi. Ba tên đang canh họ. Tới từ sau lưng thì chúng không kịp trở tay.']]},
    {kind:'use',save:true,goal:'Cởi trói cho gia đình',place:'family',time:4,within:3.2,lines:[
      ['Người mẹ','Chúng tôi không chịu đi. Có ai ho, có ai ngất đâu mà khí độc.'],
      ['Người mẹ','Đêm nào chúng cũng chở thùng từ sông vào. Thùng đó in chữ Hoàn Cầu.'],
      ['Vy','Đó là bằng chứng đầu tiên của ta. Bảo họ xuống ga tàu điện, tôi giữ cửa cho.']]},
    {kind:'fight',save:true,goal:'Phá vòng vây',gift:{kind:'grenade',id:'ring'},force:{waves:1,shooters:2,skill:0.75},lines:[
      ['Vy','Họ dò ra cái máy rồi! Lại một toán nữa, tìm chỗ nấp đi!']]},
    {kind:'post',save:true,goal:'Chiếm Trạm gác',post:'t',lines:[
      ['Vy','Có một cột phát sóng, nhưng chúng khóa nó từ trạm gác trên đại lộ phía đông nam.'],
      ['Cắt','Khóa bằng gì?'],
      ['Vy','Thẻ của chỉ huy trạm. Hạ người có dấu sao, nhặt thẻ, rồi quẹt vào bảng điều khiển sau lều.']],
      at:[[.5,['Cắt','Có thẻ rồi. Cũng loại thẻ tổ tôi từng đeo.']],[1,['Vy','Cột phát mở khóa rồi!']]]},
    {kind:'go',save:true,patrol:1,goal:'Tới cột phát sóng',place:'mast',prop:'mast',far:[50,74],gift:{kind:'rocket',id:'mast',by:'mast'},lines:[
      ['Vy','Có người vừa gọi cầu cứu, sóng rất yếu. Người đó xưng là kỹ sư Lâm.'],
      ['Vy','Bật cột phát lên, tôi sẽ bắt được cả câu. Cạnh đó có thùng tên lửa của chúng.']]},
    {kind:'hold',save:true,goal:'Giữ cột phát sóng',place:'mast',within:15,gift:{kind:'rocket',id:'mast',by:'mast'},force:{waves:1,shooters:2,skill:0.8},
      lines:[['Vy','Đang bắt sóng. Đứng gần cột, đừng để họ chiếm.']],
      at:[[.3,['Lâm','...số đo là giả... tôi đã sửa nó... tôi giữ bản gốc...']],
        [.6,['Lâm','...tôi ở khu Venice... làm ơn, họ đang gõ từng cửa...']],
        [.9,['Vy','Sắp xong rồi, cố thêm chút nữa!']]]},
    {kind:'talk',cut:true,lines:[
      ['Vy','Bắt được rồi! Lâm là người viết báo cáo khí độc. Nếu Lâm chết, không ai chứng minh được gì.'],
      ['Cắt','Venice cách đây bao xa?'],
      ['Vy','Đủ xa để họ tới trước anh. Chạy đi.']]}
  ]
}
// Bound till they are cut loose, low while there is shooting, and then gone.
const freed = one.beats.findIndex(b => b.kind === 'use' && b.place === 'family')
for (const f of [one.friend,...one.friends]) Object.assign(f,{hide:one.beats.map((_,k) => k).filter(k => k <= freed+1),gone:freed+2})
