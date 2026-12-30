// What is told to one who comes when the others are in the middle of it: at
// most four short lines, on a small card (squad/lobby.js). What the squad
// knew as this chapter began; the last thing settled since; what is to be
// done now; and who is in the squad. Only what the squad knows already, and
// nothing of what is still to come: a line stands under the fact by which it
// became known (saga.js), and where a fact is not there nothing is said of it.
// The same for one who comes back alone another day: he stands at the start of
// the chapter, so the news is the last that the chapter before it settled.
// Of the three who once belonged to the squad (rival.js) nothing is said here at
// all: what became of them is for the story to tell.
import {HA,LAM} from './saga.js'
import {goalOf,met} from './director.js'

export const LONG = 90
// By chapter, as it begins: the first whose `when` is so.
export const BEGUN = {
  1:[['Tám triệu người đã rời thành phố vì bản tin khí độc. Tổ ta đi sau cùng.']],
  2:[['Khí độc là giả. Lâm giữ số đo thật, và đang bị chúng giam ở khu Venice.']],
  3:[['Lâm đã mất. Số đo thật nằm trong một cuốn sổ giấu ở khu Kyoto.',HA],['Số đo thật nằm trong một cuốn sổ giấu ở khu Kyoto. Lâm lại bị bắt rồi.',LAM]],
  4:[['Hà bị chúng bắt. Phải lấy cuốn sổ ở khu Kyoto trước khi chúng đốt nó.',HA],['Lâm bị chúng bắt. Phải lấy cuốn sổ ở khu Kyoto trước khi chúng đốt nó.',LAM]],
  5:[['Chúng sắp bịt miệng hai kỹ sư từng đo cùng Lâm, đang giam trên đảo San Hô.']],
  6:[['Hà bị giam trong tòa lâu đài trên núi. Lệnh nào của chúng cũng gửi từ đó.',HA],['Lâm bị giam trong tòa lâu đài trên núi. Lệnh nào của chúng cũng gửi từ đó.',LAM]],
  7:[['Người đứng sau là thầy Khôi, thầy của cả tổ. Vy thì đã mất liên lạc.']],
  8:[['Thầy Khôi đang giữ Vy, và đã tắt đèn cả thành phố.']],
  9:[['Vy ở trên tháp Eiffel. Đường lên đó, và mọi lệnh Khôi đã ký, ở Tổng hành dinh.']],
  10:[['Khôi giữ Vy trên tháp Eiffel, dưới cột phát có bom. Đây là trận cuối.']]}
