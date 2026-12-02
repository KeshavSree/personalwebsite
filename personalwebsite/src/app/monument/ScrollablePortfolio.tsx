"use client";

import {useCallback,useEffect,useLayoutEffect,useRef,useState} from "react";
import type {MouseEvent,ReactNode,RefObject} from "react";
import {flushSync} from "react-dom";
import Image from "next/image";
import dynamic from "next/dynamic";
import {ArrowLeft,ChevronDown} from "lucide-react";
// import ScrollableContributions from "./ScrollableContributions";
import {HomeAnswers,palaceFont} from "./ObservatoryIdentity";
import {palaceDestination,palaceSectionFromHash} from "./ObservatoryNavigation";
import type {PalaceSection} from "./ObservatoryNavigation";
import "./observatory.css";
import "./scrollable-portfolio.css";

const ObservatoryScene=dynamic(()=>import("./ObservatoryScene"),{ssr:false});
const isListSection=(value:unknown):value is Exclude<PalaceSection,"about">=>value==="work"||value==="projects"||value==="involvement";

export type ScrollableEntry={
  section:PalaceSection;
  slug:string;
  title:string;
  subtitle:string;
  logo?:string;
  body:ReactNode;
};

type Swipe={from:string|null;to:string|null;scrollY:number};

function HomePalaceCaption({anchor}:{anchor:RefObject<HTMLButtonElement|null>}){
  const [revealed,setRevealed]=useState(false);
  return <button ref={anchor} type="button" className="scrollfolio-palace-caption"
    aria-label="Why impossible structures?" aria-describedby="scrollfolio-palace-answer"
    aria-pressed={revealed} onClick={()=>setRevealed(value=>!value)}>
    <span aria-hidden="true">Why impossible structures?</span>
    <span id="scrollfolio-palace-answer">I strive to build the impossible.</span>
  </button>;
}

function SwipeView({id,active,swipe,children}:{id:string|null;active:boolean;swipe:Swipe|null;children:ReactNode}){
  const leaving=!active&&swipe?.from===id;
  const entering=active&&swipe?.to===id;
  const direction=swipe?.to===null?"back":"forward";
  const animation=leaving?`exit-${direction}`:entering?`enter-${direction}`:undefined;
  return <div className="scrollfolio-swipe-view" hidden={!active&&!leaving} inert={leaving} data-swipe={animation}>
    <div style={leaving?{position:"relative",top:-swipe.scrollY}:undefined}>{children}</div>
  </div>;
}

function EntryDetail({entry,heading,onBack}:{entry:ScrollableEntry;heading?:RefObject<HTMLHeadingElement|null>;onBack:()=>void}){
  const panel=useRef<HTMLDivElement>(null);
  const content=useRef<HTMLDivElement>(null);
  const [needsBottomBack,setNeedsBottomBack]=useState(false);

  useLayoutEffect(()=>{
    if(!heading||!panel.current||!content.current)return;
    const detail=panel.current;
    const body=content.current;
    const update=()=>{
      const contentHeight=body.getBoundingClientRect().bottom-detail.getBoundingClientRect().top;
      setNeedsBottomBack(contentHeight>window.innerHeight+1);
    };
    update();
    const observer=new ResizeObserver(update);
    observer.observe(body);
    window.addEventListener("resize",update);
    return()=>{
      observer.disconnect();
      window.removeEventListener("resize",update);
    };
  },[heading]);

  return <div ref={panel} className="observatory-content scrollfolio-content scrollfolio-detail" data-entry-detail={entry.slug}>
    <div ref={content} className="scrollfolio-detail-content">
      <a className="scrollfolio-back" href={`#${entry.section}`} onClick={event=>{if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();onBack();}}}><ArrowLeft size={16} aria-hidden="true"/> Back to overview</a>
      <header className="scrollfolio-detail-heading">
        {entry.logo&&<Image src={entry.logo} alt="" width={48} height={48}/>}
        <div><p className="observatory-entry-subtitle">{entry.subtitle}</p><h1 ref={heading} tabIndex={-1}>{entry.title}</h1></div>
      </header>
      {entry.body}
    </div>
    {needsBottomBack&&<button className="scrollfolio-back scrollfolio-back-bottom" onClick={onBack}><ArrowLeft size={16} aria-hidden="true"/> Back to overview</button>}
  </div>;
}

