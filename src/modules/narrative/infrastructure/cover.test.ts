import {beforeEach,expect,test,vi} from 'vitest';
const mocks=vi.hoisted(()=>({read:vi.fn(),media:vi.fn()}));
vi.mock('./published',()=>({readPublishedNarratives:mocks.read}));vi.mock('../../../lib/db',()=>({db:{mediaAsset:{findFirst:mocks.media}}}));
import {publishedNarrativeCoverKey,publishedNarrativeMediaKey} from './cover';
beforeEach(()=>{vi.resetAllMocks();mocks.read.mockResolvedValue([{id:'live',coverMediaId:'media'}]);});
test('guessed unpublished narrative cannot cause a media query',async()=>{
 expect(await publishedNarrativeCoverKey('guessed')).toBeNull();expect(mocks.media).not.toHaveBeenCalled();
});
test('private/unsupported covers are withdrawn even when the body remains published',async()=>{
 mocks.media.mockResolvedValue(null);expect(await publishedNarrativeCoverKey('live')).toBeNull();
 mocks.media.mockResolvedValue({storageKey:'gallery/vip/private'});expect(await publishedNarrativeCoverKey('live')).toBeNull();expect(mocks.media.mock.calls[0][0].where).toEqual({id:'media',visibility:'public'});
});
test('supported public cover key is resolved only after public visibility check',async()=>{
 mocks.media.mockResolvedValue({storageKey:'narrative-local/desert.svg'});expect(await publishedNarrativeCoverKey('live')).toBe('narrative-local/desert.svg');
});
test('inline media must belong to the approved visible snapshot and remain public',async()=>{
 mocks.read.mockResolvedValue([{id:'live',editorial:{chapters:[{photos:[{mediaId:'chapter-photo'}]}]}}]);
 expect(await publishedNarrativeMediaKey('live','other-story-photo')).toBeNull();expect(mocks.media).not.toHaveBeenCalled();
 mocks.media.mockResolvedValue({storageKey:'narrative-local/desert.svg'});
 expect(await publishedNarrativeMediaKey('live','chapter-photo')).toBe('narrative-local/desert.svg');
 mocks.media.mockResolvedValue(null);expect(await publishedNarrativeMediaKey('live','chapter-photo')).toBeNull();
});
