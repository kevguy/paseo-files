import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restoreTabState} from '../shared/tab-state';
const draft=(path:string,text='saved',baseText=text)=>({path,text,baseText,revision:'r1'});
const saved=(path:string,text?:string,baseText?:string)=>({workspaceId:'w',folder:'notes',query:'',mode:'names' as const,draft:draft(path,text,baseText)});
test('a file tab reused for another file does not show the old file',()=>{
  const state=restoreTabState(undefined,saved('notes/alpha.md'),'w','notes/beta.md');
  assert.equal(state.draft,null);
});
test('a file tab reused for another file drops even an unsaved draft of the old file',()=>{
  assert.equal(restoreTabState(undefined,saved('notes/alpha.md','edited','saved'),'w','notes/beta.md').draft,null);
});
test('a file tab keeps its own draft, unsaved edits too, when it opens the same file again',()=>{
  assert.equal(restoreTabState(undefined,saved('notes/beta.md','edited','saved'),'w','notes/beta.md').draft?.text,'edited');
});
test('the Files browser tab (no file) keeps whatever draft it had',()=>{
  assert.equal(restoreTabState(undefined,saved('notes/alpha.md'),'w').draft?.path,'notes/alpha.md');
});
test('the in-memory copy wins over saved tab state, and is checked the same way',()=>{
  assert.equal(restoreTabState(saved('notes/beta.md','mem'),saved('notes/beta.md','tab'),'w','notes/beta.md').draft?.text,'mem');
  assert.equal(restoreTabState(saved('notes/alpha.md'),undefined,'w','notes/beta.md').draft,null);
});
test('state from another workspace is ignored',()=>{
  assert.equal(restoreTabState(undefined,{...saved('notes/beta.md'),workspaceId:'other'},'w','notes/beta.md').draft,null);
});
test('state saved by another host is ignored, in memory and on the tab',()=>{
  assert.equal(restoreTabState(undefined,{...saved('notes/beta.md','A edits','saved'),hostId:'A'},'w','notes/beta.md','B').draft,null);
  assert.equal(restoreTabState({...saved('notes/beta.md','A edits','saved'),hostId:'A'},undefined,'w','notes/beta.md','B').draft,null);
  assert.equal(restoreTabState(undefined,{...saved('notes/beta.md','B edits','saved'),hostId:'B'},'w','notes/beta.md','B').draft?.text,'B edits');
});
test('a draft saved before host ids existed has no owner, so it is not restored; the folder is kept',()=>{
  const state=restoreTabState(undefined,saved('notes/beta.md','A edits','saved'),'w','notes/beta.md','B');
  assert.equal(state.draft,null);
  assert.equal(state.folder,'notes');
  assert.equal(state.hostId,'B');
  // The in-memory copy is kept per host already.
  assert.equal(restoreTabState(saved('notes/beta.md','B edits','saved'),undefined,'w','notes/beta.md','B').draft?.text,'B edits');
  assert.equal(restoreTabState(undefined,undefined,'w',undefined,'B').hostId,'B');
});
