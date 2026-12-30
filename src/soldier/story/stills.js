// The pictures of the last passage (passage.js): two of those that were shown
// at the end of a chapter (coda.js, tools/film), once more and without a word.
import {fileOf} from './closing.js'

export const STILLS = {car:'car-a',shelf:'shelf-a'}
// Fetched as it is made: well before it is shown. One that cannot be had stays dark.
export const still = id => Object.assign(new Image(),{decoding:'async',alt:'',src:fileOf(STILLS[id])})
