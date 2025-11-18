import React, { useState, useEffect } from 'react';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';

export default function App(){
  const [route,setRoute]=useState('home');
  const [menu,setMenu]=useState([]);
  const [cart,setCart]=useState([]);
  useEffect(()=>{ fetchMenu(); const s=localStorage.getItem('eatok_cart'); if(s) setCart(JSON.parse(s)); },[]);
  useEffect(()=>localStorage.setItem('eatok_cart', JSON.stringify(cart)),[cart]);

  async function fetchMenu(){
    try{
      const r = await fetch(`${BASE_URL}/api/menu`);
      const data = await r.json();
      setMenu(data);
    }catch(e){ console.error(e); }
  }

  const addToCart = (item)=> setCart(c=>{ const idx=c.findIndex(x=>x.id===item.id); if(idx===-1) return [...c,{...item,qty:1}]; const cp=[...c]; cp[idx].qty+=1; return cp; });
  const changeQty = (id,delta)=> setCart(c=> c.map(it=> it.id===id?{...it, qty: Math.max(0, it.qty+delta)}:it).filter(it=>it.qty>0));

  return (
    <div className="min-h-screen p-4 bg-gray-50">
      <header className="max-w-3xl mx-auto flex justify-between items-center">
        <div className="flex items-center gap-3">
          <img src="/assets/logo.png" alt="EAT OK" style={{width:56}}/>
          <div className="font-bold text-xl">EAT OK</div>
        </div>
        <div>
          <button onClick={()=>setRoute('menu')} className="px-3 py-1 bg-red-600 text-white rounded">Menu</button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto mt-6">
        {route==='home' && <div>
          <h1 className="text-2xl font-extrabold">EAT OK — Food delivery demo</h1>
          <p className="mt-2 text-gray-600">Demo with sample images & animation. Click Menu to explore.</p>
          <div className="mt-4">
            <img src="/assets/demo-animation.svg" alt="demo" style={{maxWidth:'100%'}}/>
          </div>
          <div className="mt-4">
            <button onClick={()=>setRoute('menu')} className="px-4 py-2 bg-green-600 text-white rounded">See Menu</button>
          </div>
        </div>}

        {route==='menu' && <div>
          <h2 className="text-xl font-semibold mb-3">Menu</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {menu.length===0 && <div className="text-gray-500">No items yet. Use admin panel to add.</div>}
            {menu.map(it=>(
              <div key={it.id} className="bg-white p-3 rounded shadow">
                <img src={`/assets/${it.id}.png`} alt={it.name} style={{width:'100%',height:120,objectFit:'cover'}}/>
                <div className="mt-2 font-medium">{it.name}</div>
                <div className="text-sm text-gray-500">{it.description}</div>
                <div className="mt-2 flex justify-between items-center">
                  <div className="font-semibold">₹{it.price}</div>
                  <button onClick={()=>addToCart(it)} className="px-3 py-1 bg-blue-600 text-white rounded">Add</button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <button onClick={()=>setRoute('home')} className="px-3 py-1 border rounded">Back</button>
          </div>
        </div>}
      </main>

      <footer className="max-w-3xl mx-auto mt-8 text-center text-sm text-gray-500">© EAT OK Demo</footer>
    </div>
  );
}