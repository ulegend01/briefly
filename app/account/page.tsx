'use client';
import {useEffect,useState,useMemo} from 'react';
import {createBrowserClient} from '@supabase/ssr';
import type {User} from '@supabase/supabase-js';

export default function Account(){
 const client=useMemo(()=>{const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;return url&&key?createBrowserClient(url,key):null;},[]);
 const [user,setUser]=useState<User|null>(null);
 const [ready,setReady]=useState(false);
 const [signup,setSignup]=useState(false);
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [name,setName]=useState('');
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 useEffect(()=>{if(!client){setReady(true);return;}const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{setUser(session?.user??null);setReady(true);});return ()=>subscription.unsubscribe();},[client]);
 useEffect(()=>{if(!client||!user)return;let active=true;client.from('profiles').select('display_name').eq('id',user.id).maybeSingle().then(({data,error})=>{if(active){if(error)setMessage(error.message);else setName(data?.display_name??'');}});return ()=>{active=false;};},[client,user]);
 async function submit(e:React.FormEvent){e.preventDefault();if(!client||busy)return;setBusy(true);setMessage('');try{if(user){if(!name.trim())throw new Error('Enter a display name.');const {error}=await client.from('profiles').upsert({id:user.id,display_name:name.trim()},{onConflict:'id'});if(error)throw error;setMessage('Profile saved.');}else if(signup){const {data,error}=await client.auth.signUp({email,password,emailRedirectTo:window.location.origin+'/account'});if(error)throw error;setMessage(data.session?'Account created.':'Check your email to confirm your account.');}else{const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;setPassword('');}}catch(e){setMessage(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}
 return <main style={{maxWidth:440,margin:'64px auto',padding:24,color:'#244333',background:'#f5f3e9',borderRadius:12}}>
 <a href="/" style={{color:'inherit'}}>← Briefly</a><h1 style={{fontFamily:'Georgia',fontSize:32}}>{user?'Your account':signup?'Create your account':'Welcome back'}</h1>
 {!client?<p>Supabase configuration is missing. Check .env.local.</p>:!ready?<p>Loading account…</p>:<form onSubmit={submit} style={{display:'grid',gap:16}}>
 {user?<><p>{user.email}</p><label>Display name<input style={{display:'block',width:'100%',padding:10}} value={name} onChange={e=>setName(e.target.value)} required maxLength={100}/></label></>:<><label>Email<input style={{display:'block',width:'100%',padding:10}} type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input style={{display:'block',width:'100%',padding:10}} type="password" required minLength={signup?8:1} autoComplete={signup?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)}/></label></>}
 <button disabled={busy} style={{background:'#244333',color:'white',padding:12,borderRadius:6}}>{busy?'Please wait…':user?'Save profile':signup?'Register':'Sign in'}</button>
 {user?<button type="button" onClick={async()=>{const {error}=await client.auth.signOut();setMessage(error?.message??'Signed out.');setName('');}}>Sign out</button>:<button type="button" onClick={()=>{setSignup(!signup);setMessage('');}}>{signup?'Already registered? Sign in':'New to Briefly? Register'}</button>}
 </form>}<p role="status">{message}</p></main>;
}
