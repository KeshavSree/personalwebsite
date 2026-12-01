"use client";

import {useEffect,useState} from "react";

type Day={date:string;count:number};
const colors=["#FFFFFF","#9CCADD","#7DB9D4","#438BAD","#245572"];
const tier=(count:number)=>count<=0?0:count<5?1:count<10?2:count<20?3:4;

/** A compact activity preview leaves the document's single scroll uninterrupted. */
export default function ScrollableContributions(){
  const [days,setDays]=useState<Day[]|null>(null);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("https://github-contributions-api.jogruber.de/v4/KeshavSree?y=all",{signal:controller.signal})
      .then(response=>{if(!response.ok)throw new Error("History unavailable");return response.json();})
      .then((data:{contributions?:Day[]})=>{
        const today=new Date().toISOString().slice(0,10);
        setDays((data.contributions??[]).filter(day=>/^\d{4}-\d{2}-\d{2}$/.test(day.date)&&day.date<=today&&Number.isFinite(day.count)).sort((a,b)=>a.date.localeCompare(b.date)).slice(-42));
      }).catch(()=>{if(!controller.signal.aborted)setDays([]);});
    return()=>controller.abort();
  },[]);
  const total=days?.reduce((sum,day)=>sum+day.count,0);
  return <a className="scrollfolio-contributions" href="https://github.com/KeshavSree" target="_blank" rel="noopener noreferrer" aria-label={days?.length?`GitHub, ${total} contributions over the last six weeks. View profile.`:"View GitHub profile"}>
    <span className="scrollfolio-contributions-label">GitHub</span>
    {days?.length?<span className="scrollfolio-contributions-grid" aria-hidden="true">{days.map(day=><span key={day.date} title={`${day.date}: ${day.count} contributions`} style={{backgroundColor:colors[tier(day.count)]}}/>)}</span>:<span className="scrollfolio-contributions-fallback">{days?"View activity":"Loading activity…"}</span>}
  </a>;
}
