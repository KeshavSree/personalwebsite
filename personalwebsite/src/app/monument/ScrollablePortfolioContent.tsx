import Image from "next/image";
import {ArrowLeft,ArrowRight,ArrowUpRight,ChevronDown} from "lucide-react";
import {getJobs} from "@/data/workData";
import {getInvolvements} from "@/data/involvementData";
import {projects} from "@/data/projectsData";
import type {ProjectLink} from "@/data/projectsData";
import type {ReactNode} from "react";
import ObservatoryContent,{ObservatoryContactLinks,ObservatoryInvolvementDetails,ObservatoryProjectDetails} from "./ObservatoryContent";
import ObservatoryInlineText from "./ObservatoryInlineText";
import ScrollablePortfolio from "./ScrollablePortfolio";
import type {ScrollableEntry} from "./ScrollablePortfolio";

const labels:Record<ProjectLink["type"],string>={github:"GitHub",devpost:"Devpost",website:"Visit",npm:"npm",appstore:"App Store",linkedin:"LinkedIn",arxiv:"arXiv",pdf:"PDF",youtube:"YouTube",instagram:"Instagram"};
const workSlug=(company:string)=>company.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");

function PreviewSection({section,title,noun,items}:{section:"work"|"projects"|"involvement";title:string;noun:string;items:ReactNode[]}){
  return <section id={section} className="scrollfolio-section" data-scroll-section={section} aria-labelledby={`scrollfolio-${section}-heading`}>
    <a className="scrollfolio-back scrollfolio-list-back" href={`#${section}`} data-collapse-list={section}><ArrowLeft size={16} aria-hidden="true"/> Back to overview</a>
    <h2 id={`scrollfolio-${section}-heading`} className="scrollfolio-section-heading" tabIndex={-1}>{title}</h2>
    <div className="scrollfolio-leading-entries">{items.slice(0,3)}</div>
    {items.length>3&&<>
      <div className="scrollfolio-extra-entries" id={`scrollfolio-${section}-extra`}>{items.slice(3)}</div>
      <button className="scrollfolio-show-more" data-expand-list={section} aria-label={`Show more ${noun}`} aria-controls={`scrollfolio-${section}-extra`} aria-expanded={false}>Show more<ChevronDown size={15} aria-hidden="true"/></button>
    </>}
  </section>;
}

function Preview({href,title,subtitle,date,logo,summary,links}:{href:string;title:string;subtitle?:string;date?:string;logo?:string;summary:string;links?:ReactNode}){
  return <article className="scrollfolio-entry">
    <a className="scrollfolio-entry-open" href={href} aria-label={`Read more about ${title}`}/>
    <div className="scrollfolio-entry-copy">
      <div className="scrollfolio-entry-identity">
        {logo&&<Image className="scrollfolio-entry-logo" src={logo} alt="" width={48} height={48} sizes="48px"/>}
        <div><div className="scrollfolio-entry-heading"><h3>{title}</h3>{date&&<span className="scrollfolio-entry-date">{date}</span>}</div>
          {subtitle&&<p className="observatory-entry-subtitle">{subtitle}</p>}
        </div>
      </div>
      {summary&&<p className="scrollfolio-summary"><ObservatoryInlineText text={summary}/></p>}
      {links&&<div className="observatory-entry-links scrollfolio-preview-links">{links}</div>}
    </div>
    <ArrowRight className="scrollfolio-entry-arrow" size={18} aria-hidden="true"/>
  </article>;
}

export default function ScrollablePortfolioContent(){
  const jobs=getJobs(),involvements=getInvolvements();
  const entries:ScrollableEntry[]=[
    ...jobs.map(job=>({section:"work" as const,slug:workSlug(job.company),title:job.title,subtitle:`${job.company} · ${job.year}`,logo:job.icon,body:<><p>{job.summary}</p>{job.highlights.length>0&&<section className="observatory-prose-block"><h3>Highlights</h3><ul>{job.highlights.map(highlight=><li key={highlight}>{highlight}</li>)}</ul></section>}</>})),
    ...projects.map(project=>({section:"projects" as const,slug:project.id,title:project.title,subtitle:project.date,body:<ObservatoryProjectDetails project={project}/>})),
    ...involvements.map(item=>({section:"involvement" as const,slug:item.slug,title:item.title,subtitle:[item.role,item.date].filter(Boolean).join(" · "),logo:item.logo,body:<ObservatoryInvolvementDetails item={item}/>})),
  ];
  return <ScrollablePortfolio entries={entries} contactLinks={<ObservatoryContactLinks/>} overview={<>
    <PreviewSection section="work" title="Where have I worked?" noun="jobs" items={jobs.map(job=><Preview key={job.company} href={`#work/${workSlug(job.company)}`} title={job.title} subtitle={job.company} date={job.year} logo={job.icon} summary={job.summary}/>)}/>
    <PreviewSection section="projects" title="What have I built?" noun="projects" items={projects.map(project=><Preview key={project.id} href={`#projects/${project.id}`} title={project.title} date={project.date} summary={project.description} links={project.links.map(link=><a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{link.label||labels[link.type]}<ArrowUpRight className="observatory-external-arrow" size={14} aria-hidden="true"/></a>)}/>)}/>
    <PreviewSection section="involvement" title="Where am I involved?" noun="involvements" items={involvements.map(item=><Preview key={item.slug} href={`#involvement/${item.slug}`} title={item.title} subtitle={item.role} logo={item.logo} summary={item.summary}/>)}/>
    <section id="about" className="scrollfolio-section" data-scroll-section="about" aria-labelledby="scrollfolio-about-heading">
      <h2 id="scrollfolio-about-heading" className="scrollfolio-section-heading">Who am I?</h2>
      <ObservatoryContent section="about"/>
    </section>
  </>}/>;
}
