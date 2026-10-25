export type PartnerActor={userId:string};
export type SubmissionState='DRAFT'|'SUBMITTED'|'IN_REVIEW'|'NEEDS_CHANGES'|'READY_FOR_ELI'|'APPROVED'|'REJECTED'|'WITHDRAWN';
export type SubmissionAction='SAVE'|'SUBMIT'|'START_REVIEW'|'REQUEST_CHANGES'|'READY_FOR_ELI'|'APPROVE'|'REJECT'|'WITHDRAW';
export type PartnerPermission='OWNER'|'STAFF'|'ELI'|'READER';
export type ApplicationResult={id:string;partnerId:string;state:SubmissionState;version:number;currentRevisionId:string};
