'use client';
import { useState } from 'react';
export default function CopyLink(){const [label,setLabel]=useState('Sao chép link');return <button type="button" className="outline" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+'/slideshow');setLabel('Đã sao chép');}catch{setLabel('Không thể sao chép');}}}>{label}</button>}
