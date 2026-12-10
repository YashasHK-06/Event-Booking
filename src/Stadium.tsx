import {useEffect,useLayoutEffect,useMemo,useRef,useState} from "react";
import {Canvas,useFrame,useThree} from "@react-three/fiber";
import {OrbitControls} from "@react-three/drei";
import {Color,InstancedMesh,Matrix4,Quaternion,Vector3} from "three";
const TAU=Math.PI*2;
const stands=["North","North East","East","South East","South","South West","West","Pavilion"];
function angle(i:number){return Math.PI/2-i*TAU/8}
function Section({index,selected,onSelect}:{index:number;selected:boolean;onSelect:()=>void}){
  const [hover,setHover]=useState(false);const seats=useRef<InstancedMesh>(null);const centre=angle(index),span=TAU/8-.065;
  const count=9*20;
  useLayoutEffect(()=>{if(!seats.current)return;const mat=new Matrix4();const q=new Quaternion();const scale=new Vector3(1,1,1);
    for(let row=0;row<9;row++)for(let c=0;c<20;c++){
      const a=centre-span/2+(c+.5)*span/20,r=8.1+row*.48;
      q.setFromAxisAngle(new Vector3(0,1,0),a-Math.PI/2);
      mat.compose(new Vector3(Math.cos(a)*r,.25+row*.24+.14,-Math.sin(a)*r),q,scale);
      const j=row*20+c;seats.current.setMatrixAt(j,mat);seats.current.setColorAt(j,new Color(selected?"#e69064":index%2===0?"#97aabd":"#6680a2"));
    }seats.current.instanceMatrix.needsUpdate=true;if(seats.current.instanceColor)seats.current.instanceColor.needsUpdate=true;
  },[centre,span,index,selected]);
  return <group onClick={e=>{e.stopPropagation();onSelect()}} onPointerOver={e=>{e.stopPropagation();setHover(true)}} onPointerOut={()=>setHover(false)}>
    {Array.from({length:9},(_,row)=><mesh key={row} rotation={[-Math.PI/2,0,0]} position={[0,.25+row*.24,0]}><ringGeometry args={[7.85+row*.48,8.3+row*.48,48,1,centre-span/2,span]}/><meshStandardMaterial color={selected?"#af4d32":hover?"#687785":"#344653"} side={2}/></mesh>)}
    <instancedMesh ref={seats} args={[undefined,undefined,count]}><boxGeometry args={[.24,.24,.21]}/><meshStandardMaterial roughness={.7}/></instancedMesh>
    <mesh position={[Math.cos(centre)*12.5,2.3,-Math.sin(centre)*12.5]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.27,.45,24]}/><meshBasicMaterial color={selected?"#ffab79":"#b9c8cf"}/></mesh>
  </group>
}
function CameraRig({selected,spectator}:{selected:number;spectator:boolean}){
 const {camera,controls}=useThree();const goal=useRef(new Vector3(18,17,22));const target=useRef(new Vector3());const moving=useRef(false);
 useEffect(()=>{const a=angle(selected);goal.current.set(spectator?Math.cos(a)*11.2:Math.cos(a)*24,spectator?3.4:22,spectator?-Math.sin(a)*11.2:-Math.sin(a)*24);target.current.set(0,spectator?.3:0,0);if(typeof window!=="undefined"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches){camera.position.copy(goal.current);camera.lookAt(target.current);moving.current=false;}else moving.current=true},[selected,spectator,camera]);
 useFrame((_,dt)=>{if(!moving.current)return;const f=1-Math.exp(-dt*4);camera.position.lerp(goal.current,f);const c=controls as unknown as {target?:Vector3;update?:()=>void}|null;if(c?.target){c.target.lerp(target.current,f);c.update?.()}else camera.lookAt(target.current);if(camera.position.distanceTo(goal.current)<.025){moving.current=false}});
 return null;
}
function Ground(){return <group><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.03,0]}><circleGeometry args={[14.3,128]}/><meshStandardMaterial color="#1e2932"/></mesh><mesh rotation={[-Math.PI/2,0,0]} position={[0,0,0]}><circleGeometry args={[7.65,128]}/><meshStandardMaterial color="#438750" roughness={.95}/></mesh><mesh rotation={[-Math.PI/2,0,0]} position={[0,.015,0]}><ringGeometry args={[6.8,6.84,128]}/><meshBasicMaterial color="#d9e6d2"/></mesh>{Array.from({length:8},(_,i)=><mesh key={i} rotation={[-Math.PI/2,0,0]} position={[0,.012+i*.0001,0]}><ringGeometry args={[.8+i*.78,1.12+i*.78,96]}/><meshStandardMaterial color="#4d9259"/></mesh>)}<mesh position={[0,.035,0]}><boxGeometry args={[.95,.06,3.55]}/><meshStandardMaterial color="#c7a677"/></mesh>{[-1.2,1.2].map(z=><mesh key={z} position={[0,.08,z]}><boxGeometry args={[1.25,.015,.035]}/><meshBasicMaterial color="#fff"/></mesh>)}{[0,1,2,3].map(i=>{const a=Math.PI/4+i*Math.PI/2;return <group key={i} position={[Math.cos(a)*13.7,0,Math.sin(a)*13.7]}><mesh position={[0,2.8,0]}><cylinderGeometry args={[.09,.15,5.6,10]}/><meshStandardMaterial color="#7b8795"/></mesh><mesh position={[0,5.5,0]}><boxGeometry args={[1.6,.48,.42]}/><meshStandardMaterial color="#d5e3ec" emissive="#6b8291" emissiveIntensity={.65}/></mesh></group>})}</group>}
export default function Stadium({selected,onSelect,spectator}:{selected:number;onSelect:(n:number)=>void;spectator:boolean}){
 const [unsupported,setUnsupported]=useState(false);
 useEffect(()=>{const canvas=document.createElement("canvas");try{const gl=canvas.getContext("webgl2");if(!gl)setUnsupported(true);else gl.getExtension("WEBGL_lose_context")?.loseContext()}catch{setUnsupported(true)}},[]);
 if(unsupported)throw new Error("3D not supported");
 return <div className="stadium-shell"><div className="scene-tag">{spectator?"APPROXIMATE SPECTATOR VIEW":"DRAG TO ROTATE · SCROLL OR PINCH TO ZOOM"}<br/>{stands[selected]} stand</div><Canvas dpr={[1,1.5]} camera={{position:[18,17,22],fov:42,near:.1,far:100}} gl={{antialias:true,alpha:false}} fallback={<p>3D unavailable. Use the 2D tab.</p>}><color attach="background" args={["#151d24"]}/><ambientLight intensity={1.4}/><directionalLight position={[8,18,7]} intensity={2.2}/><Ground/>{stands.map((s,i)=><Section key={s} index={i} selected={selected===i} onSelect={()=>onSelect(i)}/>)}<OrbitControls makeDefault enablePan={false} minDistance={spectator?1:8} maxDistance={45} minPolarAngle={.08} maxPolarAngle={spectator?Math.PI/2-.02:Math.PI/2-.30} enableDamping dampingFactor={.08}/><CameraRig selected={selected} spectator={spectator}/></Canvas></div>
}
