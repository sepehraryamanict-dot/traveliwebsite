'use client';
import {DestinationMap} from './destination-map';
import type {DestinationMarker} from '../../modules/destinations/infrastructure/published';
import type {PublicMapConfig} from '../../modules/destinations/map-config';
export function DestinationLocation({marker,config}:{marker:DestinationMarker;config:PublicMapConfig}){return <DestinationMap markers={[marker]} selectedId={marker.id} onSelect={()=>{}} config={config}/>;}
