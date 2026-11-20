/** Render the limited emphasis used in authored portfolio copy as safe React text. */
export default function ObservatoryInlineText({text}:{text:string}){
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part,index)=>
    part.startsWith('**')&&part.endsWith('**')?<strong key={index}>{part.slice(2,-2)}</strong>:
    part.startsWith('*')&&part.endsWith('*')?<em key={index}>{part.slice(1,-1)}</em>:part
  );
}
