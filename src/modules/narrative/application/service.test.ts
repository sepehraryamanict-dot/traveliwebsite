import {expect,test,vi} from 'vitest';
import {NarrativeService} from './service';
import type {NarrativeRepository} from './repository';
import type {NarrativeDocument} from '../domain/types';
const admin={id:'admin',roles:['Admin']};
const row:NarrativeDocument={id:'id',kind:'JOURNEY',locale:'fa',slug:'story',title:'عنوان',body:'متن',journeyIds:[],links:[],state:'Draft',version:1,publishedAt:null,publishedSlug:null};
function fixture(){const repo={create:vi.fn().mockResolvedValue(row),get:vi.fn().mockResolvedValue(row),list:vi.fn(),mutate:vi.fn().mockResolvedValue({...row,state:'Internal Review',version:2})} satisfies NarrativeRepository;return {repo,service:new NarrativeService(repo)};}
test('narrative commands reject non-admins before any repository call',async()=>{
 const {repo,service}=fixture();const member={id:'member',roles:['Public']};
 await expect(service.create(member,row)).rejects.toThrow('FORBIDDEN');await expect(service.edit(member,'id',1,row)).rejects.toThrow('FORBIDDEN');await expect(service.move(member,'id',1,'Published')).rejects.toThrow('FORBIDDEN');
 expect(repo.create).not.toHaveBeenCalled();expect(repo.get).not.toHaveBeenCalled();expect(repo.mutate).not.toHaveBeenCalled();
});
test('review stages cannot be skipped and stale versions do not mutate',async()=>{
 const {repo,service}=fixture();await expect(service.move(admin,'id',1,'Published')).rejects.toThrow('INVALID_TRANSITION');await expect(service.move(admin,'id',2,'Internal Review')).rejects.toThrow('CONFLICT');expect(repo.mutate).not.toHaveBeenCalled();
 await service.move(admin,'id',1,'Internal Review');expect(repo.mutate).toHaveBeenCalledWith('admin','id',1,{kind:'move',next:'Internal Review'});
});
test('edits strip client identity and require positive integer versions',async()=>{
 const {repo,service}=fixture();const forged={...row,kind:'EXPERIENCE'};await service.edit(admin,'id',1,forged);expect(repo.mutate.mock.calls[0][3]).toMatchObject({kind:'edit',input:{slug:'story'}});expect(repo.mutate.mock.calls[0][3]).not.toHaveProperty('input.kind');
 repo.mutate.mockClear();await expect(service.edit(admin,'id',0,row)).rejects.toThrow();expect(repo.mutate).not.toHaveBeenCalled();
});
test('withdrawing an existing live snapshot is allowed during new draft review and notifies discovery',async()=>{
 const {repo}=fixture();repo.get.mockResolvedValue({...row,publishedAt:new Date(),publishedSlug:'old-story'});repo.mutate.mockResolvedValue({...row,state:'Archived',publishedAt:null});const observer=vi.fn();const service=new NarrativeService(repo,observer);
 await service.move(admin,'id',1,'Archived');expect(observer).toHaveBeenCalledTimes(1);expect(observer.mock.calls[0][1].publishedSlug).toBe('old-story');
});
