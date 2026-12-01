type Curve=readonly [number,number,number,number];
const enterCurve:Curve=[.22,.61,.36,1];
const returnCurve:Curve=[.64,0,.78,.39];
export const listEnterEasing="cubic-bezier(.22,.61,.36,1)";
// Backward playback mirrors time, so mirror the curve to retain visual ease-out.
export const listReturnEasing="cubic-bezier(.64,0,.78,.39)";

const coordinate=(t:number,a:number,b:number)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;
function parameter(value:number,a:number,b:number){
  if(value<=0)return 0;if(value>=1)return 1;
  let low=0,high=1;
  for(let i=0;i<32;i++){
    const middle=(low+high)/2;
    if(coordinate(middle,a,b)<value)low=middle;else high=middle;
  }
  return (low+high)/2;
}
export function listVisualProgress(time:number,returning:boolean){
  const [x1,y1,x2,y2]=returning?returnCurve:enterCurve;
  return coordinate(parameter(time,x1,x2),y1,y2);
}
export function listPlaybackTime(progress:number,returning:boolean){
  const [x1,y1,x2,y2]=returning?returnCurve:enterCurve;
  return coordinate(parameter(progress,y1,y2),x1,x2);
}

/** Keep the same visual pose when changing timing or interrupting a transition. */
export function setListPlaybackDirection(animation:Animation,returning:boolean){
  const effect=animation.effect;if(!effect)return;
  const timing=effect.getTiming(),duration=Number(timing.duration)||900;
  const progress=listVisualProgress(Number(animation.currentTime??0)/duration,timing.easing===listReturnEasing);
  effect.updateTiming({easing:returning?listReturnEasing:listEnterEasing});
  animation.playbackRate=returning?-1:1;
  animation.currentTime=listPlaybackTime(progress,returning)*duration;
  if((returning&&progress===0)||(!returning&&progress===1))animation.finish();
  else animation.play();
}
