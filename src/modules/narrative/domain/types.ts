export const narrativeKinds=['JOURNEY','EXPERIENCE'] as const;
export type NarrativeKind=typeof narrativeKinds[number];
export type NarrativeLink={kind:'product'|'gallery'|'news'|'tours';id:string};
export type NarrativeEditInput={editorial?:import('./editorial').NarrativeEditorial;destinationPlaceIds?:string[];locale:'fa';slug:string;title:string;body:string;journeyIds:string[];links:NarrativeLink[];coverMediaId?:string};
export type NarrativeInput=NarrativeEditInput&{kind:NarrativeKind};
export type NarrativeDocument=NarrativeInput&{id:string;state:import('./workflow').NarrativeState;version:number;publishedAt:Date|null;publishedSlug:string|null};
export type PublishedNarrative=NarrativeInput&{id:string;publishedAt:Date};
export const narrativeSlugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const narrativeListPaths:Record<NarrativeKind,string>={JOURNEY:'/fa/journeys',EXPERIENCE:'/fa/experiences'};
export function narrativePath(kind:string,slug:string):string|null{
 if(!narrativeKinds.includes(kind as NarrativeKind)||slug.length>120||!narrativeSlugPattern.test(slug))return null;
 return `${narrativeListPaths[kind as NarrativeKind]}/${slug}`;
}
