"use client";

import {useCallback,useEffect,useLayoutEffect,useRef,useState} from "react";
import type {MouseEvent,ReactNode} from "react";
import {flushSync} from "react-dom";
import Image from "next/image";
import dynamic from "next/dynamic";
import {ArrowLeft} from "lucide-react";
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

/** One document with inline previews and optional deep reading. */
export default function ScrollablePortfolio({overview,entries,contactLinks}:{overview:ReactNode;entries:ScrollableEntry[];contactLinks:ReactNode}){
  const [selected,setSelected]=useState<string|null>(null);
  const [section,setSection]=useState<PalaceSection|null>(null);
  const [returning,setReturning]=useState(false);
  const target=useRef<number|null>(null),historyProgress=useRef(0);
  const root=useRef<HTMLDivElement>(null),detailHeading=useRef<HTMLHeadingElement>(null);
  const overviewPosition=useRef(0),lastLink=useRef<string|null>(null);
  const clickedLink=useRef<HTMLAnchorElement|null>(null);
  const previousDetail=useRef<string|null>(null),openedHere=useRef(false),returnToEntry=useRef(false);
  const currentSection=useRef<PalaceSection|null>(null);
  const entry=entries.find(item=>`${item.section}/${item.slug}`===selected);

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
    const sync=()=>{
      const hash=window.location.hash.slice(1);
      const detail=entries.find(item=>`${item.section}/${item.slug}`===hash);
      if(detail){
        openedHere.current=window.history.state?.portfolioDetail===hash;
        if(openedHere.current)overviewPosition.current=window.history.state.overviewY??0;
        if(clickedLink.current?.hash.slice(1)!==hash)clickedLink.current=null;
        lastLink.current=hash;setReturning(false);setSelected(hash);showSection(detail.section);
      }else{
        openedHere.current=false;
        setReturning(!!previousDetail.current);setSelected(null);
        const [category,activity]=hash.split("/");
        // Previously shared full-list URLs now expand the section in place.
        if(isListSection(category)&&activity==="all")window.dispatchEvent(new CustomEvent("portfolio:expand-section",{detail:{section:category,immediate:true}}));
        if(!previousDetail.current){
          const category=palaceSectionFromHash(window.location.hash);
          requestAnimationFrame(()=>{if(category)document.getElementById(category)?.scrollIntoView({behavior:"instant"});});
        }
      }
    };
    sync();window.addEventListener("hashchange",sync);window.addEventListener("popstate",sync);
    return()=>{window.history.scrollRestoration=original;window.removeEventListener("hashchange",sync);window.removeEventListener("popstate",sync);};
  },[entries,showSection]);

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
    <div className="scrollfolio-scenery" aria-hidden="true"><ObservatoryScene target={target} historyProgress={historyProgress} layout="scroll"/></div>
    <div className={`scrollfolio-overview ${returning?"scrollfolio-return":""}`} hidden={!!entry} onClick={open}>
      <header className="scrollfolio-hero">
        <div className="scrollfolio-hero-copy">
          <h1>Who is Keshav Sreekantham?</h1><HomeAnswers/>
          <p className="observatory-currently-building">Currently building <a href="#projects/tara">Tara <span aria-hidden="true">→</span></a></p>
          {contactLinks}
        </div>
        {/* <ScrollableContributions/> */}
      </header>
      <div className="observatory-content scrollfolio-content">{overview}</div>
      <footer className="scrollfolio-footer"><p>Let&apos;s talk.</p><a href="mailto:keshav.sreekantham@gmail.com">keshav.sreekantham@gmail.com</a>{contactLinks}</footer>
    </div>
    {entry&&<div className="observatory-content scrollfolio-content scrollfolio-detail" key={selected} data-entry-detail={entry.slug}>
      <a className="scrollfolio-back" href={`#${entry.section}`} onClick={event=>{if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();back();}}}><ArrowLeft size={16} aria-hidden="true"/> Back to overview</a>
      <header className="scrollfolio-detail-heading">
        {entry.logo&&<Image src={entry.logo} alt="" width={48} height={48}/>}
        <div><p className="observatory-entry-subtitle">{entry.subtitle}</p><h1 ref={detailHeading} tabIndex={-1}>{entry.title}</h1></div>
      </header>
      {entry.body}
      <button className="scrollfolio-back scrollfolio-back-bottom" onClick={back}><ArrowLeft size={16} aria-hidden="true"/> Back to overview</button>
    </div>}
  </div>;
}
