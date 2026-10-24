import {parseCityPlaceIds} from '../domain/validation';
export function readCityForm(data:FormData){const entries=data.getAll('destinationPlaceIds');if(entries.length>1||entries.some(e=>typeof e!=='string'))throw new Error('INVALID_INPUT');return entries.length?parseCityPlaceIds(JSON.parse(String(entries[0]))):undefined;}
