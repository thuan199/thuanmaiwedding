'use client';
import {useState} from 'react';
export default function Copy({token}:{token:string}){const [done,setDone]=useState(false);return <button type="button" className="outline" onClick={async()=>{const url=window.location.origin+'/i/'+token;try{await navigator.clipboard.writeText(url);setDone(true);setTimeout(()=>setDone(false),2000)}catch{window.prompt('Sao chép link thiệp',url)}}}>{done?'Đã sao chép':'Copy link'}</button>}
