// The signs on the devices and on the sheets: each has a name that can be
// said over the radio, and a plain black shape, 24 by 24.
const SHAPES = {
  tròn:'<circle cx="12" cy="12" r="9"/>',
  vuông:'<path d="M4 4h16v16H4z"/>',
  'tam giác':'<path d="M12 3l10 18H2z"/>',
  thoi:'<path d="M12 1.5L20.500 12 12 22.500 3.500 12z"/>',
  sao:'<path d="M12 1.500l3.100 7 7.600.800-5.700 5.100 1.600 7.500L12 18l-6.600 3.900 1.600-7.500L1.300 9.300l7.600-.800z"/>',
  'chữ thập':'<path d="M8.500 2h7v6.500H22v7h-6.500V22h-7v-6.500H2v-7h6.500z"/>',
  trăng:'<path d="M16.500 2.500A10 10 0 1 0 21.500 17 9 9 0 0 1 16.500 2.500z"/>',
  tim:'<path d="M12 21.500C4 15.500 2 11.500 2 8a5.200 5.200 0 0 1 10-2 5.200 5.200 0 0 1 10 2c0 3.500-2 7.500-10 13.500z"/>',
  'mũi tên':'<path d="M12 2l9 10h-5.500v10h-7V12H3z"/>',
  'giọt nước':'<path d="M12 1.500c4 5.500 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7.500 7-13z"/>',
  'tia chớp':'<path d="M14 1L4 14h6.500L9 23l11-13.500h-7z"/>',
  'ngôi nhà':'<path d="M12 2l10.500 9.500H19V22h-5v-6h-4v6H5V11.500H1.500z"/>'
}
export const GLYPHS = Object.keys(SHAPES)
export const glyph = name => `<svg class="glyph" viewBox="0 0 24 24" role="img" aria-label="${name}">${SHAPES[name]}</svg>`
