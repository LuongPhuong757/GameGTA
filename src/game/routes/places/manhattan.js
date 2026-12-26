import {FAR_PLACES} from '../../../island/clearings.js'

// The names on Manhattan's big map, in the island's frame (metres; x up the
// avenues, z toward the East River, the Empire State Building's centre at
// the origin). Each row is [name, x, z, kind, rank]; rank 1 shows on the
// whole island, 2 and 3 as the map comes closer (plot.js).
//
// Where each comes from (test/atlas.test.mjs checks them against the data):
// - a landmark the island builds stands at its own entry's point
//   (src/island/landmarks), the bridges and the statue at the points their
//   modules place them (src/island/water);
// - a park at the middle of its outline in the island's land file
//   (data/island, the city's parks data);
// - a neighbourhood, a square or a river at its published longitude and
//   latitude, taken into the frame by tools/island/project.mjs.
const far = !FAR_PLACES ? [] : [
  // Ha Long Bay (src/island/halong), and past it.
  ['Vịnh Hạ Long',7900,100,'water',1],
  ['Bến tàu Hạ Long',6460,62,'sight',2],
  ['Làng chài Cửa Vạn',7560,-300,'sight',2],
  ['Hang Sửng Sốt',8420,-900,'sight',2],
  ['Đảo Ti Tốp',8150,640,'sight',2],
  ['Hòn Trống Mái',7080,-690,'sight',2],
  ['Hòn Đỉnh Hương',7760,1180,'sight',2],
  ['Cổng Đá',6960,240,'sight',3],
  ['Hồ Hallstatt',10780,-1010,'water',1],
  ['Hallstatt',10911,-1016,'sight',1],
  ['Nhà thờ bên hồ',10910,-970,'sight',2],
  ['Đài ngắm Hallstatt',11120,-930,'sight',3],
  ['Biển Santorini',10800,1280,'water',1],
  ['Santorini',11155,1290,'sight',1],
  ['Cối xay gió Santorini',11060,960,'sight',2],
  ['Cảng Ammoudi',11020,1390,'sight',2]
]

export const places = [
  // The neighbourhoods, south to north.
  ['Financial District',-4932,479,'area',1],
  ['Battery Park City',-4812,-244,'area',2],
  ['Tribeca',-4061,35,'area',2],
  ['Chinatown',-3635,920,'area',2],
  ['SoHo',-3070,221,'area',1],
  ['Lower East Side',-3263,1776,'area',2],
  ['Greenwich Village',-2138,-458,'area',1],
  ['East Village',-2084,1269,'area',2],
  ['Chelsea',-831,-1055,'area',1],
  ['Gramercy',-1083,715,'area',2],
  ['Murray Hill',355,769,'area',2],
  ['Midtown',696,-221,'area',1],
  ['Upper West Side',4167,-1311,'area',1],
  ['Upper East Side',3633,798,'area',1],
  // The water round the island.
  ['Hudson River',3862,-2550,'water',1],
  ['Hudson River',-700,-2560,'water',3],
  ['East River',261,1951,'water',1],
  ['Upper Bay',-7492,-135,'water',1],
  // The beaches and the harbour on the Hudson (src/coast/shore/layout.js).
  ['Bãi biển Phía Tây',-195,-1950,'sight',2],
  ['Bến du thuyền',62,-1986,'sight',2],
  ['Bãi Đá Cuội',-2240,-1168,'sight',3],
  ['Bãi Hoàng Hôn',2480,-1950,'sight',3],
  // The parks.
  ['Central Park',4134,-341,'park',1],
  ['Riverside Park',5600,-1880,'park',2],
  ['Battery Park',-5647,223,'park',2],
  ['Carl Schurz Park',4319,1683,'park',3],
  ['Bryant Park',602,-66,'park',3],
  ['Madison Square Park',-700,169,'park',3],
  ['Union Square',-1412,325,'park',3],
  ['Washington Square Park',-2193,65,'park',3],
  ['Tompkins Square Park',-1975,1478,'park',3],
  ['City Hall Park',-4300,404,'park',3],
  ...far,
  // The way over the harbour to the statue (src/island/water/passage.js).
  ['Đường khinh khí cầu',-5906,-3,'sight',2],
  // The coral island in the Hudson's mouth (src/coast/isle/layout.js).
  ['Đảo San Hô',-3890,-1575,'sight',1],
  // Places from elsewhere in the city's own blocks (src/island/sights).
  ['Tháp Eiffel',-556,1277,'sight',1],
  ['Venice',-1233,1400,'sight',1],
  ['Quảng trường San Marco',-1225,1566,'sight',3],
  ['Kyoto',-589,-808,'sight',1],
  ['Chùa Vàng',-728,-983,'sight',3],
  ['Làng Thụy Sĩ',4110,-344,'sight',1],
  ['Lâu đài Chillon',4490,-300,'sight',2],
  ['Hồ Thụy Sĩ',4650,-300,'water',3],
  // The great sights.
  ['Empire State Building',1,4,'sight',2],
  ['Times Square',890,-495,'sight',2],
  ['One World Trade Center',-4567,-126,'sight',2],
  ['Statue of Liberty',-8157,-1167,'sight',2],
  ['Brooklyn Bridge',-4563,1426,'sight',2],
  ['Manhattan Bridge',-4182,1824,'sight',2],
  ['Williamsburg Bridge',-2837,2855,'sight',2],
  ['Queensboro Bridge',2096,1593,'sight',2],
  ['Chrysler Building',732,595,'sight',2],
  ['Grand Central',818,396,'sight',2],
  ['Rockefeller Center',1318,-70,'sight',2],
  ['Hudson Yards',-60,-1460,'sight',2],
  // And closer in.
  ['Flatiron Building',-825,190,'sight',3],
  ['The High Line',-343,-1381,'sight',3],
  ['Woolworth Building',-4423,261,'sight',3],
  ['Wall Street',-5012,452,'sight',3],
  ['432 Park Avenue',1845,334,'sight',3],
  ['Herald Square',47,-247,'sight',3],
  ['Columbus Circle',2065,-775,'sight',3]
]

// The bridges over the East River, as their modules lay them: from one end
// of the deck to the other, [x0, z0, x1, z1, width, kind].
export const ways = [
  [-4346,726,-4766,2080,26,'deck'],
  [-3528,986,-4641,2412,37,'deck'],
  [-2999,1648,-2741,3575,30,'deck'],
  [2102,997,2085,2655,28,'deck']
]
