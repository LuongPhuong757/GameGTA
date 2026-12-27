// Chapter 8, "Thành phố tối": Khôi has the city's power cut. The squad goes
// through the dark past men with torches, finds Vy's signal again, takes the
// power from the enemy's headquarters too and storms it in the dark (see
// one.js to three.js for how a chapter is written, dark.js for the ground,
// ../blackout.js for `power`). `sets`: what a beat puts on record.
import {BREAKS,JAMMER,LEVERS,MANNED,WORKS} from './dark.js'

export const eight = {
  title:'Thành phố tối', number:8, left:'Còn 9 giờ', next:'Chương 9: Tổng hành dinh', post:'d', from:[-150,-40], dark:true, knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, manned:MANNED, power:{post:'d',cut:'dien-d',back:'may-phat',from:3},
  beats:[
    {kind:'talk',lines:[
      ['Cắt','Vy, tôi ra khỏi phòng thu rồi. Trả lời đi.'],
      ['Cắt','Vy?'],
      ['Khôi','Cô ấy không nói chuyện được. Nhưng cô ấy vẫn nghe cậu.'],
      ['Khôi','Chúc ngủ ngon, Cắt.']]},
    {kind:'go',save:true,patrol:1,size:5,goal:'Lẻn vào công viên phía tây',place:'cong-vien',on:[-212,-52],within:6,lines:[
      ['Cắt','Ông ta cắt điện cả thành phố rồi. Chúng đi từng tốp, soi đèn pin.'],
      ['Cắt','Trong tối, chúng chỉ thấy chỗ vệt đèn rọi tới. Tránh vệt sáng, đi khom, đừng chạy.']]},
    {kind:'break',save:true,captors:4,shields:1,goal:'Phá xe phá sóng',what:JAMMER.id,place:'xe-song',on:[JAMMER.x,JAMMER.z],gift:{kind:'tnt',id:'eight-t'},lines:[
      ['Cắt','Một chiếc xe ăng-ten giữa công viên. Nó át hết mọi làn sóng.'],
      ['Cắt','Vì thế tôi không nghe được Vy. Một khối TNT là đủ.']]},
    {kind:'go',save:true,patrol:1,size:5,shields:1,goal:'Tìm trạm điện của Đại bản doanh',place:'tram',on:[-292,-106],within:8,lines:[
      ['Cắt','Vy. Nếu cô nghe thấy, gõ hai tiếng.'],
      ['Vy','(Cộc. Cộc.)'],
      ['Cắt','Phía tây. Đại bản doanh. Cả thành phố tối, chỉ chỗ đó còn sáng.'],
      ['Khôi','Cứ tới. Tôi để đèn cho cậu.'],
      ['Cắt','Đèn của ông ta phải lấy điện từ đâu đó.']]},
    {kind:'clear',save:true,captors:4,shields:1,goal:'Hạ lính gác trạm điện',place:'dien',on:LEVERS,lines:[
      ['Cắt','Đây rồi. Năm tên. Chúng quay lưng vào trạm mà nhìn ra.']]},
    {kind:'use',save:true,goal:'Cắt điện Đại bản doanh',place:'dien',prop:'breaker',time:5,sets:'dien-d',lines:[
      ['Cắt','Bốn cần gạt. Kéo xuống hết.']]},
    {kind:'fight',save:true,cut:true,goal:'Chặn toán lính tới sửa điện',gift:{kind:'grenade',id:'five'},force:{waves:2,size:5,shields:1,shooters:3,skill:.98},lines:[
      ['Khôi','Cậu tắt đèn của tôi. Khá lắm. Đúng bài tôi dạy.'],
      ['Cắt','Ông dạy tôi một điều nữa: trong tối, ai bật đèn người đó thành bia.']]},
    {kind:'post',save:true,goal:'Chiếm Đại bản doanh',post:'d',gift:{kind:'rocket',id:'five-r'},lines:[
      ['Cắt','Bốn lớp sân, mỗi sân bốn lính, sân nào cũng tối. Tôi thấy đèn của chúng trước khi chúng thấy tôi.'],
      ['Cắt','Chỉ huy ở sân trong cùng. Lấy thẻ của hắn, rồi giữ chân cờ cho tới khi chúng thôi phản công.']],
      at:[[.5,['Khôi','Lấy được thẻ là phần dễ. Giờ giữ lấy nó đi.']]]},
    {kind:'use',save:true,goal:'Bật máy phát của Đại bản doanh',post:'d',spot:[-1.6,-10],place:'radio',prop:'mast',time:8,sets:'may-phat',gift:{kind:'grenade',id:'five-g'},lines:[
      ['Cắt','Máy của cô ấy ở đây. Còn ấm. Nhưng phải có điện mới nghe được.'],
      ['Cắt','Bật máy phát thì đèn cũng sáng. Chúng sẽ thấy tôi.']],
      at:[[.55,['Vy','...Cắt... tháp... họ đưa tôi tới tháp Eiffel...']],[.9,['Cắt','Tôi nghe rồi. Lâm để lại cho tôi thẻ phòng máy trên đó. Giữ máy.']]]},
    {kind:'hold',save:true,goal:'Giữ liên lạc với Vy',place:'radio',within:17,force:{waves:3,size:5,shields:1,shooters:3,skill:1.0},
      at:[[.4,['Vy','Họ cần cột phát trên tháp. Chín giờ nữa, thành phố là của họ.']],[.8,['Vy','Đừng tới một mình... Có người...']]]},
    {kind:'talk',cut:true,lines:[
      ['Khôi','Cậu vẫn giữ cửa đúng như tôi dạy.'],
      ['Cắt','Vậy ông biết tôi sẽ tới.']]}
  ]
}
