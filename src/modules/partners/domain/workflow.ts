import type {SubmissionState,SubmissionAction} from './types';
const transitions:Partial<Record<SubmissionState,Partial<Record<SubmissionAction,SubmissionState>>>>={
 DRAFT:{SAVE:'DRAFT',SUBMIT:'SUBMITTED',WITHDRAW:'WITHDRAWN'},
 SUBMITTED:{START_REVIEW:'IN_REVIEW',WITHDRAW:'WITHDRAWN'},
 IN_REVIEW:{REQUEST_CHANGES:'NEEDS_CHANGES',READY_FOR_ELI:'READY_FOR_ELI',WITHDRAW:'WITHDRAWN'},
 NEEDS_CHANGES:{SAVE:'DRAFT',WITHDRAW:'WITHDRAWN'},
 READY_FOR_ELI:{APPROVE:'APPROVED',REJECT:'REJECTED',WITHDRAW:'WITHDRAWN'},
};
export function transitionSubmission(state:SubmissionState,action:SubmissionAction):SubmissionState {
 const next=transitions[state]?.[action];if(!next)throw new Error('INVALID_TRANSITION');return next;
}
