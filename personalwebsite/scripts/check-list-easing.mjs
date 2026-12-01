import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const source=readFileSync(new URL('../src/app/monument/ScrollableListEasing.ts',import.meta.url),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {listEnterEasing,listReturnEasing,listVisualProgress,setListPlaybackDirection}=await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

for(let i=0;i<=100;i++){
  const time=i/100;
  const entered=listVisualProgress(time,false);
  const returned=1-listVisualProgress(1-time,true);
  assert.ok(Math.abs(entered-returned)<1e-8,'Both travel directions must have the same visual speed profile');
  for(const wasReturning of [false,true])for(const returning of [false,true]){
    const timing={duration:900,easing:wasReturning?listReturnEasing:listEnterEasing};
    const animation={currentTime:time*900,playbackRate:wasReturning?-1:1,effect:{getTiming:()=>timing,updateTiming:patch=>Object.assign(timing,patch)},play(){},finish(){}};
    const before=listVisualProgress(time,wasReturning);
    setListPlaybackDirection(animation,returning);
    const after=listVisualProgress(animation.currentTime/900,returning);
    assert.ok(Math.abs(before-after)<1e-8,'Changing direction or curve must preserve the current visual pose');
    assert.equal(animation.playbackRate,returning?-1:1);
  }
}
assert.ok(listVisualProgress(.2,false)>.5,'Motion should respond quickly at the start');
assert.ok(1-listVisualProgress(.8,false)<.05,'Motion should settle gently near the end');
console.log('PASS: Matching visual ease-out in both directions and continuous poses through 404 timing/direction changes.');
