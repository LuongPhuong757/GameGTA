// The signboards over Saigon's shops: what each street sells, in the
// painters' and printers' usual colours. No real business is named. The
// sheet is painted once on the page; the tiles only lay it out.
const COLS = 4, ROWS = 24, INSET = .004
export const CELLS = {
  count:COLS*ROWS,
  // The corners of a cell as ../build.js Layer.quad wants them for a face
  // drawn left to right: bottom left, bottom right, top right, top left.
  uv(k) {
    const c = k%COLS, r = Math.floor(k/COLS)%ROWS
    const a = c/COLS+INSET, b = (c+1)/COLS-INSET, t = 1-(r+INSET*COLS)/ROWS, d = 1-(r+1-INSET*COLS)/ROWS
    return [a,d,b,d,b,t,a,t]
  }
}
export const words = [
  ['PHỞ BÒ','Tái · Nạm · Gầu'],['CƠM TẤM','Sườn · Bì · Chả'],['BÁNH MÌ','Thịt · Trứng · Pate'],['CÀ PHÊ','Sữa đá · Bạc xỉu'],['HỦ TIẾU','Nam Vang · Mì'],['BÚN BÒ HUẾ','Giò · Chả cua'],
  ['TRÀ SỮA','Trân châu đường đen'],['TẠP HÓA','Nước ngọt · Bánh kẹo'],['NHÀ THUỐC','Bán thuốc theo toa'],['TIỆM VÀNG','Vàng · Bạc · Đá quý'],['SỬA XE','Vá ép · Thay nhớt'],['RỬA XE','Hút bụi · Đánh bóng'],
  ['KHÁCH SẠN','Phòng máy lạnh'],['NHÀ NGHỈ','Theo giờ · Qua đêm'],['KARAOKE','Phòng gia đình'],['HỚT TÓC','Nam · Trẻ em'],['SALON TÓC','Uốn · Nhuộm · Duỗi'],['ÁO DÀI','May đo lấy liền'],
  ['ĐIỆN THOẠI','Mua bán · Sửa chữa'],['PHOTOCOPY','In màu · Ép nhựa'],['NHA KHOA','Niềng răng · Tẩy trắng'],['MẮT KÍNH','Đo mắt miễn phí'],['GIÀY DÉP','Nam · Nữ · Trẻ em'],['THỜI TRANG','Quần áo nam nữ'],
  ['HOA TƯƠI','Giao tận nơi'],['TRÁI CÂY','Sạch · Tươi mỗi ngày'],['BÚN CHẢ','Nem cua bể'],['LẨU DÊ','Nướng · Hấp'],['ỐC ĐÊM','Nghêu · Sò · Ốc'],['BIA HƠI','Mồi nhậu bình dân'],
  ['SINH TỐ','Nước ép · Rau má'],['CHÈ','Ba màu · Khúc bạch'],['BÁNH CUỐN','Nóng · Chả lụa'],['BÁNH XÈO','Miền Tây'],['GỎI CUỐN','Tôm thịt · Bì cuốn'],['CHÁO LÒNG','Dồi · Lòng non'],
  ['VẬT LIỆU XÂY DỰNG','Xi măng · Sắt thép'],['ĐIỆN NƯỚC','Lắp đặt · Sửa chữa'],['NỘI THẤT','Bàn ghế · Tủ giường'],['VĂN PHÒNG PHẨM','Sách vở · Quà tặng'],['NHÀ SÁCH','Truyện · Giáo khoa'],['INTERNET','Máy mới · Mạng nhanh'],
  ['GIẶT ỦI','Lấy liền trong ngày'],['CHO THUÊ NHÀ','Liên hệ chủ nhà'],['KIM KHÍ','Đinh · Ốc · Bu lông'],['ĐỒ CHƠI','Trẻ em'],['MỸ PHẨM','Chính hãng'],['XE ĐẠP','Mua bán · Trả góp']
]
const colours = [['#c8202c','#fff3c4'],['#1f5fa8','#ffffff'],['#f4c21f','#b3151f'],['#12804a','#fff6cf'],['#fdf6e6','#c8202c'],['#e4572e','#fff7dd'],['#5a2a82','#ffe27a'],['#0e7c86','#ffffff'],['#ffffff','#17407c'],['#a3172b','#ffd54a'],['#23252e','#ffb629'],['#f58fb0','#5a1030']]

export function sheet(low = false) {
  const W = low ? 1024 : 2048, H = low ? 1536 : 3072, w = W/COLS, h = H/ROWS
  const canvas = Object.assign(document.createElement('canvas'),{width:W,height:H}), c = canvas.getContext('2d')
  const face = "'Barlow Condensed','Arial Narrow',Arial,sans-serif"
  c.textAlign = 'center'; c.textBaseline = 'middle'
  for (let k = 0; k < CELLS.count; k++) {
    const x = k%COLS*w, y = Math.floor(k/COLS)*h, [name,more] = words[k%words.length], [ground,ink] = colours[(k*7+Math.floor(k/words.length)*5)%colours.length]
    c.save()
    c.beginPath(); c.rect(x,y,w,h); c.clip()
    c.fillStyle = ground; c.fillRect(x,y,w,h)
    // A band, a frame or a printed corner, as the shop liked it.
    c.fillStyle = ink
    if (k%4 === 0) c.fillRect(x,y+h*.76,w,h*.24)
    else if (k%4 === 1) { c.globalAlpha = .9; c.lineWidth = h*.05; c.strokeStyle = ink; c.strokeRect(x+h*.08,y+h*.08,w-h*.16,h*.84); c.globalAlpha = 1 }
    else if (k%4 === 2) { c.globalAlpha = .22; c.beginPath(); c.moveTo(x,y+h); c.lineTo(x+w*.3,y); c.lineTo(x,y); c.fill(); c.globalAlpha = 1 }
    const fit = (text,size,weight,top,colour) => {
      c.font = weight+' '+size+'px '+face
      const long = c.measureText(text).width, most = w*.86
      c.save(); c.translate(x+w/2,y+h*top); c.scale(Math.min(1.25,most/long),1); c.fillStyle = colour; c.fillText(text,0,0); c.restore()
    }
    fit(name,h*.56,'800',.42,ink)
    const narrow = 'Số '+(3+k*37%290)+' · '+more
    fit(narrow,h*.17,'700',k%4 === 0 ? .885 : .81,k%4 === 0 ? ground : ink)
    // Sun and rain.
    const fade = c.createLinearGradient(0,y,0,y+h)
    fade.addColorStop(0,'#fff6d828'); fade.addColorStop(1,'#3a1c3a30')
    c.fillStyle = fade; c.fillRect(x,y,w,h)
    c.restore()
  }
  return canvas
}
