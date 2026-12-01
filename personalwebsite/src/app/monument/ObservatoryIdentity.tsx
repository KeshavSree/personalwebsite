"use client";
import {useEffect,useState} from "react";
import {Jost} from "next/font/google";

export const palaceFont=Jost({subsets:["latin"],weight:["300","400","700"],display:"swap",variable:"--font-palace"});
const homeAnswers=["Ruthless Optimist.","Engineer.","Student.","Musician.","Dreamer.","Boilermaker.","Researcher."];

export function HomeAnswers(){
  const [answer,setAnswer]=useState(0),[text,setText]=useState(""),[deleting,setDeleting]=useState(false);
  useEffect(()=>{
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){
      if(text===homeAnswers[0])return;
      const timer=window.setTimeout(()=>setText(homeAnswers[0]),0);
      return()=>window.clearTimeout(timer);
    }
    const current=homeAnswers[answer];
    // Match the original hero: type at 80ms, hold 2600ms, erase at 40ms.
    const delay=deleting?40:text.length<current.length?80:2600;
    const timer=window.setTimeout(()=>{
      if(!deleting){
        if(text.length<current.length)setText(current.slice(0,text.length+1));
        else setDeleting(true);
      }else if(text.length>0)setText(current.slice(0,text.length-1));
      else{setDeleting(false);setAnswer(index=>(index+1)%homeAnswers.length);}
    },delay);
    return()=>window.clearTimeout(timer);
  },[answer,text,deleting]);
  return <p className="observatory-home-answer" aria-label={`Keshav is a ${homeAnswers.join(", ")}`}><span aria-hidden="true">{text}</span><span className="observatory-answer-caret" aria-hidden="true"/></p>;
}
