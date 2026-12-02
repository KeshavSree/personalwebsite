"use client";
import {useEffect,useRef,useState} from "react";
import type {RefObject} from "react";
import * as THREE from "three";
import {OBSERVATORY,buildObservatory,observatorySlideX,setObservatoryHome,setObservatoryHomeTransition,setObservatoryTurn} from "./ObservatoryWorld";
import {nextPalaceLeg,retargetPalaceLeg,samplePalaceLeg} from "./ObservatoryMotion";
import type {PalaceLeg,PalacePose} from "./ObservatoryMotion";
import {createObservatoryEngraving} from "./ObservatoryEngraving";
import {createObservatoryRenderer} from "./ObservatoryRenderer";
import {createHistoryClearance} from "./ObservatoryHistoryMotion";
import {frameScrollablePalace} from "./ObservatoryFraming";

/** Shared palace runtime. Navigation supplies its destination; geometry stays mounted. */
export default function ObservatoryScene({target,historyProgress,homeCaption,onMoving,layout="classic"}:{target:RefObject<number|null>;historyProgress:RefObject<number>;homeCaption?:RefObject<HTMLButtonElement|null>;onMoving?:(moving:boolean)=>void;layout?:"classic"|"scroll"}){
  const host=useRef<HTMLDivElement>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    if(!host.current)return;
    const element=host.current;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});}catch{queueMicrotask(()=>setFailed(true));return;}
    const restingPixelRatio=Math.min(devicePixelRatio,2);
    let renderPixelRatio=restingPixelRatio;
    renderer.setPixelRatio(renderPixelRatio);renderer.outputColorSpace=THREE.SRGBColorSpace;element.appendChild(renderer.domElement);
    const world=buildObservatory();setObservatoryHome(world);
    const clearance=createHistoryClearance(world);let lastHistoryProgress=0;
    const engravings=[createObservatoryEngraving(world),createObservatoryEngraving(world,"projects"),createObservatoryEngraving(world,"about"),createObservatoryEngraving(world,"involvement")];const engravingAngles=[0,Math.PI/2,3*Math.PI/2,Math.PI],engravingOpacities=[0,0,0,0],engravingGoals=[0,0,0,0],engravingFades=[false,false,false,false];let lastEngravingTime=0;
    const camera=new THREE.OrthographicCamera(-7,7,8,-8,.1,100);
    const look=new THREE.Vector3(-.3,-.8,0);camera.position.copy(look).add(new THREE.Vector3(16,16,16));camera.lookAt(look);
    const compositor=createObservatoryRenderer(renderer,world,camera);
    let pose:PalacePose={angle:0,unfold:0},dirty=true;
    let leg:PalaceLeg|null=null;
    let framing=0,frameTarget=0,frameLeg:{from:number;to:number;start:number;duration:number}|null=null;
    let width=1,height=1;
    const motionPreference=matchMedia("(prefers-reduced-motion: reduce)");
    const captionAnchor=new THREE.Vector3(),captionDirection=new THREE.Vector3();
    let previousCaption:HTMLButtonElement|null|undefined;
    const positionHomeCaption=(caption:HTMLButtonElement)=>{
      if(target.current!==null||!world.isHome){
        caption.removeAttribute("data-positioned");
        return;
      }
      const {slate,beam}=OBSERVATORY;
      const railTop=(slate.top-slate.bottom+beam)/2;
      // Project the caption anchor and the end of its available stretch of rail.
      world.left.localToWorld(captionAnchor.set(1.55,railTop,-beam/2)).project(camera);
      world.left.localToWorld(captionDirection.set(2.7,railTop,-beam/2)).project(camera);
      const dx=(captionDirection.x-captionAnchor.x)*width/2;
      const dy=(captionAnchor.y-captionDirection.y)*height/2;
      const canvas=element.getBoundingClientRect();
      const anchorX=canvas.left+(captionAnchor.x+1)*width/2;
      const anchorY=canvas.top+(1-captionAnchor.y)*height/2;
      // Leave room for the longer hover text on narrow screens.
      const x=Math.min(anchorX,document.documentElement.clientWidth-86);
      caption.style.left=`${x}px`;
      caption.style.top=`${anchorY+(x-anchorX)*dy/dx-16}px`;
      caption.style.setProperty("--caption-angle",`${Math.atan2(dy,dx)}rad`);
      caption.style.setProperty("--caption-span",`${2*Math.hypot(dx,dy)}px`);
      caption.setAttribute("data-positioned","");
    };
    const frameCamera=()=>{
      if(layout==="scroll"){
        frameScrollablePalace(camera,width,height,pose.unfold);dirty=true;return;
      }
      const mobile=width<=760,aspect=width/height;
      const extent=Math.max(8.2,6.2/aspect);
      camera.top=extent;camera.bottom=-extent;camera.left=-extent*aspect;camera.right=extent*aspect;
      // Keep the full-height spire in view while the Home return finishes
      // turning. Enlarge it further only as the shafts actually retract.
      const homeZoom=mobile?1.03:THREE.MathUtils.lerp(1.22,.96,pose.unfold);
      const readingZoom=mobile ? .92*1.2 : .99*(width>=1100&&height>=800?1.2:1);
      camera.zoom=THREE.MathUtils.lerp(homeZoom,readingZoom,framing);
      const center=mobile ? .53 : THREE.MathUtils.lerp(.56,.775,framing);
      const verticalPan=mobile?0:framing*.105;
      camera.setViewOffset(width,height,-(center-.5)*width,-verticalPan*height,width,height);
      camera.updateProjectionMatrix();
      dirty=true;
    };
    const resize=()=>{
      width=element.clientWidth;height=element.clientHeight;if(!width||!height)return;
      renderer.setSize(width,height);compositor.resize();frameCamera();
    };
    const observer=new ResizeObserver(resize);observer.observe(element);resize();
    renderer.setAnimationLoop(time=>{
      // Clear the additive history offsets before changing any mechanical pose.
      clearance.reset();
      const historyAmount=historyProgress.current;
      const waitingForHistory=historyAmount>0&&target.current!==null;
      const desiredFrame=layout==="scroll"||target.current===null||waitingForHistory?0:1;
      if(desiredFrame!==frameTarget){frameTarget=desiredFrame;frameLeg={from:framing,to:frameTarget,start:time,duration:Math.max(1,1800*Math.abs(frameTarget-framing))};}
      if(frameLeg){
        const t=motionPreference.matches?1:Math.min(1,(time-frameLeg.start)/frameLeg.duration),ease=t*t*(3-2*t);
        framing=THREE.MathUtils.lerp(frameLeg.from,frameLeg.to,ease);dirty=true;
        if(t===1)frameLeg=null;
      }
      if(!waitingForHistory){
        const previousLeg=leg;
        leg=retargetPalaceLeg(pose,leg,target.current,time,observatorySlideX);
        if(leg!==previousLeg)onMoving?.(leg!==null);
      }
      if(leg){
        const sample=samplePalaceLeg(leg,time,motionPreference.matches);
        pose=sample.pose;
        if(leg.from.unfold!==leg.to.unfold)setObservatoryHomeTransition(world,pose.unfold);
        else setObservatoryTurn(world,pose.angle);
        dirty=true;
        if(sample.done){pose=leg.to;leg=null;if(!nextPalaceLeg(pose,target.current))onMoving?.(false);}
      }
      if(pose.unfold===0&&pose.angle===0)clearance.apply(historyAmount);
      const engravingDelta=Math.min(50,time-(lastEngravingTime||time))/1000;lastEngravingTime=time;
      engravings.forEach((engraving,index)=>{
        const goal=target.current===engravingAngles[index]?1:0;
        if(goal!==engravingGoals[index]){
          // Decide once, before the incoming face turns toward the camera.
          engravingFades[index]=goal===1&&engraving.isFacingCamera(camera);
          engravingGoals[index]=goal;
        }
        const stillTransitioning=!!leg||waitingForHistory||!!nextPalaceLeg(pose,target.current);
        let next=goal;
        if(!motionPreference.matches){
          if(goal===1&&engravingFades[index])next=THREE.MathUtils.damp(engravingOpacities[index],1,3,engravingDelta);
          else if(goal===0&&engravingOpacities[index]>0&&engraving.isFacingCamera(camera)){
            // Fade promptly during motion when this face will remain visible.
            // Otherwise keep it lit until the mechanism carries it out of view.
            const remainsVisible=engraving.isFacingCamera(camera,target.current??0);
            next=stillTransitioning&&!remainsVisible?engravingOpacities[index]:THREE.MathUtils.damp(engravingOpacities[index],0,8,engravingDelta);
          }
        }
        const settledEngraving=Math.abs(next-goal)<.001?goal:next;
        if(settledEngraving!==engravingOpacities[index]){engravingOpacities[index]=settledEngraving;engraving.setOpacity(settledEngraving);dirty=true;}
      });
      const historyMoving=historyAmount!==lastHistoryProgress;
      if(historyMoving){dirty=true;lastHistoryProgress=historyAmount;}
      // The multi-pass compositor costs four times as many pixels at DPR 2.
      // Keep motion lighter, then restore the crisp resting frame immediately.
      const nextPixelRatio=leg||frameLeg||historyMoving?Math.min(restingPixelRatio,1.5):restingPixelRatio;
      if(nextPixelRatio!==renderPixelRatio){
        renderPixelRatio=nextPixelRatio;renderer.setPixelRatio(renderPixelRatio);
        compositor.resize();dirty=true;
      }
      if(dirty){frameCamera();compositor.render();}
      const caption=homeCaption?.current;
      if(caption&&(dirty||caption!==previousCaption))positionHomeCaption(caption);
      previousCaption=caption;
      dirty=false;
    });
    const repaint=()=>{dirty=true;};window.addEventListener("resize",repaint);
    return()=>{renderer.setAnimationLoop(null);observer.disconnect();window.removeEventListener("resize",repaint);compositor.dispose();engravings.forEach(engraving=>engraving.dispose());world.dispose();renderer.dispose();renderer.domElement.remove();};
  },[target,historyProgress,homeCaption,onMoving,layout]);
  return <div className="observatory-canvas" ref={host} role="img" aria-label="A rose-stone palace with two rising towers connecting an ivory sliding path and a turquoise impossible rotating passage">{failed&&<p>WebGL is unavailable.</p>}</div>;
}
