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
type ListSection=Exclude<PalaceSection,"about">;
type ListSnapshot={element:HTMLElement;top:number;left:number}[];
type ExitPreview={element:HTMLElement;top:number;left:number;clipPath:string;opacity:string};
const isListSection=(value:unknown):value is ListSection=>value==="work"||value==="projects"||value==="involvement";
const listNoun=(section:ListSection)=>section==="work"?"jobs":section==="projects"?"projects":"involvements";

export type ScrollableEntry={
  section:PalaceSection;
  slug:string;
  title:string;
  subtitle:string;
  logo?:string;
  body:ReactNode;
};

/** One document to browse, optional deep reading, and native browser history. */
export default function ScrollablePortfolio({overview,entries,contactLinks}:{overview:ReactNode;entries:ScrollableEntry[];contactLinks:ReactNode}){
  const [selected,setSelected]=useState<string|null>(null);
  const [expandedList,setExpandedList]=useState<ListSection|null>(null);
  const [section,setSection]=useState<PalaceSection|null>(null);
  const [returning,setReturning]=useState(false);
  const target=useRef<number|null>(null),historyProgress=useRef(0);
  const root=useRef<HTMLDivElement>(null),detailHeading=useRef<HTMLHeadingElement>(null);
  const overviewPosition=useRef(0),lastLink=useRef<string|null>(null);
  const clickedLink=useRef<HTMLAnchorElement|null>(null);
  const previousView=useRef<{detail:string|null;list:ListSection|null}>({detail:null,list:null});
  const openedHere=useRef(false),returnToEntry=useRef(false);
  const listPosition=useRef<number|null>(null),listOpenedHere=useRef(false);
  const listSnapshot=useRef<ListSnapshot>([]),animations=useRef<Animation[]>([]);
  const exitPreview=useRef<ExitPreview|null>(null);
  const currentSection=useRef<PalaceSection|null>(null);
  const entry=entries.find(item=>`${item.section}/${item.slug}`===selected);
  const captureList=useCallback((category:ListSection,leaving=false)=>{
    listSnapshot.current=Array.from(root.current?.querySelectorAll<HTMLElement>(`#${category}>.scrollfolio-section-heading,#${category}>.scrollfolio-leading-entries`)??[]).map(element=>{
      const {top,left}=element.getBoundingClientRect();return {element,top,left};
    });
    if(leaving){
      exitPreview.current?.element.remove();exitPreview.current=null;
      const extra=root.current?.querySelector<HTMLElement>(`#${category}>.scrollfolio-extra-entries`);
      if(extra){
        const bounds=extra.getBoundingClientRect(),style=getComputedStyle(extra);
        const clipPath=style.clipPath==="none"?"inset(0 0 0% 0)":style.clipPath;
        // Keep only the departing extra rows as a decorative exit layer. The
        // original first three rows remain live and translate back in place.
        const overlay=document.createElement("div"),copy=extra.cloneNode(true) as HTMLElement;
        overlay.className="observatory-content scrollfolio-content scrollfolio-list-exit";
        overlay.setAttribute("aria-hidden","true");overlay.inert=true;
        Object.assign(overlay.style,{position:"fixed",left:`${bounds.left}px`,top:`${bounds.top}px`,width:`${bounds.width}px`,margin:"0",clipPath,opacity:style.opacity});
        copy.removeAttribute("id");copy.style.display="block";copy.style.transform="none";
        overlay.appendChild(copy);root.current?.appendChild(overlay);
        exitPreview.current={element:overlay,top:bounds.top,left:bounds.left,clipPath,opacity:style.opacity};
      }
    }
  },[]);
  const cancelAnimations=useCallback(()=>{
    animations.current.forEach(animation=>animation.cancel());animations.current=[];
    exitPreview.current?.element.remove();exitPreview.current=null;
    root.current?.classList.remove("scrollfolio-list-transition");
  },[]);
  useEffect(()=>{
    window.addEventListener("resize",cancelAnimations);
    return()=>{window.removeEventListener("resize",cancelAnimations);cancelAnimations();};
  },[cancelAnimations]);

  const showSection=useCallback((next:PalaceSection|null)=>{
    target.current=palaceDestination(next);
    setSection(next);
    if(currentSection.current!==next){
      currentSection.current=next;
      // Scroll views have no hash changes. Keep section analytics meaningful.
      window.dispatchEvent(new CustomEvent("portfolio:section",{detail:{section:next??"home"}}));
    }
  },[]);

  useEffect(()=>{
    const original=window.history.scrollRestoration;
    window.history.scrollRestoration="manual";
    const sync=()=>{
      const hash=window.location.hash.slice(1);
      const detail=entries.find(item=>`${item.section}/${item.slug}`===hash);
      const [category,activity]=hash.split("/");
      const fullList=isListSection(category)&&activity==="all"?category:null;
      const previous=previousView.current;
      if(detail){
        openedHere.current=window.history.state?.portfolioDetail===hash;
        if(openedHere.current){
          overviewPosition.current=window.history.state.overviewY??0;
        }
        if(clickedLink.current?.hash.slice(1)!==hash)clickedLink.current=null;
        const context=window.history.state?.listSection;
        setExpandedList(isListSection(context)?context:null);
        if(isListSection(context))listPosition.current=window.history.state.listOverviewY??null;
        lastLink.current=hash;setReturning(false);
        setSelected(hash);showSection(detail.section);
      }else if(fullList){
        if(!previous.detail&&previous.list!==fullList)captureList(fullList);
        listOpenedHere.current=window.history.state?.portfolioListOpened===true;
        listPosition.current=window.history.state?.portfolioList===fullList?window.history.state.overviewY??null:null;
        setReturning(!!previous.detail);setSelected(null);setExpandedList(fullList);showSection(fullList);
      }else{
        openedHere.current=false;
        if(previous.list&&!previous.detail)captureList(previous.list,true);
        setReturning(!!previous.detail);setSelected(null);setExpandedList(null);
        // Existing shared category URLs become anchors in the continuous page.
        const category=palaceSectionFromHash(window.location.hash);
        if(!previous.detail&&!previous.list){
          requestAnimationFrame(()=>{
            if(category)document.getElementById(category)?.scrollIntoView({behavior:"instant"});
          });
        }
      }
    };
    sync();
    window.addEventListener("hashchange",sync);window.addEventListener("popstate",sync);
    return()=>{window.history.scrollRestoration=original;window.removeEventListener("hashchange",sync);window.removeEventListener("popstate",sync);};
  },[entries,showSection,captureList]);

  useLayoutEffect(()=>{
    const previous=previousView.current;
    const departing=exitPreview.current;exitPreview.current=null;
    cancelAnimations();
    if(selected){
      window.scrollTo({top:0,behavior:"instant"});
      detailHeading.current?.focus({preventScroll:true});
    }else if(previous.detail){
      if(returnToEntry.current){
        const anchor=root.current?.querySelector<HTMLAnchorElement>(`.scrollfolio-entry-open[href="#${lastLink.current}"]`);
        overviewPosition.current=anchor?window.scrollY+anchor.getBoundingClientRect().top-120:0;
        returnToEntry.current=false;
      }
      window.scrollTo({top:overviewPosition.current,behavior:"instant"});
      const link=clickedLink.current??root.current?.querySelector<HTMLAnchorElement>(`.scrollfolio-entry-open[href="#${lastLink.current}"]`);
      link?.focus({preventScroll:true});
    }else if(previous.list!==expandedList){
      const category=expandedList??previous.list;
      if(expandedList)window.scrollTo({top:0,behavior:"instant"});
      else{
        const sectionElement=root.current?.querySelector<HTMLElement>(`#${category}`);
        const fallback=sectionElement?window.scrollY+sectionElement.getBoundingClientRect().top-56:0;
        window.scrollTo({top:listPosition.current??fallback,behavior:"instant"});
      }
      const sectionElement=root.current?.querySelector<HTMLElement>(`#${category}`);
      const heading=sectionElement?.querySelector<HTMLElement>(".scrollfolio-section-heading");
      const focusTarget=expandedList||listPosition.current===null?heading:sectionElement?.querySelector<HTMLElement>(".scrollfolio-show-more");
      focusTarget?.focus({preventScroll:true});
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
        const timing={duration:900,easing:"cubic-bezier(.22,.61,.36,1)"};
        let listOffset={x:0,y:0};
        // FLIP the actual existing heading and first three rows. No copies,
        // layout scaling, or remounting that could make the text flicker.
        for(const {element,top,left} of listSnapshot.current){
          const bounds=element.getBoundingClientRect(),x=left-bounds.left,y=top-bounds.top;
          if(element.classList.contains("scrollfolio-leading-entries"))listOffset={x,y};
          animations.current.push(element.animate([{transform:`translate(${x}px,${y}px)`},{transform:"translate(0,0)"}],timing));
        }
        if(expandedList){
          const extra=sectionElement?.querySelector<HTMLElement>(".scrollfolio-extra-entries");
          if(extra)animations.current.push(extra.animate([
            {transform:`translate(${listOffset.x}px,${listOffset.y}px)`,clipPath:"inset(0 0 100% 0)",opacity:0},
            {transform:"translate(0,0)",clipPath:"inset(0 0 0% 0)",opacity:1},
          ],timing));
          const backLink=sectionElement?.querySelector<HTMLElement>(".scrollfolio-list-back");
          if(backLink)animations.current.push(backLink.animate([{opacity:0},{opacity:1}],{duration:350,delay:180,fill:"backwards"}));
        }else{
          const leading=sectionElement?.querySelector<HTMLElement>(".scrollfolio-leading-entries");
          if(departing&&leading){
            const destination=leading.getBoundingClientRect();
            exitPreview.current=departing;
            animations.current.push(departing.element.animate([
              {transform:"translate(0,0)",clipPath:departing.clipPath,opacity:departing.opacity},
              {transform:`translate(${destination.left-departing.left}px,${destination.bottom-departing.top}px)`,clipPath:"inset(0 0 100% 0)",opacity:0},
            ],{...timing,fill:"forwards"}));
          }
          // Let the rest of the overview return gradually instead of popping
          // in behind the collapsing rows when the saved scroll is restored.
          const surroundings=root.current?.querySelectorAll<HTMLElement>(".scrollfolio-hero,.scrollfolio-footer,.scrollfolio-section");
          surroundings?.forEach(element=>{
            if(element!==sectionElement)animations.current.push(element.animate([{opacity:0},{opacity:0,offset:.18},{opacity:1}],timing));
          });
          const more=sectionElement?.querySelector<HTMLElement>(".scrollfolio-show-more");
          if(more)animations.current.push(more.animate([{opacity:0},{opacity:1}],{duration:450,delay:300,fill:"backwards"}));
        }
        const batch=animations.current;
        if(batch.length){
          root.current?.classList.add("scrollfolio-list-transition");
          void Promise.allSettled(batch.map(animation=>animation.finished)).then(()=>{
            if(animations.current===batch){
              root.current?.classList.remove("scrollfolio-list-transition");
              exitPreview.current?.element.remove();exitPreview.current=null;
            }
          });
        }
      }
      listSnapshot.current=[];
    }
    if(departing&&exitPreview.current!==departing)departing.element.remove();
    previousView.current={detail:selected,list:expandedList};
  },[selected,expandedList,cancelAnimations]);

  useEffect(()=>{
    if(entry){document.title=`${entry.title} · Keshav Sreekantham`;return;}
    if(expandedList){document.title=`All ${listNoun(expandedList)} · Keshav Sreekantham`;return;}
    document.title="Keshav Sreekantham";
    const sections=Array.from(root.current?.querySelectorAll<HTMLElement>("[data-scroll-section]")??[]);
    let frame=0;
    const update=()=>{
      frame=0;
      const readingLine=window.innerHeight*.32;
      let active:PalaceSection|null=null;
      for(const element of sections){
        if(element.getBoundingClientRect().top<=readingLine)active=element.dataset.scrollSection as PalaceSection;
      }
      showSection(active);
    };
    const onScroll=()=>{if(!frame)frame=requestAnimationFrame(update);};
    update();window.addEventListener("scroll",onScroll,{passive:true});window.addEventListener("resize",onScroll);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",onScroll);};
  },[entry,expandedList,showSection]);

  const closeList=()=>{
    if(listOpenedHere.current){listOpenedHere.current=false;window.history.back();}
    else{
      window.history.replaceState(null,"",`#${expandedList}`);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
  };

  const open=(event:MouseEvent<HTMLDivElement>)=>{
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!(event.target instanceof Element))return;
    const more=event.target.closest<HTMLButtonElement>("[data-expand-list]");
    if(more&&isListSection(more.dataset.expandList)){
      event.preventDefault();
      const category=more.dataset.expandList;
      window.history.pushState({portfolioList:category,portfolioListOpened:true,overviewY:window.scrollY},"",`#${category}/all`);
      // Commit layout and attach compositor animations before the next paint.
      flushSync(()=>window.dispatchEvent(new HashChangeEvent("hashchange")));
      return;
    }
    if(event.target.closest("[data-collapse-list]")){event.preventDefault();closeList();return;}
    const link=event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if(!link)return;
    const key=link.hash.slice(1),next=entries.find(item=>`${item.section}/${item.slug}`===key);
    if(!next)return;
    event.preventDefault();
    overviewPosition.current=window.scrollY;lastLink.current=key;clickedLink.current=link;openedHere.current=true;
    window.history.pushState({portfolioDetail:key,overviewY:window.scrollY,listSection:expandedList,listOverviewY:listPosition.current},"",`#${key}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };
  const back=()=>{
    if(openedHere.current){openedHere.current=false;window.history.back();}
    else{
      // Direct links return to the matching entry rather than the top of Home.
      returnToEntry.current=true;
      lastLink.current=selected;
      const category=entry?.section;
      const index=entries.filter(item=>item.section===category).findIndex(item=>`${item.section}/${item.slug}`===selected);
      const list=expandedList??(index>=3&&isListSection(category)?category:null);
      window.history.replaceState(list?{portfolioList:list,overviewY:null}:null,"",window.location.pathname+window.location.search+(list?`#${list}/all`:""));
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
  };

  const backLabel=expandedList?`Back to all ${listNoun(expandedList)}`:"Back to overview";
  return <div ref={root} className={`observatory-study scrollfolio ${palaceFont.variable} ${entry?"scrollfolio-detail-mode":""} ${expandedList?"scrollfolio-list-mode":""} ${section?"scrollfolio-reading":""}`} data-section={section??"home"} data-expanded-list={expandedList??undefined} onKeyDown={event=>{if(event.key==="Escape"){if(entry)back();else if(expandedList)closeList();}}}>
    <a className="observatory-skip" href="#work">Skip to content</a>
    <div className="scrollfolio-scenery" aria-hidden="true"><ObservatoryScene target={target} historyProgress={historyProgress} layout="scroll"/></div>
    <div className={`scrollfolio-overview ${returning?"scrollfolio-return":""}`} hidden={!!entry} onClick={open}>
      <header className="scrollfolio-hero">
        <div className="scrollfolio-hero-copy">
          <h1>Who is Keshav Sreekantham?</h1>
          <HomeAnswers/>
          <p className="observatory-currently-building">Currently building <a href="#projects/tara">Tara <span aria-hidden="true">→</span></a></p>
          {contactLinks}
        </div>
        {/* <ScrollableContributions/> */}
      </header>
      <div className="observatory-content scrollfolio-content">{overview}</div>
      <footer className="scrollfolio-footer"><p>Let&apos;s talk.</p><a href="mailto:keshav.sreekantham@gmail.com">keshav.sreekantham@gmail.com</a>{contactLinks}</footer>
    </div>
    {entry&&<div className="observatory-content scrollfolio-content scrollfolio-detail" key={selected} data-entry-detail={entry.slug}>
      <a className="scrollfolio-back" href={`#${entry.section}${expandedList?"/all":""}`} onClick={event=>{if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();back();}}}><ArrowLeft size={16} aria-hidden="true"/> {backLabel}</a>
      <header className="scrollfolio-detail-heading">
        {entry.logo&&<Image src={entry.logo} alt="" width={48} height={48}/>}
        <div><p className="observatory-entry-subtitle">{entry.subtitle}</p><h1 ref={detailHeading} tabIndex={-1}>{entry.title}</h1></div>
      </header>
      {entry.body}
      <button className="scrollfolio-back scrollfolio-back-bottom" onClick={back}><ArrowLeft size={16} aria-hidden="true"/> {backLabel}</button>
    </div>}
  </div>;
}
