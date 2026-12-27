// Chapter 8, "Thành phố tối": the streets at night and the headquarters
// (see two.js). Nobody guides the squad now.
export const eight = {
  title:'Thành phố tối', number:8, left:'Còn 9 giờ', next:'Chương 9: Tổng hành dinh', post:'d', from:[-150,-40], dark:true, knows:['grenade','rocket'],
  beats:[
    {kind:'talk',lines:[
      ['Cắt','Vy, tôi xuống núi rồi. Trả lời đi.'],
      ['Cắt','Vy?'],
      ['Khôi','Cô ấy không nói chuyện được. Nhưng cô ấy vẫn nghe cậu.']]},
    {kind:'fight',save:true,goal:'Thoát khỏi ổ phục kích',gift:{kind:'grenade',id:'five'},force:{waves:3,shooters:3,skill:1.0},lines:[
      ['Cắt','Phục kích. Chúng chờ sẵn từ lâu rồi.']]},
    {kind:'fight',save:true,goal:'Chặn quân từ Đại bản doanh',post:'d',gift:{kind:'rocket',id:'five-r'},force:{waves:3,shooters:3,skill:1.05},lines:[
      ['Cắt','Sóng của Vy tắt ở phía tây. Đại bản doanh.'],
      ['Khôi','Cứ tới. Tôi để đèn cho cậu.']]},
    {kind:'post',save:true,goal:'Chiếm Đại bản doanh',post:'d',gift:{kind:'grenade',id:'five-g'},lines:[
      ['Cắt','Bốn lớp sân, năm cụm lính. Đi từng sân một.'],
      ['Cắt','Chỉ huy ở sân trong cùng. Lấy thẻ của hắn, rồi giữ chân cờ cho tới khi chúng thôi phản công.']],
      at:[[.5,['Khôi','Lấy được thẻ là phần dễ. Giờ giữ lấy nó đi.']]]},
    {kind:'use',save:true,goal:'Bật máy phát của Đại bản doanh',post:'d',spot:[-1.6,-10],place:'radio',prop:'mast',time:8,lines:[
      ['Cắt','Máy của cô ấy ở đây. Còn ấm.'],
      ['Vy','...Cắt... tháp... họ đưa tôi tới tháp Eiffel...'],
      ['Cắt','Tôi nghe rồi. Lâm để lại cho tôi thẻ phòng máy trên đó. Giữ máy.']]},
    {kind:'hold',save:true,goal:'Giữ liên lạc với Vy',place:'radio',within:17,force:{waves:3,shooters:3,skill:1.05},
      at:[[.4,['Vy','Họ cần cột phát trên tháp. Chín giờ nữa, thành phố là của họ.']],[.8,['Vy','Đừng tới một mình... Có người...']]]},
    {kind:'talk',cut:true,lines:[
      ['Khôi','Cậu vẫn giữ cửa đúng như tôi dạy.'],
      ['Cắt','Vậy ông biết tôi sẽ tới.']]}
  ]
}
