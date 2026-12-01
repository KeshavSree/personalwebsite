"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import type {CSSProperties,ReactNode} from "react";
import {flushSync} from "react-dom";
import {ArrowLeft} from "lucide-react";
import {palaceChapters,palaceDestination,palaceSectionFromHash} from "./ObservatoryNavigation";
import type {PalaceSection} from "./ObservatoryNavigation";
import ObservatoryScene from "./ObservatoryScene";
import {HomeAnswers,palaceFont} from "./ObservatoryIdentity";
import ObservatoryHistory from "./ObservatoryHistory";
import "./observatory.css";

export default function ObservatoryStudy({content,contactLinks}:{content:Record<PalaceSection,ReactNode>;contactLinks:ReactNode}){
  const target=useRef<number|null>(null);
  const [section,setSection]=useState<PalaceSection|null>(null),[moving,setMoving]=useState(false);
  const historyProgress=useRef(0);
  const updateHistoryProgress=useCallback((progress:number)=>{historyProgress.current=progress;},[]);
  const scrollArea=useRef<HTMLElement>(null);
  const sparkleSequence=useRef(0);
  const [sparkles,setSparkles]=useState<{chapter:string;id:number;particles:CSSProperties[]}|null>(null);
  const displayedSection=useRef<PalaceSection|null>(null);
  const menuViewTransition=useRef<ViewTransition|null>(null);
  const changeSection=useCallback((next:PalaceSection|null,animate=true)=>{
    if(displayedSection.current===next)return;
    const changesLayout=(displayedSection.current===null)!==(next===null);
    displayedSection.current=next;
    const update=()=>{target.current=palaceDestination(next);setSparkles(null);setSection(next);};
    menuViewTransition.current?.skipTransition();
    if(!animate||!changesLayout||!document.startViewTransition||matchMedia("(prefers-reduced-motion: reduce)").matches){update();return;}
    document.documentElement.classList.add('palace-menu-transition');
    const transition=document.startViewTransition(()=>flushSync(update));
    menuViewTransition.current=transition;
    void transition.finished.catch(()=>{}).finally(()=>{
      if(menuViewTransition.current===transition){menuViewTransition.current=null;document.documentElement.classList.remove('palace-menu-transition');}
    });
  },[]);
  const chapter=palaceChapters.find(item=>item.id===section);
  const select=(next:PalaceSection|null,updateHistory=true)=>{
    changeSection(next);
    if(updateHistory){
      const hash=next?`#${next}`:"";
      if(window.location.hash!==hash){window.history.pushState(null,"",`${window.location.pathname}${window.location.search}${hash}`);window.dispatchEvent(new HashChangeEvent("hashchange"));}
    }
  };
  useEffect(()=>{
    const restoration=window.history.scrollRestoration;
    window.history.scrollRestoration="manual";
    const sync=()=>changeSection(palaceSectionFromHash(window.location.hash));
    changeSection(palaceSectionFromHash(window.location.hash),false);
    window.addEventListener("popstate",sync);window.addEventListener("hashchange",sync);
    return()=>{window.history.scrollRestoration=restoration;window.removeEventListener("popstate",sync);window.removeEventListener("hashchange",sync);menuViewTransition.current?.skipTransition();document.documentElement.classList.remove("palace-menu-transition");};
  },[changeSection]);
  useEffect(()=>{
    scrollArea.current?.scrollTo({top:0});
    document.title=chapter?`${chapter.title} · Keshav Sreekantham`:"Keshav Sreekantham";
  },[chapter]);
  const sparkle=(id:string)=>{
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    setSparkles({chapter:id,id:++sparkleSequence.current,particles:Array.from({length:128},()=>{
      const size=.6+Math.random()*1.1;
      return {left:`${3+Math.random()*90}%`,top:`${8+Math.random()*84}%`,width:size,height:size,
        animationDelay:`${Math.random()*.8}s`,animationDuration:`${.9+Math.random()*.7}s`,
        "--sparkle-drift-x":`${section?-2+Math.random()*4:2+Math.random()*6}px`,"--sparkle-drift-y":`${section?2+Math.random()*6:-1-Math.random()*4}px`,
        "--sparkle-brightness":.4+Math.random()*.5} as CSSProperties;
    })});
  };
  return <div className={`observatory-study ${section?"observatory-reading":"observatory-home"} ${palaceFont.variable}`} data-section={section??"home"}>
    <a className="observatory-skip" href={section?"#palace-content":"#palace-navigation"} onClick={event=>{event.preventDefault();if(section)scrollArea.current?.focus();else document.getElementById("palace-navigation")?.focus();}}>Skip to {section?"content":"navigation"}</a>
    <ObservatoryScene target={target} historyProgress={historyProgress} onMoving={setMoving}/>
    {section===null&&<header className="observatory-header observatory-home-return">
      <h1>Who is Keshav Sreekantham?</h1>
      <HomeAnswers/>
      <p className="observatory-currently-building">Currently building <a href="#projects/tara">Tara <span aria-hidden="true">→</span></a></p>
    </header>}
    <ObservatoryHistory active={section===null&&!moving} onProgress={updateHistoryProgress}/>
    <nav id="palace-navigation" className="observatory-chapters" aria-label="Main navigation" tabIndex={-1}>
      <ol>{palaceChapters.map(item=><li key={item.id}><a href={`#${item.id}`} aria-current={section===item.id?"page":undefined} onClick={event=>{if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();select(item.id);}}}
        onPointerEnter={event=>{if(event.pointerType!=="touch")sparkle(item.id);}}
        onPointerLeave={()=>setSparkles(current=>current?.chapter===item.id?null:current)}
        onFocus={()=>sparkle(item.id)}
        onBlur={()=>setSparkles(current=>current?.chapter===item.id?null:current)}>
        <span style={{viewTransitionName:`palace-nav-${item.id}-number`}} className="observatory-chapter-number" aria-hidden="true">{item.number}</span><span style={{viewTransitionName:`palace-nav-${item.id}-label`}}>{item.title}</span>
        {sparkles?.chapter===item.id&&<span key={sparkles.id} className="observatory-sparkles" aria-hidden="true">{sparkles.particles.map((style,index)=><span key={index} style={style}/>)}</span>}
      </a></li>)}</ol>
      {section===null&&<div className="observatory-home-contact">{contactLinks}</div>}
    </nav>
    {chapter&&<section key={chapter.id} id="palace-content" className="observatory-content" ref={scrollArea} aria-labelledby="palace-section-heading" tabIndex={0}>
      <div className="observatory-content-inner">{chapter.id!=="involvement"&&chapter.id!=="projects"&&<><a href="#" className="observatory-section-back" onClick={event=>{event.preventDefault();select(null);}}><ArrowLeft size={15} aria-hidden="true"/> Home</a><h1 id="palace-section-heading">{chapter.heading}</h1></>}{content[chapter.id]}</div>
    </section>}
    <p className="observatory-status" role="status">{moving?`${chapter?.title??"Home"} · Turning…`:chapter?.title??"Home"}</p>
  </div>;
}
