export const HEAD_SHAPES={wide:[1.04,.91,1],round:[1,.95,1],tall:[.94,1.08,1],reference:[.97,1.04,1.06]};
const bottom=.432-.275*1.06*.91;
export function headDimensions(state={}){
  const shape=HEAD_SHAPES[state.headShape]||HEAD_SHAPES.wide;
  const size=Math.max(.8,Math.min(1.25,Number.isFinite(state.headSize)?state.headSize:1));
  const center=bottom+.275*1.06*shape[1]*size;
  return {shape,size,center,worldCenter:1.44+center,bottom};
}
