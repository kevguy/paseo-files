// What a Files tab restores when it mounts: the in-memory copy first, then the state Paseo saved on the tab.
// capText applies the server's 512 KiB limit; a draft kept in this session's memory may be longer and is kept so it can be trimmed.
export type TabDraft={path:string;text:string;baseText:string;revision:string};
// hostId: the host the state belongs to. Paseo keeps one tab across a host switch, so the state saved by one host's panel
// can reach another host's panel. A tab state saved before hostId existed has no owner: its folder and search are kept, its
// draft is not. The in-memory copy is already kept per host, workspace and file, so its draft needs no host.
export type TabState={workspaceId:string;folder:string;query:string;mode:'names'|'content';draft:TabDraft|null;vimMode?:boolean;hostId?:string};
export function storedTabState(raw:unknown,workspaceId:string,capText=true,hostId?:string):TabState|null {if(!raw||typeof raw!=='object')return null;const s=raw as TabState;if(s.hostId!==undefined&&(typeof s.hostId!=='string'||(hostId!==undefined&&s.hostId!==hostId)))return null;if(s.workspaceId!==workspaceId||typeof s.folder!=='string'||typeof s.query!=='string'||!['names','content'].includes(s.mode))return null;if(s.draft&&(!['path','text','baseText','revision'].every(k=>typeof (s.draft as unknown as Record<string,unknown>)[k]==='string')||(capText&&s.draft.text.length>524288)))return null;return s;}
// Paseo can reuse one file tab for the next file it opens, and the tab keeps the state saved for the
// previous file. A file tab therefore restores a draft only when it belongs to the file it is opening.
export function restoreTabState(remembered:unknown,raw:unknown,workspaceId:string,initialPath?:string,hostId?:string):TabState {
  const kept=storedTabState(remembered,workspaceId,false,hostId),onTab=kept?null:storedTabState(raw,workspaceId,true,hostId);
  const found=kept??onTab??{workspaceId,folder:'',query:'',mode:'names',draft:null};
  const state:TabState=hostId===undefined?found:{...found,hostId,draft:onTab&&onTab.hostId!==hostId?null:found.draft};
  return initialPath!==undefined&&state.draft&&state.draft.path!==initialPath?{...state,draft:null}:state;
}
