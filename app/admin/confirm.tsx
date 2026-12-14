'use client';
export default function Confirm({label='Xóa'}:{label?:string}){return <button className="danger" type="submit" onClick={e=>{if(!window.confirm('Bạn chắc chắn muốn xóa?'))e.preventDefault()}}>{label}</button>}
