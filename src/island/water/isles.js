// The harbour's islands and those in the East River that the island's own
// outline leaves out: Governors, Liberty, Ellis and Roosevelt,
// from the same shoreline data (simplified to 2.5 m), as land at street
// height on a stone quay, with lawns where they are parks, lamps along
// their edges and ground to land on.
import {ShapeUtils,Vector2} from 'three'
import {Batch,Solids,Strokes,STREET,WATER,amber} from './kit.js'

export const ISLES = {
  governors:[-6624.8,666.1,-6596.7,780.4,-6579.3,775.6,-6580.2,770.8,-6573.6,769.1,-6568.9,787.1,-6575.1,789.2,-6577,783.9,-6594.8,788.5,-6593.7,792.7,-6574.6,795,-6574.3,791,-6568.3,791.2,-6570.7,810.5,-6575.7,809.3,-6574.9,803.5,-6591.6,801.5,-6572.1,881,-6608.7,977.1,-6552.2,1036,-6549.6,1032.6,-6528.5,1032.7,-6518.1,1037,-6506.2,1049.1,-6504.7,1072.8,-6520.2,1091,-6548.4,1091.8,-6565.1,1072.2,-6564.9,1052.1,-6559.4,1044,-6609.1,991.9,-6614.6,990.1,-6620.6,1001.1,-6613.8,1004,-6628.6,1038.6,-6634.9,1047.2,-6639,1045.9,-6644.2,1075,-6647.9,1078.7,-6638.5,1080.8,-6641.1,1083.5,-6610.9,1113.7,-6614.6,1117.3,-6650.3,1081.1,-6665.7,1096.3,-6652.7,1122.3,-6658.4,1125.2,-6645,1152.6,-6650.3,1155.3,-6663.6,1127.3,-6687.2,1138.9,-6683.1,1148.8,-6685.9,1153.3,-6679.5,1157.7,-6695.8,1165.8,-6698.3,1160.5,-6717.2,1162,-6720.2,1155.1,-6838.1,1212.9,-6982.7,1209.6,-7002.9,1196.7,-7140.2,1131.3,-7179.8,1040.5,-7265.7,991.2,-7293.9,1039,-7293.9,1045.7,-7222.2,1150.5,-7230.4,1155.8,-7305.8,1049.7,-7305.9,1039.4,-7300.8,1037.3,-7271.8,987.7,-7564.4,818.9,-7593.3,867.3,-7531.5,905.4,-7535.6,913.5,-7667.4,836.3,-7663,828.4,-7598.6,863.4,-7570.3,815.5,-7707.1,733.8,-7718.3,751.8,-7713.6,740.6,-7717.3,738.1,-7724.8,747.7,-7719.6,731.3,-7715,729,-7736.9,716.2,-7775.6,782.1,-7896.1,759.5,-7893.6,744.7,-7784.1,764,-7751,708,-7782,688.8,-7810.4,665.2,-7843.6,618.5,-7862.6,568.5,-7874.6,514.6,-7874.8,495.1,-7863.1,452.4,-7846.9,415.7,-7814.1,374.1,-7788.5,355,-7764.7,343.7,-7717.2,335.1,-6893.4,480.7,-6794.4,459.7,-6769.1,457.6,-6756.3,463.6,-6742,480.2,-6720.8,521.3],
  liberty:[-8040.5,-1171.6,-8073.9,-1117.2,-8007.2,-1079.7,-8002.3,-1087.1,-7995.7,-1083,-8008.3,-1061.6,-8015.1,-1066,-8010.6,-1073.8,-8077.3,-1111.7,-8122.6,-1091.3,-8169,-1077.8,-8200.5,-1092.6,-8223.7,-1119.4,-8232.3,-1153.2,-8222.1,-1302.8,-8182.8,-1375.4,-8243.6,-1406.9,-8224.4,-1442,-8212,-1434.9,-8223,-1413.9,-8176.2,-1387.7,-8153.2,-1430.2,-8145.1,-1426,-8127.3,-1436.3,-8113.2,-1455.3,-8096.9,-1458.4,-8086.1,-1451.3,-8042.4,-1389.7,-8037.2,-1371.2,-8032.8,-1246.2],
  ellis:[-6839.6,-1455.7,-6854,-1399.7,-6846.8,-1396.9,-6898.5,-1207,-6943.9,-1219.2,-7014.4,-1192.9,-7045.8,-1250.1,-7084.4,-1261.5,-7024,-1478.6,-7082.5,-1495.1,-7148,-1281.7,-7340.9,-1343.9,-7270.8,-1577,-7155.3,-1547.2,-7146.6,-1577.2,-6925.2,-1519.3,-6934.8,-1485.2],
  roosevelt:[3796.3,2136.2,3680.9,2098.3,3536.5,2085.7,3358.8,2085.1,3095.4,2059,2658.5,2029.7,2554.4,2000.3,2414.8,1988.1,2391.6,1979.2,2354,1971.8,2301.4,1970.6,2282.2,1973.1,2256.8,1983.8,2195.8,1985.8,2103.1,1971.5,1869.1,1922.2,1861.8,1914.5,1614.9,1884.3,1491.7,1856.9,1415.1,1832.4,1375.7,1813.2,1367.2,1818.4,1298.6,1805.1,1210.3,1773.6,1145.1,1760,1134.1,1753.6,1131.5,1742.5,1108.3,1739.6,1111.6,1717.5,1133.1,1720.3,1143.2,1709.7,1155.4,1711.5,1214.3,1701.9,1290.1,1701,1378.9,1717,1509.1,1694.2,1590.9,1695.6,1591.4,1704,1648.2,1717.8,2068.4,1755.7,2097.8,1754,2381.6,1774.6,2421.4,1785.4,2423.5,1777.6,2459.3,1783.6,2456.5,1799.3,2580.4,1816.7,2678.6,1806.9,2793.4,1809.7,2820,1814.9,2937.3,1823.2,3029.3,1846.3,3033.6,1855.3,3261.1,1863.1,3438.8,1875.5,3547,1877.1,3552.9,1880,3560.3,1876.5,3562.2,1884.3,3566.8,1886.6,3604.7,1887,3605.3,1872.6,3618.5,1871.5,3618.2,1886.9,3622.2,1886.9,3628.8,1896.5,3665.9,1884.4,3743.4,1883.3,3748.5,1880.4,3801.5,1894.9,3827.3,1906.3,3927.8,1927.8,4022.3,1935.9,4073.2,1951.3,4130.8,1992.4,4156.7,2024.7,4193.2,2035.1,4237.6,2039,4242.6,2045.4,4243.6,2054.8,4238.1,2064.1,4204.1,2066.2,4174.5,2073.2,4117.5,2105.2,4063.9,2142.4,4016.2,2161.1,3996.2,2164.9,3920.2,2161.6,3859.9,2166.8,3843.8,2162],
}

