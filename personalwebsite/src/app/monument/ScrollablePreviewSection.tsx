"use client";

import {useEffect,useState} from "react";
import type {ReactNode} from "react";
import {ChevronDown} from "lucide-react";

export default function ScrollablePreviewSection({section,title,noun,items}:{section:"work"|"projects"|"involvement";title:string;noun:string;items:ReactNode[]}){
  const [expanded,setExpanded]=useState(false),[immediate,setImmediate]=useState(false);
  useEffect(()=>{
    const reveal=(event:Event)=>{
      const detail=(event as CustomEvent<{section:string;immediate?:boolean}>).detail;
      if(detail.section===section){setImmediate(!!detail.immediate);setExpanded(true);}
    };
    window.addEventListener("portfolio:expand-section",reveal);
    return()=>window.removeEventListener("portfolio:expand-section",reveal);
  },[section]);
  const toggle=()=>{
    const next=!expanded;
    setImmediate(false);setExpanded(next);
    window.dispatchEvent(new CustomEvent("portfolio:section-toggle",{detail:{section,expanded:next}}));
  };
  return <section id={section} className="scrollfolio-section" data-scroll-section={section} aria-labelledby={`scrollfolio-${section}-heading`}>
    <h2 id={`scrollfolio-${section}-heading`} className="scrollfolio-section-heading" tabIndex={-1}>{title}</h2>
    <div className="scrollfolio-leading-entries">{items.slice(0,3)}</div>
    {items.length>3&&<>
      <div className="scrollfolio-extra-entries" id={`scrollfolio-${section}-extra`} data-expanded={expanded} data-immediate={immediate} aria-hidden={!expanded} inert={!expanded}>
        <div className="scrollfolio-extra-inner">{items.slice(3)}</div>
      </div>
      <button className="scrollfolio-show-more" data-expand-list={section} aria-label={`${expanded?"Show fewer":"Show more"} ${noun}`} aria-controls={`scrollfolio-${section}-extra`} aria-expanded={expanded} onClick={toggle}>{expanded?"Show less":"Show more"}<ChevronDown size={15} aria-hidden="true"/></button>
    </>}
  </section>;
}
