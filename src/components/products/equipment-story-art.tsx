export function EquipmentStoryArt({name,className,viewBox,preserveAspectRatio='xMidYMid meet',roundedFrame,softLeftEdge=false,cleanHair=false,assetVersion='v1'}:{name:'sleep'|'cooking'|'hydration'|'weather'|'packing';className:string;viewBox:string;preserveAspectRatio?:string;roundedFrame?:{top:number;bottom:number};softLeftEdge?:boolean;cleanHair?:boolean;assetVersion?:'v1'|'v2'}){
 const mask=`equipment-${name}-transparent-crop`;
 const hairVersion=name==='packing'?'v4':name==='hydration'?'v2':'v1';
 return <svg className={className} viewBox={viewBox} preserveAspectRatio={preserveAspectRatio} aria-hidden="true" focusable="false">
  <defs>
   {cleanHair&&<filter id={`${mask}-hair-clean`} filterUnits="userSpaceOnUse" x="0" y="0" width="2172" height="724" colorInterpolationFilters="sRGB">
    <feImage href={`/images/travel-shop/eli-${name}-hair-matte-${hairVersion}.svg`} x="0" y="0" width="2172" height="724" result="hair-alpha"/>
    <feFlood floodColor={name==='packing'?'#0b1922':name==='hydration'?'#091a23':'#0b1b25'} result="old-matte"/>
    <feComposite in="old-matte" in2="hair-alpha" operator="out" result="edge-spill"/>
    <feComposite in="SourceGraphic" in2="edge-spill" operator="arithmetic" k2="1" k3="-1"/>
   </filter>}
   <filter id={`${mask}-edge`} x="-1%" y="-1%" width="102%" height="102%"><feMorphology operator="erode" radius="1.2"/><feGaussianBlur stdDeviation=".4"/></filter>
   {softLeftEdge&&<>
    <filter id={`${mask}-left-smooth`} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="8"/></filter>
    <clipPath id={`${mask}-left-region`}><rect width="1100" height="724"/></clipPath>
    <clipPath id={`${mask}-right-region`}><rect x="1100" width="1072" height="724"/></clipPath>
   </>}
   <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="2172" height="724" style={{maskType:'alpha'}}>
    {softLeftEdge&&<g clipPath={`url(#${mask}-left-region)`}><image href={`/images/travel-shop/eli-${name}-card-crop-mask.svg`} width="2172" height="724" filter={`url(#${mask}-left-smooth)`}/></g>}
    <g clipPath={softLeftEdge?`url(#${mask}-right-region)`:undefined}><image href={`/images/travel-shop/eli-${name}-card-crop-mask.svg`} width="2172" height="724" filter={`url(#${mask}-edge)`}/></g>
    {cleanHair&&<image href={`/images/travel-shop/eli-${name}-hair-repair-${hairVersion}.svg`} width="2172" height="724"/>}
   </mask>
   {roundedFrame&&<clipPath id={`${mask}-corners`}><path d={`M0 0H2142V${roundedFrame.top}Q2164 ${roundedFrame.top} 2164 ${roundedFrame.top+22}V${roundedFrame.bottom-22}Q2164 ${roundedFrame.bottom} 2142 ${roundedFrame.bottom}H0Z`}/></clipPath>}
   {softLeftEdge&&<>
    <filter id={`${mask}-cloud-blur`} filterUnits="userSpaceOnUse" x="0" y="0" width="2172" height="724"><feGaussianBlur stdDeviation="32"/></filter>
    <mask id={`${mask}-cloud`} maskUnits="userSpaceOnUse" x="0" y="0" width="2172" height="724" style={{maskType:'alpha'}}>
     <path d="M1000 -50C950 70 1040 160 995 225C940 280 1005 330 915 390C900 425 815 415 795 460C770 510 725 485 710 540C700 580 730 600 685 675L2300 800L2300 -50Z" fill="white" filter={`url(#${mask}-cloud-blur)`}/>
    </mask>
   </>}
  </defs>
  <g mask={softLeftEdge?`url(#${mask}-cloud)`:undefined}><image href={`/images/travel-shop/eli-${name}-card-approved-${assetVersion}.webp`} width="2172" height="724" filter={cleanHair?`url(#${mask}-hair-clean)`:undefined} mask={`url(#${mask})`} clipPath={roundedFrame?`url(#${mask}-corners)`:undefined}/></g>
 </svg>;
}