/** One document with inline previews and optional deep reading. */
export default function ScrollablePortfolio({overview,entries,contactLinks}:{overview:ReactNode;entries:ScrollableEntry[];contactLinks:ReactNode}){
  const [selected,setSelected]=useState<string|null>(null);
  const [section,setSection]=useState<PalaceSection|null>(null);
  const [swipe,setSwipe]=useState<Swipe|null>(null);
  const [atTop,setAtTop]=useState(true);
  const target=useRef<number|null>(null),historyProgress=useRef(0);
  const root=useRef<HTMLDivElement>(null),detailHeading=useRef<HTMLHeadingElement>(null);
  const homeCaption=useRef<HTMLButtonElement>(null);
  const overviewPosition=useRef(0),lastLink=useRef<string|null>(null);
  const clickedLink=useRef<HTMLAnchorElement|null>(null);
  const previousDetail=useRef<string|null>(null),openedHere=useRef(false),returnToEntry=useRef(false);
  const currentSection=useRef<PalaceSection|null>(null);
  const entry=entries.find(item=>`${item.section}/${item.slug}`===selected);
  const outgoingEntry=swipe?.from?entries.find(item=>`${item.section}/${item.slug}`===swipe.from):undefined;
  const detailViews=outgoingEntry&&outgoingEntry!==entry?[entry,outgoingEntry]:[entry];

  const showSection=useCallback((next:PalaceSection|null)=>{
    target.current=palaceDestination(next);
    setSection(next);
    if(currentSection.current!==next){
      currentSection.current=next;
      window.dispatchEvent(new CustomEvent("portfolio:section",{detail:{section:next??"home"}}));
    }
  },[]);

  useEffect(()=>{
    const original=window.history.scrollRestoration;
    window.history.scrollRestoration="manual";
    const sync=(initial=false)=>{
      const hash=window.location.hash.slice(1);
      const detail=entries.find(item=>`${item.section}/${item.slug}`===hash);
      const next=detail?hash:null;
      if(!initial&&previousDetail.current!==next){
        const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        setSwipe(reduceMotion?null:{from:previousDetail.current,to:next,scrollY:window.scrollY});
      }
      setSelected(next);
      if(detail){
        openedHere.current=window.history.state?.portfolioDetail===hash;
        if(openedHere.current)overviewPosition.current=window.history.state.overviewY??0;
        if(clickedLink.current?.hash.slice(1)!==hash)clickedLink.current=null;
        lastLink.current=hash;showSection(detail.section);
      }else{
        openedHere.current=false;
        const [category,activity]=hash.split("/");
        // Previously shared full-list URLs now expand the section in place.
        if(isListSection(category)&&activity==="all")window.dispatchEvent(new CustomEvent("portfolio:expand-section",{detail:{section:category,immediate:true}}));
        if(!previousDetail.current){
          const category=palaceSectionFromHash(window.location.hash);
          requestAnimationFrame(()=>{if(category)document.getElementById(category)?.scrollIntoView({behavior:"instant"});});
        }
      }
    };
    const onHistoryChange=()=>sync();
    sync(true);window.addEventListener("hashchange",onHistoryChange);window.addEventListener("popstate",onHistoryChange);
    return()=>{window.history.scrollRestoration=original;window.removeEventListener("hashchange",onHistoryChange);window.removeEventListener("popstate",onHistoryChange);};
  },[entries,showSection]);

  useEffect(()=>{
    if(!swipe)return;
    // Also release the outgoing view if the CSS animation is interrupted.
    const timer=window.setTimeout(()=>setSwipe(current=>current===swipe?null:current),420);
    return()=>window.clearTimeout(timer);
  },[swipe]);

  useLayoutEffect(()=>{
    if(selected){
      window.scrollTo({top:0,behavior:"instant"});detailHeading.current?.focus({preventScroll:true});
    }else if(previousDetail.current){
      if(returnToEntry.current){
        const anchor=root.current?.querySelector<HTMLAnchorElement>(`.scrollfolio-entry-open[href="#${lastLink.current}"]`);
        overviewPosition.current=anchor?window.scrollY+anchor.getBoundingClientRect().top-120:0;
        returnToEntry.current=false;
      }
      window.scrollTo({top:overviewPosition.current,behavior:"instant"});
      const link=clickedLink.current??root.current?.querySelector<HTMLAnchorElement>(`.scrollfolio-entry-open[href="#${lastLink.current}"]`);
      link?.focus({preventScroll:true});
    }
    previousDetail.current=selected;
  },[selected]);

  useEffect(()=>{
    if(entry){document.title=`${entry.title} · Keshav Sreekantham`;return;}
    document.title="Keshav Sreekantham";
    const sections=Array.from(root.current?.querySelectorAll<HTMLElement>("[data-scroll-section]")??[]);
    let frame=0;
    const update=()=>{
      frame=0;
      setAtTop(window.scrollY<=0);
      const hash=window.location.hash.slice(1);
      // Hash details own their pose before their state update commits.
      if(entries.some(item=>`${item.section}/${item.slug}`===hash))return;
      const readingLine=window.innerHeight*.32;
      let active:PalaceSection|null=null;
      for(const element of sections)if(element.getBoundingClientRect().top<=readingLine)active=element.dataset.scrollSection as PalaceSection;
      showSection(active);
    };
    const onScroll=()=>{if(!frame)frame=requestAnimationFrame(update);};
    update();window.addEventListener("scroll",onScroll,{passive:true});window.addEventListener("resize",onScroll);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",onScroll);};
  },[entry,entries,showSection]);

  const open=(event:MouseEvent<HTMLDivElement>)=>{
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!(event.target instanceof Element))return;
    const link=event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if(!link)return;
    const key=link.hash.slice(1),next=entries.find(item=>`${item.section}/${item.slug}`===key);
    if(!next)return;
    event.preventDefault();
    overviewPosition.current=window.scrollY;lastLink.current=key;clickedLink.current=link;openedHere.current=true;
    window.history.pushState({portfolioDetail:key,overviewY:window.scrollY},"",`#${key}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };
  const back=()=>{
    if(openedHere.current){openedHere.current=false;window.history.back();}
    else{
      returnToEntry.current=true;lastLink.current=selected;
      const category=entry?.section;
      const index=entries.filter(item=>item.section===category).findIndex(item=>`${item.section}/${item.slug}`===selected);
      window.history.replaceState(null,"",window.location.pathname+window.location.search);
      flushSync(()=>{
        if(index>=3&&isListSection(category))window.dispatchEvent(new CustomEvent("portfolio:expand-section",{detail:{section:category,immediate:true}}));
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      });
    }
  };

  return <div ref={root} className={`observatory-study scrollfolio ${palaceFont.variable} ${entry?"scrollfolio-detail-mode":""} ${section?"scrollfolio-reading":""}`} data-section={section??"home"} onKeyDown={event=>{if(event.key==="Escape"&&entry)back();}}>
    <a className="observatory-skip" href="#work">Skip to content</a>
    <div className="scrollfolio-scenery" aria-hidden="true"><ObservatoryScene target={target} historyProgress={historyProgress} homeCaption={homeCaption} layout="scroll"/></div>
    <SwipeView id={null} active={!entry} swipe={swipe}>
      <div className="scrollfolio-overview" onClick={open}>
        <header className="scrollfolio-hero">
          <div className="scrollfolio-hero-copy">
            <h1>Who is Keshav Sreekantham?</h1><HomeAnswers/>
            <p className="observatory-currently-building">Currently building <a href="#projects/tara">Tara <span aria-hidden="true">→</span></a></p>
            {contactLinks}
          </div>
          {!section&&!entry&&<HomePalaceCaption anchor={homeCaption}/>}
          {!section&&<a className="scrollfolio-scroll-cue" href="#work" aria-label="Scroll to Work" data-away={!atTop} inert={!atTop}>
            <ChevronDown size={40} strokeWidth={1.5} aria-hidden="true"/>
          </a>}
          {/* <ScrollableContributions/> */}
        </header>
        <div className="observatory-content scrollfolio-content">{overview}</div>
        <footer className="scrollfolio-footer"><p>Let&apos;s talk.</p><a href="mailto:keshav.sreekantham@gmail.com">keshav.sreekantham@gmail.com</a>{contactLinks}</footer>
      </div>
    </SwipeView>
    {detailViews.map(item=>{
      if(!item)return null;
      const id=`${item.section}/${item.slug}`,active=id===selected;
      return <SwipeView key={id} id={id} active={active} swipe={swipe}>
        <EntryDetail entry={item} heading={active?detailHeading:undefined} onBack={back}/>
      </SwipeView>;
    })}
  </div>;
}
