'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import type { SlideConfig } from '@/lib/slideshow';
import styles from './slideshow.module.css';
export default function Slideshow({images,names,date,config,tracks}:{images:string[];names:string;date:string;config:SlideConfig;tracks:string[]}) {
 const [order,setOrder]=useState(images);
 const [index,setIndex]=useState(0);
 const [playing,setPlaying]=useState(true);
 const [visible,setVisible]=useState(true);
 const [sound,setSound]=useState(false);
 const [track,setTrack]=useState(0);
 const [full,setFull]=useState(false);
 const [failed,setFailed]=useState<string[]>([]);
 const root=useRef<HTMLDivElement>(null), audio=useRef<HTMLAudioElement>(null), timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const usable=order.filter(x=>!failed.includes(x));
 const [ratios,setRatios]=useState<Record<string,number>>({});
 useEffect(()=>{let active=true;for(const url of images){const img=new Image();img.onload=()=>{if(active)setRatios(r=>({...r,[url]:img.naturalWidth/img.naturalHeight}));};img.src=url;}return()=>{active=false;};},[images]);
 const groups:string[][]=[];
 for(let i=0;i<usable.length;){
   const mode=config.style;
   let size=1;
   if(mode==='editorial')size=2;
   if(mode==='bento')size=3;
   if(mode==='adaptive' && ratios[usable[i]] && ratios[usable[i]]<1){
     size=ratios[usable[i+1]] && ratios[usable[i+1]]<1 ? 2 : 1;
     if(size===2 && groups.length%2===1 && ratios[usable[i+2]] && ratios[usable[i+2]]<1)size=3;
   }
   groups.push(usable.slice(i,i+size));i+=size;
 }
 const count=groups.length;
 const scene=count?groups[index%count]:[];
 const current=count ? scene[0] : '';
 useEffect(()=>{ if(config.shuffle){const a=[...images];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}setOrder(a);} },[images,config.shuffle]);
 const move=useCallback((delta:number)=>{if(count)setIndex(i=>(i+delta+count)%count);},[count]);
 const reveal=useCallback(()=>{setVisible(true);if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>setVisible(false),3000);},[]);
 useEffect(()=>{reveal();return()=>{if(timer.current)clearTimeout(timer.current);};},[reveal]);
 useEffect(()=>{if(!playing||count<2)return;const t=setTimeout(()=>move(1),Math.max(2,config.seconds)*1000);return()=>clearTimeout(t);},[playing,count,index,config.seconds,move]);
 useEffect(()=>{if(count<2)return;for(let n=1;n<=Math.min(3,count-1);n++){for(const url of groups[(index+n)%count]){const preload=new Image();preload.src=url;}}},[index,count,order,failed,ratios]);
 const fullscreen=useCallback(async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await root.current?.requestFullscreen();}catch{reveal();}},[reveal]);
 useEffect(()=>{const change=()=>setFull(!!document.fullscreenElement);document.addEventListener('fullscreenchange',change);return()=>document.removeEventListener('fullscreenchange',change);},[]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.target instanceof HTMLElement && ['BUTTON','INPUT','SELECT'].includes(e.target.tagName))return; if([' ','ArrowLeft','ArrowRight','f','F'].includes(e.key)){e.preventDefault();reveal();if(e.key===' ')setPlaying(p=>!p);else if(e.key==='ArrowLeft')move(-1);else if(e.key==='ArrowRight')move(1);else void fullscreen();}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[move,fullscreen,reveal]);
 useEffect(()=>{if(sound)audio.current?.play().catch(()=>setSound(false));else audio.current?.pause();},[sound,track]);
 return <div ref={root} className={`${styles.screen} ${visible? '':styles.idle}`} onPointerMove={reveal} onPointerDown={reveal} onFocus={reveal}>
 {current ? <div className={`${styles.frame} ${config.style==='cinematic'||config.style==='adaptive'?styles.cinematic:''}`} key={scene.join("|")}><img className={styles.backdrop} src={current} alt="" aria-hidden="true"/><div className={`${styles.gallery} ${scene.length===3?styles.bento:scene.length===2?styles.editorial:styles.single}`}>{scene.map(url=><div className={styles.tile} key={url}><img className={styles.photo} src={url} alt="Ảnh cưới" onError={()=>setFailed(f=>f.includes(url)?f:[...f,url])}/></div>)}</div></div>:<div className={styles.empty}>Chưa có ảnh trình chiếu hoặc ảnh không tải được.</div>}
 {(config.showNames||config.showDate)&&<div className={styles.brand}>{config.showNames&&<div className={styles.names}>{names}</div>}{config.showDate&&<div className={styles.date}>{date}</div>}</div>}
 <div className={`${styles.controls} ${visible? '':styles.hidden}`} onPointerUp={e=>{if(e.target instanceof HTMLButtonElement)e.target.blur();}}>
 <button onClick={()=>move(-1)} aria-label="Ảnh trước" title="Ảnh trước (←)">‹</button><button onClick={()=>setPlaying(p=>!p)} aria-label={playing?'Tạm dừng':'Tiếp tục'}>{playing?'Ⅱ':'▶'}</button><button onClick={()=>move(1)} aria-label="Ảnh sau" title="Ảnh sau (→)">›</button><span>{count?index%count+1:0} / {count}</span>
 {config.music&&tracks.length>0&&<button onClick={()=>setSound(s=>!s)} aria-label="Nhạc nền">{sound?'Tắt nhạc':'Bật nhạc'}</button>}
 <button onClick={()=>void fullscreen()} aria-label="Toàn màn hình">{full?'Thu nhỏ':'⛶'}</button>
 </div>
 {config.music&&tracks.length>0&&<audio ref={audio} src={tracks[track%tracks.length]} onEnded={()=>{if(tracks.length===1){audio.current?.play().catch(()=>setSound(false));}else setTrack(t=>(t+1)%tracks.length);}} preload="none"/>}
 </div>;
}
