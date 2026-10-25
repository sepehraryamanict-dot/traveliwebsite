import {db} from '../../../lib/db';
import {PartnerEvidenceRepository} from './attachments';
import {PartnerAssessments} from './assessments';
// Deliberately no unsafe public-directory fallback or invented sample address.
export const partnerEvidence=()=>new PartnerEvidenceRepository(db,{eliUserId:process.env.ELI_APPROVER_USER_ID});
export const partnerAssessments=()=>new PartnerAssessments(db,{eliUserId:process.env.ELI_APPROVER_USER_ID});
