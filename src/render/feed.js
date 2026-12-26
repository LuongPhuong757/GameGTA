// A big layered or 3D texture sent to the graphics card a piece a frame.
// Sent whole, tens of megabytes hold the page still for a tenth of a second
// and more. The storage is made first, empty; then each step sends so many
// rows; the smaller sizes are made once all of it has landed. Nothing should
// read the texture before `step` has said it is done.
export function feed(renderer,texture,{most = 3e6} = {}) {
  const gl = renderer.getContext(), {state,properties} = renderer, {source} = texture, {width,height,depth,data} = texture.image
  const target = texture.isData3DTexture ? gl.TEXTURE_3D : gl.TEXTURE_2D_ARRAY, line = width*4
  const rows = Math.max(1,Math.min(height,Math.floor(most/line)))
  let layer = 0, y = 0
  if (!properties.get(texture).__webglTexture) {
    source.dataReady = false
    texture.needsUpdate = true
    renderer.initTexture(texture)
  }
  // Whether all of it is there.
  return {get done() { return layer >= depth }, step() {
    if (layer >= depth) return true
    state.activeTexture(gl.TEXTURE0)
    state.bindTexture(target,properties.get(texture).__webglTexture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    // Whole layers together where more than one fits in a step, else rows of one.
    const deep = rows < height ? 1 : Math.max(1,Math.min(depth-layer,Math.floor(most/(line*height)))), tall = Math.min(rows,height-y)
    gl.texSubImage3D(target,0,0,y,layer,width,tall,deep,gl.RGBA,gl.UNSIGNED_BYTE,data,(layer*height+y)*line)
    y += tall
    if (y >= height) { y = 0; layer += deep }
    if (layer < depth) return false
    if (texture.generateMipmaps) gl.generateMipmap(target)
    return true
  }}
}
// Whether there is a card to send to: not in a test, nor before the page has one.
export const feeds = renderer => !!(renderer?.properties && renderer.state?.bindTexture && renderer.getContext)
