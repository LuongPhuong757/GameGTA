// Chapter 9, "Tổng hành dinh": one general headquarters with four small
// bases round it, to be taken in any order, or none of them. Each that falls
// weakens the headquarters (nine-scene.js); how a beat with several places
// open is written is told in director.js, the ground in headquarters.js.
// `about`: the streets its reinforcements come through (../camps.js).
// `outposts`: posts of the enemy's that may be taken or left. `tanks`:
// ../tank.js. The voice that helps is the soldier of chapter 4 who twice let
// him go: Vy's brother.
import {BREAKS,HQ,OUTPOSTS,TRACK,hq} from './headquarters.js'
import {scene} from './nine-scene.js'

const who = 'Em trai Vy'
export const nine = {
  title:'Tổng hành dinh', number:9, left:'Còn 4 giờ', next:'Chương 10: Tháp Eiffel', post:'h', base:HQ, outposts:OUTPOSTS, from:[-588,430], dark:true, knows:['grenade','rocket'],
  about:{x:-630,z:800,half:110,within:170}, breaks:BREAKS, glow:[-706,-8,822,.8], scene,
  tanks:[{id:'tank9',x:TRACK[1][0],z:TRACK[1][1],y:-19.2,yaw:Math.PI,path:TRACK,beats:[2,3],unless:'fuel'}],
  beats:[
    {kind:'talk',lines:[
      ['Khôi','Bốn giờ nữa, Cắt. Cậu vẫn còn đi tìm à?'],
      ['Cắt','Ông giấu cô ấy ở đâu?'],
      ['Khôi','Tờ lệnh nằm trên bàn, trong Tổng hành dinh của tôi. Vào mà đọc.'],
      ['Giọng lính','Đừng trả lời. Kênh này ông ta không nghe được. Tôi là người ở Chốt B, và ở Kyoto.'],
      ['Cắt','Em trai của Vy.'],
      [who,'Ba năm nay tôi gác cho họ. Tối nay thì không. Anh đưa chị tôi về, tôi chỉ đường cho anh.']]},
    {kind:'go',save:true,goal:'Tới rìa khu Tổng hành dinh',place:'edge',on:[-588,551,-19.2],within:9,gift:{kind:'rocket',id:'nine-r'},lines:[
      [who,'Tổng hành dinh sống nhờ bốn căn cứ quanh nó: xăng, radar, doanh trại và điện.'],
      [who,'Mất cái nào, nó yếu đi cái đó. Tôi ghim cả năm chỗ lên bản đồ cho anh, bấm M mà xem.']]},
    {kind:'post',save:true,goal:'Chiếm Tổng hành dinh',post:'h',gift:{kind:'tnt',id:'nine-t'},patrol:2,lines:[
      [who,'Kho xăng nuôi xe tăng. Radar dẫn bắn cho lính trên tháp canh.'],
      [who,'Doanh trại lo quân tiếp viện. Trạm điện giữ đèn và khóa cổng. Đánh cái nào trước cũng được.'],
      ['Cắt','Còn nếu tôi đi thẳng vào Tổng hành dinh?'],
      [who,'Cũng được. Nhưng anh sẽ gặp tất cả cùng một lúc.']],
      open:[
        {id:'fuel',lines:[
          [who,'Kho xăng xong rồi! Xe tăng của họ không còn giọt nào, nó nằm im trong xưởng.'],
          ['Khôi','Xe tăng chỉ để dọa người chưa được tôi dạy.']],
          after:['tank9',[[who,'Kho xăng xong rồi! Xe tăng cháy, xăng cũng hết: họ không còn gì để chạy nữa.']]]},
        {id:'radar',lines:[
          [who,'Radar tắt rồi. Lính bắn tỉa đang bị gọi xuống khỏi tháp, họ không còn thấy gì nữa.']]},
        {id:'barracks',lines:[
          [who,'Doanh trại im rồi. Tổng hành dinh có gọi cũng chẳng còn ai tới.'],
          ['Khôi','Những người đó theo tôi mười năm, Cắt.']]},
        {id:'power',lines:[
          [who,'Đèn Tổng hành dinh tắt hết rồi! Khóa điện nhả ra, cổng bên phía tây đang mở.']]}],
      count:[
        [['Khôi','Một. Tôi đếm hộ cậu.']],
        [['Khôi','Hai. Bẻ từng ngón tay trước, rồi mới tới cánh tay. Bài đó tôi dạy.']],
        [[who,'Còn đúng một căn cứ. Đánh nốt, hoặc vào luôn, tùy anh.']],
        [[who,'Cả bốn rồi. Trong đó giờ chỉ còn người, không còn gì khác giúp họ.'],['Khôi','Vậy thì vào đi. Tôi không có ở đó đâu.']]],
      near:{on:hq(0,-60).slice(0,2),within:112,lines:[['Cắt','Tôi thấy Tổng hành dinh rồi.']],each:{
        fuel:[[[who,'Nghe tiếng máy không? Xe tăng đi lại giữa sân trước. Nấp hai bên, dùng súng phóng.']]],
        radar:[[[who,'Ba tháp canh đều có lính bắn tỉa. Thấy tia đỏ thì nấp ngay.']],[[who,'Trên tháp không còn ai.']]],
        barracks:[[[who,'Đánh vào đây là Doanh trại cho quân tới ngay. Giữ sẵn một chỗ nấp quay về phía đông.']]],
        power:[[[who,'Cổng trong khóa điện. Mở ở bảng điều khiển cạnh cổng, hoặc đặt TNT.']],[[who,'Cổng trong và cổng bên đều mở. Tối thế này, phải lại gần họ mới thấy anh.']]]}},
      at:[[1,['Cắt','Tướng của chúng gục rồi. Tổng hành dinh là của ta.']]]},
    {kind:'break',save:true,unless:'fuel',goal:'Hạ xe tăng',what:'tank9',lines:[
      [who,'Xe tăng vẫn còn chạy ngoài sân trước! Không hạ nó thì không ra được.']]},
    {kind:'use',save:true,goal:'Đọc tờ lệnh trên bàn chỉ huy',place:'desk',prop:'case',on:hq(-2.6,8.2),time:7,lines:[
      ['Cắt','Lịch gác, bản đồ... và một tờ lệnh chuyển người.'],
      ['Cắt','"Phát thanh viên: đưa tới tháp Eiffel. Đọc bản tin cuối khi hết giờ."'],
      [who,'Vậy là chị tôi còn sống.']]},
    {kind:'fight',save:true,cut:true,goal:'Chặn toán lính từ ngoài phố quay về',gift:{kind:'grenade',id:'nine-g'},force:{waves:1,size:6,shooters:3,skill:1.1,shields:1},lines:[
      ['Khôi','Đọc xong rồi chứ? Giờ mọi toán còn lại trong phố đều quay về chỗ cậu.']]},
    {kind:'break',save:true,goal:'Phá cổng nam',place:'south',what:'south',on:hq(0,26.4),gift:{kind:'tnt',id:'nine-s'},lines:[
      [who,'Đường ra tháp ở phía nam, sau cổng sắt. Họ hàn kín nó từ tối qua.'],
      ['Cắt','Tôi còn TNT.']]},
    {kind:'go',save:true,goal:'Ra đường tới tháp Eiffel',place:'road',on:[-667,1000,-19.2],within:9,lines:[
      [who,'Đường tới tháp trống rồi. Kiếm một chiếc xe mà đi.']]},
    {kind:'talk',cut:true,lines:[
      ['Cắt','Tôi đang tới chỗ ngọn tháp. Đèn trên đỉnh còn sáng.'],
      [who,'Tôi không đi cùng được, ở đó ai cũng biết mặt tôi. Nói với chị ấy... thôi, để tôi tự nói.'],
      ['Khôi','Còn một giờ, Cắt. Tôi đợi dưới chân tháp.']]}
  ]
}
