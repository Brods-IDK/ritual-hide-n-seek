// Every place there is, by its id. The maps of Survival Of The Fittest are only laid out when somebody asks for one.
import { ONI_LOBBY, PLACES as FIXED } from './onimaps.js';
import { LOBBY } from './maps.js';
import { SURV_LOBBY, survMap } from './survmaps.js';
export const PLACES = { ...FIXED, survlobby: SURV_LOBBY };
export const placeOf = (id) => PLACES[id] || survMap(id);
export const LOBBY_ID = { regular: 'lobby', oni: 'onilobby', survival: 'survlobby' };
export const lobbyOf = (mode) => ({ oni: ONI_LOBBY, survival: SURV_LOBBY })[mode] || LOBBY;
