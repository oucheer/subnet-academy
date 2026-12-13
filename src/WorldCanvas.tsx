import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { WorldRoom } from './worldData'

type WorldProps = { paused?: boolean; rooms: WorldRoom[]; selectedId: number | null; onSelect: (id: number) => void; command: { type: 'reset' | 'in' | 'out'; seq: number } }
export function WorldCanvas({ rooms, selectedId, onSelect, command, paused = false }: WorldProps) {
  const host = useRef<HTMLDivElement>(null)
  const labels = useRef(new Map<number, HTMLButtonElement>())
  const selection = useRef(selectedId)
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const selectCallback = useRef(onSelect)
  const commands = useRef<(type: 'reset' | 'in' | 'out') => void>(() => {})
  const [fallback, setFallback] = useState(false)
  const [loaded, setLoaded] = useState(false)
  selection.current = selectedId
  selectCallback.current = onSelect
  useEffect(() => { if (command.seq) commands.current(command.type) }, [command])
  useEffect(() => {
    const mount = host.current
    if (!mount) return
    setLoaded(false)
    let renderer: THREE.WebGLRenderer
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }) } catch { setFallback(true); return }
    setFallback(false)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6))
    renderer.setClearColor(0x0a121d, 1)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.3
    renderer.domElement.setAttribute('aria-label', '交互式三维子网地图。也可用房间名称按钮进入。')
    mount.prepend(renderer.domElement)
    const scene = new THREE.Scene()
    const isCity = rooms.length > 10
    const radius = isCity ? 28 : 10.7
    scene.fog = new THREE.Fog(0x0a121d, isCity ? 70 : 37, isCity ? 160 : 90)
    const camera = new THREE.OrthographicCamera(-radius, radius, radius, -radius, 0.1, 260)
    camera.position.set(isCity ? 45 : 22, isCity ? 50 : 25, isCity ? 45 : 24)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.maxPolarAngle = Math.PI / 2.55
    controls.minPolarAngle = Math.PI / 7
    controls.minZoom = .45
    controls.maxZoom = isCity ? 9 : 2.6
    controls.enableZoom = true
    controls.screenSpacePanning = true
    controls.target.set(0,0,0)
    controls.update()
    controls.saveState()
    scene.add(new THREE.AmbientLight(0xb0c9dc, 1.9))
    const key = new THREE.DirectionalLight(0xd6e0bc, 4.5); key.position.set(-15,25,8); scene.add(key)
    const fill = new THREE.DirectionalLight(0x5694cf, 2); fill.position.set(18,7,-15); scene.add(fill)
    const materials = new Map<string, THREE.MeshStandardMaterial>()
    const glows = new Map<string, THREE.MeshBasicMaterial>()
    const material = (color: string | number, metalness = .15, roughness = .6) => { const key = [color,metalness,roughness].join('/'); if(!materials.has(key)) materials.set(key,new THREE.MeshStandardMaterial({ color, metalness, roughness })); return materials.get(key)! }
    const staticGroups: THREE.Group[] = []
    const dark = material('#17252f',.4)
    const floorMat = material('#253d43',.45,.55)
    const wall = material('#314d54',.35,.5)
    const black = material('#10232b',.6,.5)
    const gold = material('#b4b88a',.6,.4)
    function box(parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); mesh.position.set(x,y,z); parent.add(mesh); return mesh
    }
    function line(points: THREE.Vector3[], color: THREE.ColorRepresentation, opacity = .4) {
      const object = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({ color, transparent: true, opacity })); scene.add(object); return object
    }
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(isCity?160:100,isCity?160:100),material('#101d28',.1,.9)); ground.rotation.x=-Math.PI/2; ground.position.y=-.52; scene.add(ground)
    const grid = new THREE.GridHelper(isCity?110:68,isCity?55:34,0x30444d,0x1a303c);grid.position.y=-.5;scene.add(grid)
    const pickables: THREE.Object3D[] = []
    const rings = new Map<number, THREE.Mesh>()
    const animated: THREE.Object3D[] = []
    const roomScale = isCity ? .52 : 1
    for(const room of rooms) {
      const group = new THREE.Group(); group.position.set(room.position[0],0,room.position[1]);group.scale.setScalar(roomScale);scene.add(group);if(isCity)staticGroups.push(group)
      const tint = material(room.color,.4,.45)
      if(!glows.has(room.color))glows.set(room.color,new THREE.MeshBasicMaterial({ color: room.color, transparent: true, opacity: .8 }))
      const glow = glows.get(room.color)!
      const platform = box(group,6.7,.45,5.6,0,-.15,0,dark)
      const platformEdges = new THREE.LineSegments(new THREE.EdgesGeometry(platform.geometry),new THREE.LineBasicMaterial({ color: room.color, transparent: true, opacity:.4 }));platform.add(platformEdges)
      box(group,6.35,.1,5.25,0,.12,0,floorMat)
      for(let i=-2;i<=2;i++) box(group,6.2,.025,.025,0,.185,i,wall)
      box(group,6.5,.1,.12,0,.25,2.55,glow)
      box(group,.12,.1,5.25,-3.1,.25,0,glow)
      box(group,6.5,1.7,.18,0,1.03,-2.6,wall)
      box(group,.18,1.7,5.2,-3.15,1.03,0,wall)
      box(group,6.5,.12,.3,0,1.91,-2.6,tint)
      box(group,.3,.12,5.2,-3.15,1.91,0,tint)
      // Lit ceiling frame remains open so the interior is visible.
      box(group,.1,2.1,.1,3.1,1.2,-2.6,tint)
      const portal = box(group,1.3,1.8,.08,.4,1.15,-2.46,black)
      const portalEdges = new THREE.LineSegments(new THREE.EdgesGeometry(portal.geometry),new THREE.LineBasicMaterial({ color:room.color }));portal.add(portalEdges)
      for(let i=0;i<3;i++) box(group,.6,.035,.04,-2.2,1.1+i*.2,-2.46,glow)
      if(room.id===64 || (!room.featured && room.id%3===0)) {
        for(let i=0;i<3;i++) for(let j=0;j<2;j++) {
          box(group,.72,1.05,.7,-1.8+i*1.4,.75,-.6+j*1.65,black)
          box(group,.6,.06,.03,-1.8+i*1.4,.95,-.235+j*1.65,glow)
          box(group,.6,.06,.03,-1.8+i*1.4,.72,-.235+j*1.65,glow)
          box(group,.75,.08,.72,-1.8+i*1.4,1.32,-.6+j*1.65,tint)
        }
      } else if(room.id===13 || (!room.featured && room.id%3===1)) {
        for(let i=0;i<3;i++) {
          const cylinder=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,.26,20),tint);cylinder.position.set(-1.7+i*1.7,.5,0);group.add(cylinder)
          for(let j=1;j<4;j++){const disk=cylinder.clone();disk.position.y=.5+j*.33;group.add(disk)}
          box(group,.55,.13,.035,-1.7+i*1.7,1.18,.65,glow)
        }
      } else if(room.id===8) {
        for(let i=0;i<5;i++) {const h=.35+i*.22;box(group,.5,h,.6,-2+i*.92,.28+h/2,.5,i%2?tint:gold);box(group,.52,.05,.62,-2+i*.92,.32+h,.5,glow)}
        box(group,4.2,.85,.12,0,.95,-1.35,black)
        for(let i=0;i<6;i++)box(group,.3,.035,.02,-1.55+i*.6,.8+Math.sin(i)*.24,-1.27,glow)
      } else {
        const torus=new THREE.Mesh(new THREE.TorusGeometry(1.05,.08,8,36),tint);torus.position.set(0,1.3,0);torus.rotation.x=.3;group.add(torus)
        const core=new THREE.Mesh(new THREE.OctahedronGeometry(.57),new THREE.MeshStandardMaterial({color:room.color,metalness:.45,roughness:.3,emissive:room.color,emissiveIntensity:.12}));core.position.set(0,1.3,0);group.add(core);if(!isCity)animated.push(core)
        box(group,2.6,.2,2.4,0,.35,0,black)
        for(let i=0;i<3;i++)box(group,.6,.35,.7,-2+i*2,.44,1.65,dark)
      }
      const rim = new THREE.Mesh(new THREE.PlaneGeometry(7.35,6.25),new THREE.MeshBasicMaterial({ color:room.color, transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide }));rim.rotation.x=-Math.PI/2;rim.position.y=-.37;group.add(rim);rings.set(room.id,rim)
      const collider = new THREE.Mesh(new THREE.BoxGeometry(6.8,2.8,5.7),new THREE.MeshBasicMaterial({visible:false}));collider.position.y=1;collider.userData.roomId=room.id;group.add(collider);pickables.push(collider)
      if(!isCity) {
        const p=room.position
        line([new THREE.Vector3(0,-.26,0),new THREE.Vector3(p[0],-.26,0),new THREE.Vector3(p[0],-.26,p[1])],room.color,.35)
        for(let j=1;j<4;j++){const packet=new THREE.Mesh(new THREE.BoxGeometry(.09,.09,.35),glow);packet.position.set(p[0],-.2,p[1]*j/4);scene.add(packet);animated.push(packet)}
      }
    }
    // Batch the city architecture by material to keep 137 rooms responsive.
    if(isCity){
      scene.updateMatrixWorld(true)
      const batches = new Map<THREE.Material, THREE.BufferGeometry[]>()
      const removed = new Set<THREE.BufferGeometry>()
      const decoration: THREE.Mesh[] = []
      for(const group of staticGroups)group.traverse(object=>{if(object instanceof THREE.Mesh&&!pickables.includes(object)&&!Array.from(rings.values()).includes(object))decoration.push(object)})
      for(const mesh of decoration){
        const mat=mesh.material as THREE.Material
        const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
        if(!batches.has(mat))batches.set(mat,[])
        batches.get(mat)!.push(geometry)
        // Edges are children of their platform; retain them in world coordinates.
        for(const child of [...mesh.children]){scene.attach(child)}
        mesh.removeFromParent();removed.add(mesh.geometry)
      }
      removed.forEach(geometry=>geometry.dispose())
      for(const [mat,geometries] of batches){const merged=mergeGeometries(geometries);if(merged)scene.add(new THREE.Mesh(merged,mat));geometries.forEach(geometry=>geometry.dispose())}
    }
    // Central protocol beacon and the network's circular foundation.
    const hub=new THREE.Group();scene.add(hub)
    const hubScale = isCity ? 1.3 : 1
    hub.scale.setScalar(hubScale)
    const disc=new THREE.Mesh(new THREE.CylinderGeometry(1.45,1.65,.35,6),dark);disc.position.y=-.15;hub.add(disc)
    const halo=new THREE.Mesh(new THREE.TorusGeometry(1.13,.035,6,48),new THREE.MeshBasicMaterial({color:0xc7e791}));halo.rotation.x=Math.PI/2;halo.position.y=.13;hub.add(halo)
    const obelisk=new THREE.Mesh(new THREE.OctahedronGeometry(.62,0),material('#c8dd9d',.5,.3));obelisk.position.y=1.05;obelisk.scale.y=1.5;hub.add(obelisk);animated.push(obelisk)
    const raycaster=new THREE.Raycaster();const pointer=new THREE.Vector2();let hovered:number|null=null;let down:[number,number]=[0,0]
    function roomAt(event: PointerEvent) { const rect=mount!.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(pickables)[0]?.object.userData.roomId as number|undefined }
    const abort=new AbortController();const opts={signal:abort.signal}
    renderer.domElement.addEventListener('pointerdown',event=>{down=[event.clientX,event.clientY]},opts)
    renderer.domElement.addEventListener('pointermove',event=>{hovered=roomAt(event)??null;renderer.domElement.style.cursor=hovered?'pointer':'grab'},opts)
    renderer.domElement.addEventListener('pointerleave',()=>{hovered=null},opts)
    renderer.domElement.addEventListener('pointerup',event=>{if(Math.hypot(event.clientX-down[0],event.clientY-down[1])>7)return;const id=roomAt(event);if(id!==undefined)selectCallback.current(id)},opts)
    let contextLost=false
    renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();contextLost=true;setFallback(true)},opts)
    let lastSelected:number|null=null;let target:THREE.Vector3|null=null;let zoomTarget:number|null=null
    commands.current=(type)=>{if(type==='reset'){controls.reset();target=null;zoomTarget=null}else zoomTarget=THREE.MathUtils.clamp(camera.zoom*(type==='in'?1.3:1/1.3),controls.minZoom,controls.maxZoom)}
    const resize=new ResizeObserver(()=>{const {width,height}=mount.getBoundingClientRect();if(!width||!height)return;const aspect=width/height;const viewRadius=radius*Math.max(1,1.22/aspect);camera.left=-viewRadius*aspect;camera.right=viewRadius*aspect;camera.top=viewRadius;camera.bottom=-viewRadius;camera.updateProjectionMatrix();renderer.setSize(width,height)})
    resize.observe(mount)
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame=0
    let lastFrame=0
    let inViewport=true
    const intersection=new IntersectionObserver(entries=>{inViewport=entries[0]?.isIntersecting??true});intersection.observe(mount)
    const projected=new THREE.Vector3()
    function draw(time:number){
      if(contextLost)return
      frame=requestAnimationFrame(draw)
      if(document.hidden||pausedRef.current||!inViewport||time-lastFrame<32)return
      lastFrame=time
      if(selection.current!==lastSelected){lastSelected=selection.current;const room=rooms.find(r=>r.id===lastSelected);if(room){target=new THREE.Vector3(room.position[0],0,room.position[1]);zoomTarget=isCity?3.8:mount!.clientWidth<550?1.8:1.15}}
      if(target){const delta=target.clone().sub(controls.target).multiplyScalar(reduced?1:.07);controls.target.add(delta);camera.position.add(delta);if(delta.length()<.002)target=null}
      if(zoomTarget!==null){camera.zoom=THREE.MathUtils.lerp(camera.zoom,zoomTarget,reduced?1:.07);camera.updateProjectionMatrix();if(Math.abs(camera.zoom-zoomTarget)<.001)zoomTarget=null}
      controls.update()
      if(!reduced)animated.forEach((object,index)=>{if(object instanceof THREE.Mesh && object.geometry instanceof THREE.OctahedronGeometry){object.rotation.y=time*.00035;object.position.y=1.15+Math.sin(time*.001+index)*.08}})
      const rect=mount!.getBoundingClientRect()
      for(const room of rooms){const ring=rings.get(room.id);if(ring){ring.visible=room.id===selection.current||room.id===hovered;const mat=ring.material as THREE.MeshBasicMaterial;mat.opacity=room.id===selection.current ? .18 : room.id===hovered ? .1 : 0}
        const label=labels.current.get(room.id);if(!label)continue
        projected.set(room.position[0],isCity?1.7:2.8,room.position[1]).project(camera)
        const x=(projected.x*.5+.5)*rect.width;const y=(-projected.y*.5+.5)*rect.height
        const show=projected.z>-1&&projected.z<1&&x>0&&x<rect.width&&y>0&&y<rect.height
        label.style.display=show?'block':'none';label.style.transform='translate(-50%,-100%) translate('+x+'px,'+y+'px)';label.classList.toggle('map-label-selected',room.id===selection.current);label.classList.toggle('small-map-label',isCity&&camera.zoom<2.4&&!room.featured&&room.id!==hovered&&room.id!==selection.current)
      }
      renderer.render(scene,camera)
    }
    frame=requestAnimationFrame(draw);setLoaded(true)
    return()=>{cancelAnimationFrame(frame);abort.abort();resize.disconnect();intersection.disconnect();controls.dispose();scene.traverse(object=>{if(object instanceof THREE.Mesh||object instanceof THREE.Line){object.geometry?.dispose();const materials=Array.isArray(object.material)?object.material:[object.material];materials.forEach(mat=>mat.dispose())}});renderer.dispose();renderer.domElement.remove();commands.current=()=>{}}
  }, [rooms])
  if(fallback) return <div className='world-fallback'><span>◇</span><h3>切换为房间导航视图</h3><p>当前设备暂未提供 WebGL，所有子网资料和互动仍然可以使用。</p><div>{rooms.map(room=><button key={room.id} onClick={()=>onSelect(room.id)} style={{borderColor:room.color}}><b>SN {room.id}</b><span>{room.name}</span></button>)}</div></div>
  return <div className='world-canvas' ref={host}>{!loaded&&<div className='world-loading'><i/>正在搭建子网世界…</div>}<div className='world-labels'>{rooms.map(room=><button ref={element=>{if(element)labels.current.set(room.id,element);else labels.current.delete(room.id)}} key={room.id} className='world-room-label' style={{'--room-color':room.color} as React.CSSProperties} onClick={()=>onSelect(room.id)} aria-label={'进入 SN '+room.id+' '+room.name+' 房间'}><span className='map-label-id'>SN {String(room.id).padStart(2,'0')}</span><span className='map-label-name'>{room.name}</span>{room.featured&&<i className='map-label-dot'/>}</button>)}</div></div>
}
