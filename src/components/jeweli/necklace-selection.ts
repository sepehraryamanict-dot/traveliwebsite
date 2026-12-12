export const shirtColors = [
  {id:'black',label:'مشکی',swatch:'#222326',image:'/images/jeweli/model-black-v2.png'},
  {id:'grey',label:'طوسی',swatch:'#a4a4a2',image:'/images/jeweli/model-grey-v2.png'},
  {id:'white',label:'سفید',swatch:'#f8f8f6',image:'/images/jeweli/model-white-v2.png'},
] as const;
export type ShirtColor = typeof shirtColors[number]['id'];
export type NecklaceSample = {id:string;title:string;description:string;image:string;demo:true};
// Deliberately separate from Product: sample IDs cannot become cart or checkout IDs.
// Replace these entries with each approved real necklace's preview asset later.
export const necklaceSamples:readonly NecklaceSample[] = [
 {id:'turquoise',title:'فرم فیروزه',description:'فرم ارگانیک و رنگی از طبیعت؛ نمونهٔ نمایشی.',image:'/images/jeweli/sample-turquoise-v1.png',demo:true},
 {id:'pearl',title:'برگ و مروارید',description:'فرم لطیف برگ با مروارید؛ نمونهٔ نمایشی.',image:'/images/jeweli/sample-pearl-v1.png',demo:true},
 {id:'sun',title:'آفتاب',description:'فرم گرم و نامنظم خورشید؛ نمونهٔ نمایشی.',image:'/images/jeweli/sample-sun-v1.png',demo:true},
];
export type NecklaceSelection = {shirt:ShirtColor;necklaceId:string|null};
export const initialNecklaceSelection:NecklaceSelection = {shirt:'black',necklaceId:'turquoise'};
export type NecklaceSelectionAction = {type:'shirt';color:string}|{type:'necklace';id:string|null};
export function selectNecklacePreview(state:NecklaceSelection,action:NecklaceSelectionAction):NecklaceSelection {
 if(action.type==='shirt')return shirtColors.some(color=>color.id===action.color)?{...state,shirt:action.color as ShirtColor}:state;
 return action.id===null||necklaceSamples.some(sample=>sample.id===action.id)?{...state,necklaceId:action.id}:state;
}
