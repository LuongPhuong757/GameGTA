// Chapter 3, "Bến du thuyền": Lâm's boat never came through. The marina from
// which it was stopped: its stores taken, the boatmen freed, the ammunition
// and the supply ship blown up, and away over the river by speedboat. See
// one.js and two.js for how a chapter is written; marina.js for the ground.
// `breaks`: what TNT brings down; a beat of kind 'break' lasts till `what` of
// it is gone. One of kind 'clear': till those who stand guard at its place
// (`captors`, ../patrol.js) are down. `limit`: so many seconds for it and for
// those after it that are `timed`. `friends`: more who wait at a place.
import {BREAKS,PORT,WORKS,quay} from './marina.js'

export const three = {
  title:'Bến du thuyền', number:3, left:'Còn 52 giờ', next:'Chương 4: Cuốn sổ', post:'m', base:PORT, from:[48,-1850], knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, friend:{place:'boatmen',yaw:.3,seed:33}, friends:[{place:'boatmen',yaw:-.5,seed:47,dx:1.5,dz:.4}],
  beats:[
    {kind:'talk',lines:[
      ['Vy','Cắt, tin xấu. Thuyền chở Lâm bị chặn giữa sông.'],
      ['Vy','Tôi nhảy xuống nước nên thoát được. Lâm thì không.'],
      ['Cắt','Anh ấy còn sống không?'],
      ['Vy','Tôi không biết. Chúng kéo chiếc thuyền về Bến du thuyền, ngay trước mặt anh.']]},
    {kind:'go',save:true,patrol:1,goal:'Vào Bến du thuyền',place:'entry',on:quay(74,-1904),within:8,lines:[
      ['Vy','Chúng cho người đi tuần theo tốp ở lối vào. Nấp cho họ đi qua, hoặc hạ cả tốp.'],
      ['Cắt','Bến này giờ là của chúng à?'],
      ['Vy','Ừ. Đạn cho cả thành phố đều lên bờ ở đây.']]},
    // From the gate they would have him under fire as he gets up.
    {kind:'post',save:true,back:{position:[60,-19.1,-1858],yaw:0,pitch:0},goal:'Chiếm Kho cảng',post:'m',gift:{kind:'grenade',id:'port'},lines:[
      ['Vy','Kho cảng có hai cụm lính. Người có dấu sao giữ thẻ mở máy của cảng.'],
      ['Cắt','Lại thẻ. Chúng làm gì cũng theo một bài.']],
      at:[[1,['Vy','Tôi vào được máy của cảng rồi. Có hai người lái thuyền bị giữ ở đầu kia bến!']]]},
    {kind:'clear',save:true,captors:3,goal:'Hạ bọn canh hai người lái thuyền',place:'boatmen',on:quay(-1,-1950),lines:[
      ['Vy','Họ ở quảng trường phía tây, giữa mấy bồn cọ. Có ba tên canh.'],
      ['Cắt','Tôi vòng ra sau lưng chúng.']]},
    {kind:'use',save:true,goal:'Cởi trói cho họ',place:'boatmen',time:4,within:3.2,lines:[
      ['Người lái thuyền','Người trên chiếc thuyền đó còn sống! Chúng đẩy anh ấy lên xe, chạy về phía núi.'],
      ['Cắt','Lâm còn sống.'],
      ['Vy','Chúng cần anh ấy sống, chừng nào chưa tìm ra cuốn sổ. Ta phải lấy nó trước.']]},
    {kind:'fight',save:true,goal:'Chặn toán lính từ đường lớn',force:{waves:2,shooters:2,skill:.84},lines:[
      ['Vy','Chúng thấy mất liên lạc rồi. Hai toán đang kéo tới!']]},
    {kind:'break',save:true,goal:'Phá kho đạn của cảng',place:'ammo',what:'ammo',on:quay(147,-1981.4),gift:{kind:'tnt',id:'port-t'},lines:[
      ['Người lái thuyền','Kho đạn của chúng ở sân phía đông, sát mép nước. Có dấu vàng.'],
      ['Vy','Trong thùng gần anh có TNT. Tới sát kho, bấm 7 để đặt, rồi chạy. Anh có năm giây.'],
      ['Cắt','Năm giây là nhiều.']]},
    {kind:'fight',save:true,goal:'Giữ bến cảng',gift:{kind:'grenade',id:'port-g'},force:{waves:1,shooters:2,skill:.86},lines:[
      ['Vy','Cả thành phố nghe thấy tiếng đó. Một toán nữa, ngay sau lưng anh!'],
      ['Vy','Nếu bị kẹp giữa sân trống, bấm 8 để dựng tấm khiên trước mặt.']]},
    {kind:'break',save:true,limit:210,goal:'Đánh chìm tàu tiếp tế',place:'ship',what:'ship',on:quay(38,-1990.4),gift:{kind:'tnt',id:'port-s'},lines:[
      ['Vy','Tàu tiếp tế đang nổ máy! Nó đi được thì mọi chốt lại đầy đạn. Đặt TNT ở mép bến, cạnh thân tàu.'],
      ['Cắt','Bao lâu nữa nó rời bến?'],
      ['Vy','Ba phút rưỡi.']]},
    {kind:'fight',save:true,goal:'Hạ toán cuối trên bến',gift:{kind:'rocket',id:'port-r'},force:{waves:2,shooters:2,skill:.86},lines:[
      ['Cắt','Nó chìm rồi.'],
      ['Vy','Chúng cũng thấy. Chúng khóa đường bộ, và đang ra bến tìm anh.']]},
    {kind:'break',save:true,goal:'Phá cổng cầu tàu',place:'pier',what:'pier',on:quay(78,-1988.4),gift:{kind:'tnt',id:'port-p'},lines:[
      ['Vy','Đường bộ hết rồi, còn đường sông. Ca nô neo ở cầu tàu, nhưng cổng bị hàn kín.'],
      ['Cắt','Tôi còn TNT.']]},
    {kind:'go',save:true,goal:'Lấy ca nô, chạy ra giữa sông',place:'river',on:quay(10,-2190,-22),within:32,lines:[
      ['Người lái thuyền','Lấy chiếc nào cũng được, chìa vẫn cắm sẵn. Đi nhanh đi!']]},
    {kind:'go',goal:'Cập bờ phía tây',place:'beach',on:quay(-195,-1950),within:22,lines:[
      ['Vy','Đừng dừng lại giữa sông, trên bờ có người ngắm. Vòng về bãi cát phía tây.'],
      ['Cắt','Cô bơi qua đoạn sông này trong đêm à?'],
      ['Vy','Tôi có hai lựa chọn, và một cái là ở lại.']]},
    {kind:'talk',cut:true,lines:[
      ['Vy','Kyoto nằm sau Chốt B. Cuốn sổ trước, rồi tới Lâm.'],
      ['Cắt','Tôi hứa với anh ấy là đi được.'],
      ['Vy','Vậy thì giữ lời. Nhưng phải có cuốn sổ, nếu không cứu ra cũng chẳng ai tin anh ấy.']]}
  ]
}
// They sit bound till someone cuts them loose.
const freed = three.beats.findIndex(b => b.kind === 'use')
for (const f of [three.friend,...three.friends]) f.hide = three.beats.flatMap((b,k) => k <= freed || b.kind === 'fight' ? [k] : [])
