export type PalacePose={angle:number;unfold:number};
export type PalaceDestination=number|null;
export type PalaceLeg={from:PalacePose;to:PalacePose;start:number;duration:number};
const circle=Math.PI*2;

function nearestAngle(from:number,to:number){
  return to+Math.round((from-to)/circle)*circle;
}

/** Choose a safe next endpoint from any current pose, including mid-motion. */
export function nextPalaceLeg(pose:PalacePose,destination:PalaceDestination):PalacePose|null{
  if(pose.unfold<1){
    const unfold=destination===null?0:1;
    return pose.unfold===unfold?null:{angle:pose.angle,unfold};
  }
  const angle=nearestAngle(pose.angle,destination??0);
  if(Math.abs(angle-pose.angle)>1e-8)return {angle,unfold:1};
  return destination===null?{angle,unfold:0}:null;
}

/** Redirect from the displayed pose rather than queueing behind an old target. */
export function retargetPalaceLeg(pose:PalacePose,leg:PalaceLeg|null,destination:PalaceDestination,time:number,slideX:(angle:number)=>number):PalaceLeg|null{
  const next=nextPalaceLeg(pose,destination);
  if(!next)return null;
  if(leg&&Math.abs(leg.to.angle-next.angle)<1e-8&&leg.to.unfold===next.unfold)return leg;
  const lift=Math.abs(next.unfold-pose.unfold);
  const duration=lift>0?3200*lift:2400*Math.max(Math.abs(next.angle-pose.angle)/(Math.PI/2),Math.abs(slideX(next.angle)-slideX(pose.angle))/1.2);
  return {from:{...pose},to:next,start:time,duration:Math.max(1,duration)};
}

export function samplePalaceLeg(leg:PalaceLeg,time:number,reducedMotion=false):{pose:PalacePose;done:boolean}{
  const t=reducedMotion?1:Math.max(0,Math.min(1,(time-leg.start)/leg.duration));
  const ease=t*t*(3-2*t);
  return {pose:{angle:leg.from.angle+(leg.to.angle-leg.from.angle)*ease,unfold:leg.from.unfold+(leg.to.unfold-leg.from.unfold)*ease},done:t===1};
}
