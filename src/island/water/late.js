// The pieces of the harbour whose full models come as the player nears
// them (../approach.js): the bridges up the river, the statue, the places past the bay and those in the city. Each is
// drawn in full only within its reach, and as its far blocks beyond. By
// name, as the harbour names them.
import {manhattanBridge,williamsburg} from './steel.js'
import {queensboro} from './queensboro.js'
import {liberty} from './liberty.js'
import {hallstatt} from '../abroad/hallstatt.js'
import {santorini} from '../abroad/santorini.js'
import {eiffel} from '../sights/eiffel.js'
import {venice} from '../sights/venice.js'
import {kyoto} from '../sights/kyoto.js'
import {swiss} from '../sights/swiss.js'
import {houses} from '../../coast/isle/houses.js'
import {westBeach,harbourside,pebbleCove,sunsetBeach} from '../../coast/shore/index.js'

export const LATE = {
  'Manhattan Bridge':manhattanBridge,
  'Williamsburg Bridge':williamsburg,
  'Queensboro Bridge':queensboro,
  'Statue of Liberty':liberty,
  'Hallstatt':hallstatt,
  'Santorini':santorini,
  'Eiffel Tower':eiffel,
  'Venice':venice,
  'Kyoto':kyoto,
  'Switzerland':swiss,
  'Coral island':houses,
  'West Beach':westBeach,
  'Marina':harbourside,
  'Pebble Cove':pebbleCove,
  'Sunset Beach':sunsetBeach
}

// The full model of one of them, as the harbour builds it at the start.
export const crossing = ({piece}) => LATE[piece]().near.geometry()
