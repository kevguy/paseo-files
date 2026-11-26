// What a Files tab restores when it mounts: the in-memory copy first, then the state Paseo saved on the tab.
// capText applies the server's 512 KiB limit; a draft kept in this session's memory may be longer and is kept so it can be trimmed.
export type TabDraft={path:string;text:string;baseText:string;revision:string};
export type TabState={workspaceId:string;folder:string;query:string;mode:'names'|'content';draft:TabDraft|null;vimMode?:boolean};
export function storedTabState(raw:unknown,workspaceId:string,capText=true):TabState|null {if(!raw||typeof raw!=='object')return null;const s=raw as TabState;if(s.workspaceId!==workspaceId||typeof s.folder!=='string'||typeof s.query!=='string'||!['names','content'].includes(s.mode))return null;if(s.draft&&(!['path','text','baseText','revision'].every(k=>typeof (s.draft as unknown as Record<string,unknown>)[k]==='string')||(capText&&s.draft.text.length>524288)))return null;return s;}
// Paseo can reuse one file tab for the next file it opens, and the tab keeps the state saved for the
// previous file. A file tab therefore restores a draft only when it belongs to the file it is opening.
export function restoreTabState(remembered:unknown,raw:unknown,workspaceId:string,initialPath?:string):TabState {
  const state=storedTabState(remembered,workspaceId,false)??storedTabState(raw,workspaceId)??{workspaceId,folder:'',query:'',mode:'names',draft:null};
  return initialPath!==undefined&&state.draft&&state.draft.path!==initialPath?{...state,draft:null}:state;
}
