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
import {listEnterEasing,setListPlaybackDirection} from "./ScrollableListEasing";
import "./observatory.css";
import "./scrollable-portfolio.css";

const ObservatoryScene=dynamic(()=>import("./ObservatoryScene"),{ssr:false});
type ListSection=Exclude<PalaceSection,"about">;
type ListSnapshot={element:HTMLElement;top:number;left:number}[];
const listTiming={duration:900,easing:listEnterEasing,fill:"both" as const};
const translationFrames=(x:number,y:number)=>[{transform:`translate(${x}px,${y}px)`},{transform:"translate(0,0)"}];
const revealFrames=(x:number,y:number)=>[
  {transform:`translate(${x}px,${y}px)`,clipPath:"inset(0 0 100% 0)",opacity:0},
  {transform:"translate(0,0)",clipPath:"inset(0 0 0% 0)",opacity:1},
];
const backLinkFrames=[{opacity:0,offset:0},{opacity:0,offset:.2},{opacity:1,offset:.6},{opacity:1,offset:1}];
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
  const listReadingPositions=useRef(new Map<ListSection,number>());
  const listSnapshot=useRef<ListSnapshot>([]),animations=useRef<Animation[]>([]);
  const listAnimationsFor=useRef<ListSection|null>(null),reversingList=useRef(false);
  const finishListReturn=useRef<(()=>void)|null>(null),completedListReturn=useRef(false);
  const currentSection=useRef<PalaceSection|null>(null);
  const entry=entries.find(item=>`${item.section}/${item.slug}`===selected);
  const captureList=useCallback((category:ListSection)=>{
    listSnapshot.current=Array.from(root.current?.querySelectorAll<HTMLElement>(`#${category}>.scrollfolio-section-heading,#${category}>.scrollfolio-leading-entries`)??[]).map(element=>{
      const {top,left}=element.getBoundingClientRect();return {element,top,left};
    });
  },[]);
  const cancelAnimations=useCallback(()=>{
    animations.current.forEach(animation=>animation.cancel());animations.current=[];
    listAnimationsFor.current=null;reversingList.current=false;finishListReturn.current=null;
    root.current?.classList.remove("scrollfolio-list-transition");
  },[]);
  useEffect(()=>{
    const resize=()=>{const finish=finishListReturn.current;cancelAnimations();finish?.();};
    window.addEventListener("resize",resize);
    return()=>{window.removeEventListener("resize",resize);cancelAnimations();};
  },[cancelAnimations]);

  const reverseList=useCallback((category:ListSection,commit:()=>void)=>{
    if(reversingList.current)return true;
    listReadingPositions.current.set(category,window.scrollY);
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return false;
    const shell=root.current,sectionElement=shell?.querySelector<HTMLElement>(`#${category}`);
    if(!shell||!sectionElement)return false;
    if(listAnimationsFor.current!==category||!animations.current.length||window.scrollY!==0){
      // After a resize, deep link, or detail visit, rebuild the same enter
      // timeline against the current layout, without displaying that layout.
      cancelAnimations();
      const fullScroll=window.scrollY;
      const elements=Array.from(sectionElement.querySelectorAll<HTMLElement>(":scope>.scrollfolio-section-heading,:scope>.scrollfolio-leading-entries"));
      shell.classList.remove("scrollfolio-list-mode");
      const fallback=window.scrollY+sectionElement.getBoundingClientRect().top-56;
      const returnScroll=listPosition.current??fallback;
      window.scrollTo({top:returnScroll,behavior:"instant"});
      const collapsed=elements.map(element=>element.getBoundingClientRect());
      shell.classList.add("scrollfolio-list-mode");
      window.scrollTo({top:fullScroll,behavior:"instant"});
      let offset={x:0,y:0};
      elements.forEach((element,index)=>{
        const full=element.getBoundingClientRect(),x=collapsed[index].left-full.left,y=collapsed[index].top-full.top;
        if(element.classList.contains("scrollfolio-leading-entries"))offset={x,y};
        animations.current.push(element.animate(translationFrames(x,y),listTiming));
      });
      const extra=sectionElement.querySelector<HTMLElement>(".scrollfolio-extra-entries");
      if(extra)animations.current.push(extra.animate(revealFrames(offset.x,offset.y),listTiming));
      const backLink=sectionElement.querySelector<HTMLElement>(".scrollfolio-list-back");
      if(backLink)animations.current.push(backLink.animate(backLinkFrames,listTiming));
      animations.current.forEach(animation=>{animation.currentTime=listTiming.duration;});
      listAnimationsFor.current=category;
    }
    const batch=animations.current;
    reversingList.current=true;
    const finish=()=>{completedListReturn.current=true;flushSync(commit);};
    finishListReturn.current=finish;
    // Retrace the same path with ease-out in the direction of travel. Keep the
    // full-list DOM until the extra rows finish returning to their collapsed state.
    batch.forEach(animation=>setListPlaybackDirection(animation,true));
    shell.classList.add("scrollfolio-list-transition");
    void Promise.allSettled(batch.map(animation=>animation.finished)).then(()=>{
      if(animations.current!==batch)return;
      if(reversingList.current)finish();
      else shell.classList.remove("scrollfolio-list-transition");
    });
    return true;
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
        if(reversingList.current){
          reversingList.current=false;finishListReturn.current=null;
          animations.current.forEach(animation=>setListPlaybackDirection(animation,false));
        }
        if(!previous.detail&&previous.list!==fullList)captureList(fullList);
        listOpenedHere.current=window.history.state?.portfolioListOpened===true;
        listPosition.current=window.history.state?.portfolioList===fullList?window.history.state.overviewY??null:null;
        setReturning(!!previous.detail);setSelected(null);setExpandedList(fullList);showSection(fullList);
      }else{
        openedHere.current=false;
        const commit=()=>{setReturning(!!previous.detail);setSelected(null);setExpandedList(null);};
        if(previous.list&&!previous.detail&&reverseList(previous.list,commit))return;
        commit();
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
  },[entries,showSection,captureList,reverseList]);

  useLayoutEffect(()=>{
    const previous=previousView.current;
    const alreadyReversed=completedListReturn.current;completedListReturn.current=false;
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
      if(expandedList){
        const leading=root.current?.querySelector<HTMLElement>(`#${expandedList}>.scrollfolio-leading-entries`);
        const before=listSnapshot.current.find(({element})=>element===leading);
        // Keep the rows at the same viewport position when the surrounding
        // overview is removed. Reopening a list restores its last reading spot.
        const anchored=leading&&before?window.scrollY+leading.getBoundingClientRect().top-before.top:0;
        window.scrollTo({top:listReadingPositions.current.get(expandedList)??Math.max(0,anchored),behavior:"instant"});
      }
      else{
        const sectionElement=root.current?.querySelector<HTMLElement>(`#${category}`);
        const fallback=sectionElement?window.scrollY+sectionElement.getBoundingClientRect().top-56:0;
        window.scrollTo({top:listPosition.current??fallback,behavior:"instant"});
      }
      const sectionElement=root.current?.querySelector<HTMLElement>(`#${category}`);
      const heading=sectionElement?.querySelector<HTMLElement>(".scrollfolio-section-heading");
      const focusTarget=expandedList?(sectionElement?.querySelector<HTMLElement>(".scrollfolio-extra-entries .scrollfolio-entry-open")??heading):listPosition.current===null?heading:sectionElement?.querySelector<HTMLElement>(".scrollfolio-show-more");
      focusTarget?.focus({preventScroll:true});
      if(!alreadyReversed&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
        let listOffset={x:0,y:0};
        // FLIP the actual existing heading and first three rows. No copies,
        // layout scaling, or remounting that could make the text flicker.
        for(const {element,top,left} of listSnapshot.current){
          const bounds=element.getBoundingClientRect(),x=left-bounds.left,y=top-bounds.top;
          if(element.classList.contains("scrollfolio-leading-entries"))listOffset={x,y};
          animations.current.push(element.animate(translationFrames(x,y),listTiming));
        }
        if(expandedList){
          const extra=sectionElement?.querySelector<HTMLElement>(".scrollfolio-extra-entries");
          if(extra)animations.current.push(extra.animate(revealFrames(listOffset.x,listOffset.y),listTiming));
          const backLink=sectionElement?.querySelector<HTMLElement>(".scrollfolio-list-back");
          if(backLink)animations.current.push(backLink.animate(backLinkFrames,listTiming));
          listAnimationsFor.current=expandedList;
        }
        const batch=animations.current;
        if(batch.length){
          root.current?.classList.add("scrollfolio-list-transition");
          void Promise.allSettled(batch.map(animation=>animation.finished)).then(()=>{
            if(animations.current===batch&&!reversingList.current){
              root.current?.classList.remove("scrollfolio-list-transition");
            }
          });
        }
      }
      listSnapshot.current=[];
    }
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
      // Initial hash navigation owns the pose before its state update commits;
      // the still-mounted overview observer must not overwrite it with Home.
      const hash=window.location.hash.slice(1),[category,activity]=hash.split("/");
      if(isListSection(category)&&(activity==="all"||entries.some(item=>`${item.section}/${item.slug}`===hash)))return;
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
  },[entry,entries,expandedList,showSection]);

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
    if(expandedList)listReadingPositions.current.set(expandedList,window.scrollY);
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
