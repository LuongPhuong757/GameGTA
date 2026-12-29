// Those of the enemy who stand guard and have seen no one yet, for the maps:
// where the colonel's orders are in the squad's hands (`safe`, chapter 6) it is
// known where he has put them. Fainter than one who is seen; whoever is, is
// drawn by his post (../camps.js).
export const FAINT = .55
export const posted = men => men.filter(m => m.on && !m.dead && !m.safe && m.home && m.calm && !(m.known > 0)).map(m => ({kind:'foe',x:m.march.position.x,z:m.march.position.z,alpha:FAINT}))
