export const WORLD_THEMES={
  computer:{label:'Computer room',areas:{center:'Main floor',left:'Gaming station',right:'Server corner'}},
  toys:{label:'Toy room',areas:{center:'Main floor',left:'Building table',right:'Display shelves'}},
  workshop:{label:'Robotics workshop',areas:{center:'Main floor',left:'Tinkering bench',right:'Service bay'}},
  christmas:{label:'Christmas room',areas:{center:'Main floor',left:'Christmas tree',right:'Fireplace'}}
};
export const WORLD_DEFAULTS={worldTheme:'computer',worldArea:'center',worldMotion:true,worldScale:.62,worldWalkEnabled:true};
export const WORLD_PREFS=Object.keys(WORLD_DEFAULTS);
export function worldSelection(state={}){
  const theme=Object.hasOwn(WORLD_THEMES,state.worldTheme)?state.worldTheme:'computer';
  return {theme,area:Object.hasOwn(WORLD_THEMES[theme].areas,state.worldArea)?state.worldArea:'center',motion:state.worldMotion!==false};
}
