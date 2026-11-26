export function normalizeFinale(v={}){const phase=Math.max(0,Math.min(6,Math.floor(Number(v.finalePhase)||0)));if(!phase)return {};return {finaleStarted:true,finalePhase:phase,...(phase>=2?{finaleAlliesFallen:true}:{}),...(phase>=4?{quantumUnlocked:true,subatomicUnlocked:true}:{}),...(phase===6?{finaleCompleted:true}:{})};}
export function mergeFinale(a,b){return normalizeFinale({finalePhase:Math.max(a?.finalePhase||0,b?.finalePhase||0)});}

// Completed finales stay complete; unfinished contacts resume in their own arena.
export function resumeFinalePhase(w={}){const phase=Math.floor(Number(w.finalePhase)||0);return w.whiteoutCleared&&!w.finaleCompleted&&phase>=1&&phase<=5?phase:0;}