const lawn = {color:0x3d5a2c,kind:'leaf'}, paving = {color:0x4a4554,kind:'asphalt',ao:.85}
const quay = {color:0x6d5a62,kind:'stone'}, coping = {color:0x9c8576,kind:'stone'}
export const PARKS = new Set(['governors','liberty'])

// The ring's points as [x, z] pairs.
const pairs = ring => { const out = []; for (let i = 0; i < ring.length; i += 2) out.push([ring[i],ring[i+1]]); return out }

// Inside test, even-odd.
export function inside(ring,x,z) {
  let c = false
  for (let i = 0, j = ring.length-2; i < ring.length; j = i, i += 2) {
    const xi = ring[i], zi = ring[i+1], xj = ring[j], zj = ring[j+1]
    if ((zi > z) !== (zj > z) && x < (xj-xi)*(z-zi)/(zj-zi)+xi) c = !c
  }
  return c
}

// Ground to stand on: strips across the island, each as long as the land
// under its middle line.
export function strips(ring,width=10) {
  let x0 = Infinity, x1 = -Infinity
  for (let i = 0; i < ring.length; i += 2) { x0 = Math.min(x0,ring[i]); x1 = Math.max(x1,ring[i]) }
  const out = []
  for (let x = x0+width/2; x < x1; x += width) {
    const cuts = []
    for (let i = 0, j = ring.length-2; i < ring.length; j = i, i += 2) {
      const xi = ring[i], zi = ring[i+1], xj = ring[j], zj = ring[j+1]
      if ((xi > x) !== (xj > x)) cuts.push(zi+(x-xi)/(xj-xi)*(zj-zi))
    }
    cuts.sort((a,b) => a-b)
    for (let k = 0; k+1 < cuts.length; k += 2) if (cuts[k+1]-cuts[k] > 1) out.push([x,cuts[k],cuts[k+1]])
  }
  return out
}

export function isles() {
  const near = new Batch(), far = new Batch(), solids = new Solids(), strokes = new Strokes()
  for (const [name,ring] of Object.entries(ISLES)) {
    const pts = pairs(ring)
    const top = PARKS.has(name) ? lawn : paving
    const tris = ShapeUtils.triangulateShape(pts.map(([x,z]) => new Vector2(x,z)),[])
    for (const [a,b,c] of tris) {
      // Facing up.
      const [p,q,r] = [pts[a],pts[b],pts[c]]
      const cross = (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
      const tri = cross < 0 ? [p,q,r] : [p,r,q]
      near.tri(...tri.map(([x,z]) => [x,STREET,z]),top)
    }
    // The quay round it, the coping on top, and a lamp every 30 m or so.
    let run = 0
    for (let i = 0; i < pts.length; i++) {
      const [ax,az] = pts[i], [bx,bz] = pts[(i+1)%pts.length]
      const len = Math.hypot(bx-ax,bz-az)
      near.quad([bx,WATER-1,bz],[ax,WATER-1,az],[ax,STREET,az],[bx,STREET,bz],quay)
      near.quad([bx,STREET,bz],[ax,STREET,az],[ax,STREET+.5,az],[bx,STREET+.5,bz],coping)
      for (let t = (30-run)/len; t < 1; t += 30/len) strokes.bulb([ax+(bx-ax)*t,STREET+4.2,az+(bz-az)*t],.3,amber,.8)
      run = (run+len)%30
    }
    for (const [x,z0,z1] of strips(ring)) solids.plain(x,(STREET+WATER-1)/2,(z0+z1)/2,10.2,STREET-WATER+1,z1-z0,{tag:'pier'})
  }
  // Always drawn whole: low, flat and cheap.
  return {name:'Harbour islands',near,far,solids:solids.list,strokes:strokes.list,centre:[-7000,0,0],reach:1e6,land:Object.values(ISLES).map(ring => [ring])}
}
