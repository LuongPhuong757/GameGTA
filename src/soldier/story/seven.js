// Chapter 7, "Đường máu": Vy has fallen silent. Down from the mountain and
// across the city by car against the clock, past what the enemy has put in
// the way, to the first tank there is, and to her studio. See one.js to
// three.js for how a chapter is written, avenue.js for the ground.
// `tanks`: ../tank.js; a beat of kind 'break' lasts till the tank is gone. `size`:
// how many are in a team of a beat's `patrol` or `sides` (../patrol.js).
import {BREAKS,FIRST,SECOND,SQUARE,TANK,WORKS,street} from './avenue.js'

export const seven = {
  title:'Đường máu', number:7, left:'Còn 17 giờ', next:'Chương 8: Thành phố tối', post:'q', base:SQUARE, start:{position:[3976,-19.05,101.4],yaw:Math.PI/2,pitch:-.02}, knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, tanks:[TANK],
  beats:[
    {kind:'talk',lines:[
      ['Cắt','Vy, tôi tới chân núi rồi. Trả lời đi.'],
      ['Cắt','Vy?'],
      ['Cắt','Phòng thu của cô ấy ở bờ tây, bốn cây số. Phải có xe.']]},
    {kind:'go',save:true,limit:95,sides:[[3690,101.2],[3400,101.2]],size:5,goal:'Lấy xe, chạy về phía phòng thu',place:'chan',on:street(FIRST.x+42,90),within:18,lines:[
      ['Cắt','Xe đậu kín lề đường. Lại gần một chiếc, bấm F.'],
      ['Khôi','Tất cả các chốt. Cậu ta đang xuống phố, một mình. Bắn vào xe.'],
      ['Cắt','Ông ta nói trên sóng của Vy.']]},
    {kind:'fight',save:true,cut:true,goal:'Phá chốt chặn đầu tiên',gift:{kind:'grenade',id:'seven'},force:{waves:2,size:5,shields:1,shooters:3,skill:.9},lines:[
      ['Cắt','Chúng chặn ngang đại lộ. Bỏ xe, nấp vào mấy chiếc đậu bên đường.']]},
    {kind:'go',save:true,limit:130,goal:'Vượt qua chốt chặn',place:'qua',on:street(FIRST.x-40,90),within:10,gift:{kind:'tnt',id:'seven-t'},lines:[
      ['Cắt','Khối bê tông có dấu vàng: TNT là xong. Không thì lái vòng qua phố bên.']]},
    {kind:'go',save:true,limit:95,sides:[[2880,101.2],[2540,101.2]],size:5,goal:'Chạy dọc Công viên Trung tâm',place:'goc',on:street(2236,90),within:18,lines:[
      ['Khôi','Mất chốt một. Trạm Công Viên, cậu ta đang tới chỗ các anh.'],
      ['Cắt','Ông ta thấy tôi suốt dọc đường. Trạm đó là con mắt của ông ta.']]},
    {kind:'post',save:true,cut:true,goal:'Chiếm Trạm Công Viên',post:'q',gift:{kind:'grenade',id:'seven-g'},lines:[
      ['Cắt','Hai tổ, mỗi tổ năm người. Ba máy liên lạc báo tin tôi cho cả thành phố.'],
      ['Cắt','Bắn nát ba cái máy, rồi cho kho đạn của chúng nổ.']],
      at:[[.5,['Khôi','Trạm Công Viên? ...Trạm Công Viên, trả lời.']],[1,['Cắt','Giờ thì ông ta mù rồi. Đi.']]]},
    {kind:'go',save:true,limit:95,sides:[[1830,99.6]],size:5,goal:'Lái xe về phía tây',place:'chan2',on:street(SECOND.x+34,88),within:16,lines:[
      ['Cắt','Vy, tôi vẫn nói đây, phòng khi cô nghe được.'],
      ['Cắt','Cô bảo tôi sẽ đi một mình. Cô nói đúng. Tôi ghét điều đó.']]},
    {kind:'go',limit:120,patrol:1,size:5,goal:'Vượt chốt chặn thứ hai',place:'qua2',on:street(SECOND.x-36,86),within:10,gift:{kind:'tnt',id:'seven-t2'},lines:[
      ['Cắt','Lại bê tông. Chúng chỉ có một bài.']]},
    {kind:'go',save:true,limit:160,sides:[[1000,-212.6],[540,-212.6]],size:5,goal:'Chạy tới đại lộ phía bắc',place:'dailo',on:street(6,-226),within:14,lines:[
      ['Khôi','Cậu lái như hồi ở biên giới, Cắt. Nhanh, và không bao giờ nhìn hai bên.'],
      ['Khôi','Vậy tôi để một thứ ở giữa đường. Cho cậu dễ thấy.']]},
    {kind:'break',save:true,cut:true,goal:'Phá hủy xe tăng',what:'xe-7',gift:{kind:'rocket',id:'seven-r'},lines:[
      ['Cắt','Xe tăng. Giữa thành phố.'],
      ['Cắt','Tia đỏ là nó đang ngắm. Hai giây thôi: nấp sau tường đất, hoặc chạy ra khỏi vòng.'],
      ['Cắt','Ba quả tên lửa. Đi từ chỗ nấp này sang chỗ nấp kia.']]},
    {kind:'fight',save:true,goal:'Hạ toán lính đi theo xe tăng',gift:{kind:'grenade',id:'seven-w'},force:{waves:2,size:5,shields:1,shooters:3,skill:.94},lines:[
      ['Khôi','Cả một chiếc xe tăng. Được. Bộ binh, vào đi.']]},
    {kind:'go',save:true,limit:140,goal:'Tới phòng thu của Vy',place:'phong',on:street(-131,-19,-19.07),within:5,lines:[
      ['Cắt','Xưởng may bỏ hoang, cách đây hai dãy phố. Cô ấy giấu phòng thu ở cuối xưởng.'],
      ['Cắt','Khóa cửa đi, Vy. Tôi tới rồi.']]},
    {kind:'use',save:true,cut:true,goal:'Nghe đoạn băng cuối của Vy',place:'bang',prop:'case',on:street(-147.8,-23.9,-19.07),within:3,time:7,lines:[
      ['Cắt','Cửa sau bị phá. Ghế đổ. Không có ai.'],
      ['Cắt','Máy còn ấm. Băng vẫn quay.']],
      at:[[.3,['Vy (băng ghi)','Nếu ai nghe được: tôi là Vy. Cuốn sổ là thật. Đừng tin bản tin ngày mai.']],[.7,['Vy (băng ghi)','Cắt, họ lên cầu thang rồi. Anh đừng chạy nhanh quá...']]]},
    {kind:'fight',save:true,goal:'Thoát khỏi phòng thu',gift:{kind:'grenade',id:'seven-e'},force:{waves:2,size:5,shields:1,shooters:3,skill:.96},lines:[
      ['Cắt','Chúng để cái máy lại làm mồi. Cả phố đang kéo tới.']]},
    {kind:'talk',cut:true,lines:[
      ['Khôi','Phòng thu đẹp đấy. Cô ấy tự tay dán giấy tiêu âm.'],
      ['Cắt','Cô ấy đâu?'],
      ['Khôi','Ở nơi cả nước sẽ nghe được cô ấy. Cậu chạy nhanh lắm, Cắt. Chỉ chậm mười phút.'],
      ['Khôi','Đêm nay tôi tắt đèn thành phố. Để xem không có cô ấy, cậu đi bằng gì.']]}
  ]
}
