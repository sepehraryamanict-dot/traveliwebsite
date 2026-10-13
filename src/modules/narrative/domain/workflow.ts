export const narrativeStates=['Draft','Internal Review','Media Review','SEO Review','Published','Archived'] as const;
export type NarrativeState=typeof narrativeStates[number];
const allowed:Record<NarrativeState,readonly NarrativeState[]>={Draft:['Internal Review'],'Internal Review':['Draft','Media Review'],'Media Review':['Draft','SEO Review'],'SEO Review':['Draft','Published'],Published:['Archived'],Archived:['Draft']};
export function narrativeTransition(current:NarrativeState,next:NarrativeState,roles:string[]):NarrativeState{
 if(!roles.includes('Admin')&&!roles.includes('Super Admin'))throw new Error('FORBIDDEN');
 if(!allowed[current]?.includes(next))throw new Error('INVALID_TRANSITION');
 return next;
}
export const narrativeStateLabels:Record<NarrativeState,string>={Draft:'پیش‌نویس','Internal Review':'بررسی داخلی','Media Review':'بررسی رسانه','SEO Review':'بررسی سئو',Published:'منتشرشده',Archived:'آرشیوشده'};