// What was settled, by the chapter it is settled in; the later ones matter
// more than those above them.
export const SETTLED = {
  1:[['Khí độc là giả: máy đo nào cũng ghi số không.',{radio:['heard','lost']}],
    ['Ba người dân bị chúng nhốt đã được cứu.',{family:'saved'}],
    ['Đã giữ được xe thùng và giấy tờ. Ba người dân thì bị chở đi mất.',{family:'lost'}]],
  2:[['Cổng kênh đã mở, thuyền vào đón được Lâm.',{canal:'open'}],
    ['Cổng kênh kẹt hẳn. Chỉ còn đường bộ để đưa Lâm đi.',{canal:'shut'}],
    ['Lâm đã mất. Số đo thật nằm trong một cuốn sổ ở khu Kyoto.',HA]],
  3:[['Bom cạnh sà lan đã gỡ, sáu người trên đó còn sống.',{barge:'saved'}],
    ['Sà lan đã nổ. Sáu người trên đó không còn ai.',{barge:'lost'}],
    ['Hai người lái thuyền đã được cứu. Tàu đạn của chúng thì đi thoát.',{boatmen:'saved'}],
    ['Tàu đạn của chúng đã chìm. Hai người lái thuyền thì không cứu kịp.',{arms:'sunk'}]],
  4:[['Đã có cuốn sổ ghi số đo thật.',{book:'read'}],
    ['Cuốn sổ bị đốt, chỉ còn nửa cuốn.',{book:'lost'}],
    ['Em trai Vy là lính bên kia, nhưng đã đứng về phía ta.',{brother:'friend'}],
    ['Em trai Vy là lính bên kia, ta đã trói cậu ấy lại.',{brother:'bound'}],
    ['Em trai Vy là lính bên kia. Cậu ấy mất rồi.',{brother:'dead'}]],
  5:[['Cả hai quả bom trên đảo đã gỡ xong.',{bombs:'clear'}],
    ['Bom trên đảo đã nổ. Người ghi số đo ngoài đó mất rồi.',{bombs:'lost'}],
    ['Chỉ kịp cứu một người: anh kỹ sư điện.',{engineer:'power'}],
    ['Chỉ kịp cứu một người: kỹ sư Hà.',{engineer:'radio',...LAM}],
    ['Chỉ kịp cứu một người: cô kỹ sư sóng.',{engineer:'radio',...HA}]],
  6:[['Đã mở được két, lấy được lệnh của chúng.',{safe:'open'}],
    ['Két khóa chết. Không lấy được lệnh của chúng.',{safe:'shut'}],
    ['Lâm đã được cứu, đang bị thương.',{...LAM,lam:'alive'}],
    ['Hà đã được cứu, đang bị thương.',{...HA,ha:'alive'}],
    ['Lâm không qua khỏi.',{...LAM,lam:'dead'}],
    ['Hà không qua khỏi.',{...HA,ha:'dead'}]],
  7:[['Đã giữ được cuộn băng Vy đọc số đo thật và tên người ký.',{tape:'kept'}],
    ['Cuộn băng của Vy bị xóa mất rồi.',{tape:'lost'}],
    ['Bảy người trên xe buýt đã được cứu.',{folk:'saved'}],
    ['Xe buýt bị đốt. Ba người không ra kịp.',{bus:'stay',folk:'lost'}],
    ['Đã chạy qua chiếc xe buýt nhốt bảy người. Xe bị đốt rồi.',{bus:'on',folk:'lost',tape:null}],
    ['Đã bỏ bảy người trên xe buýt để giữ cuộn băng của Vy.',{bus:'on',tape:'kept'}],
    ['Đã bỏ bảy người trên xe buýt, mà cuộn băng vẫn mất.',{bus:'on',tape:'lost'}]],
  8:[['Lưới điện đã nối lại, thành phố sáng đèn.',{grid:'lit'}],
    ['Lưới điện hỏng hẳn. Thành phố vẫn tối.',{grid:'dark'}],
    ['Đã đưa thầy Khôi cuốn sổ thật để đổi lấy Vy.',{deal:'real'}],
    ['Đã đưa thầy Khôi một cuốn sổ giả để đổi lấy Vy.',{deal:'fake'}],
    ['Thầy Khôi đòi đổi Vy lấy cuốn sổ. Ta không đổi.',{deal:'refused'}]],
  9:[['Đã lấy được tờ lệnh gài bom, còn nguyên.',{order:'got'}],
    ['Tờ lệnh gài bom cháy mất rồi.',{order:'lost'}],
    ['Đã để micro của Vy mở.',{mic:'on'}],
    ['Đã tắt micro của Vy.',{mic:'off'}]],
  10:[['Vy đã được cứu.',{vy:'free'}],
    ['Sóng phát đi mạnh, cả nước nghe được.',{signal:'strong'}],
    ['Cột phát hỏng một phần, sóng rất yếu.',{signal:'weak'}]]}

const short = text => text.length > LONG ? text.slice(0,LONG-1).trimEnd()+'…' : text
/* `now`: the director's; `beat`: the one they are at; `names`: all of the
   squad; `mine`: his own, who reads it; `back`: he was away for hours. */
export function recapOf(now, beat, {number, names = [], mine = null, back = false}) {
  const facts = now.facts ?? {}, so = l => met(l[1],facts)
  // The facts are kept from chapter to chapter: whose value was there before
  // is no news. The first line speaks of what was so then.
  const begun = (BEGUN[number] ?? []).find(so), fresh = l => so(l) && !(back && begun?.[0].startsWith(l[0].split('.')[0]))
  const news = (SETTLED[back ? number-1 : number] ?? []).filter(fresh).at(-1), others = names.filter(n => n !== mine)
  return [...back ? [news?.[0],begun?.[0]] : [begun?.[0],news?.[0]],beat?.goal && 'Việc bây giờ: '+goalOf(beat,now)+'.',others.length && 'Tổ của bạn: '+others.join(', ')+'.'].filter(Boolean).map(short)
}
