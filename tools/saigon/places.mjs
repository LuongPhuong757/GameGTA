// What the open data does not say about Saigon, or says wrong: the heights
// of its known towers (metres), the ground nothing is built on beyond what
// is mapped, and the buildings the landmarks stand in for.
// [west, south, east, north] in degrees.
export const mapped = [
  [106.7085,10.7640,106.7372,10.7905], // Thủ Thiêm, across the river: mostly open ground still
  [106.7180,10.7880,106.7275,10.7990], // Vinhomes Central Park
  [106.7050,10.7788,106.7130,10.7885], // Ba Son and the old shipyard
  [106.6928,10.7755,106.6975,10.7795], // the Independence Palace's gardens
  [106.7035,10.7845,106.7095,10.7910]  // the zoo
]
// Lawns and squares kept open, no trees set out on them: a point in each
// (the palace's round lawn, the square before the City Hall).
export const open = [[-920,-651],[-309,-479]]
// Of those, the ones paved over: no grass laid either.
export const paved = [[-309,-479]]
// By the element's id.
export const heights = {
  804073951:262.5, 622296615:461.3, 402859385:206, 802125674:193, 802125677:40, 465297303:110,
  165491082:164.9, 187949830:75, 138674379:92, 1217481835:28, 801710792:26,
  341504305:22, 39514793:18, 801950766:21, 39514795:11, 39598493:26
}
// The landmarks drawn by hand (src/island/saigon): their buildings carry
// these numbers, and the tiles leave them out.
export const bins = {
  804073951:1, // Bitexco Financial Tower
  622296615:2, // Landmark 81
  39514795:3,  // Bến Thành market
  801950766:4, // Notre-Dame
  39514793:5,  // the Central Post Office
  341504305:6, // the City Hall
  801710792:7, // the Opera House
  402859385:8,   // Vietcombank Tower
  802125674:9,   // Saigon Centre
  802125677:10,  // its store
  165491082:11,  // Times Square
  1217481835:12, // Vincom Đồng Khởi
  39598493:13,   // the Independence Palace
  39598474:14,   // Rex
  39598465:15,   // Caravelle
  187895174:16,  // 42 Nguyễn Huệ
  193142038:17,  // Majestic
  193142034:18,  // Grand
  808022726:19,  // Nhà Rồng
  138674379:20   // Sunwah
}
// A kerb-to-kerb width by the road's class, and a lane's.
export const roads = {trunk:14,primary:12,secondary:11,tertiary:9,residential:7,unclassified:7,living_street:6,pedestrian:10,
  trunk_link:7,primary_link:7,secondary_link:7,tertiary_link:7,service:4.6}
