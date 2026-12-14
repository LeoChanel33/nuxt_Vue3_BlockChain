<script setup lang="ts">
import { onMounted, onBeforeUnmount, nextTick, ref, watch } from 'vue'
import * as THREE from 'three'

const props = withDefaults(defineProps<{ paused?: boolean }>(), { paused: false })
const host = ref<HTMLDivElement>()
const ready = ref(false)
let cleanup = () => {}

onMounted(async () => {
  // Nuxt mounts the client-only wrapper before its template refs become available.
  await nextTick()
  const element = host.value
  if (!element) return

  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  } catch {
    // Keep the illustrated Ethereum fallback when WebGL is unavailable.
    return
  }

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(37, 1, 0.1, 70)
  camera.position.set(0, 0, 12)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.setClearColor(0xf4f5ef, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.25
  element.appendChild(renderer.domElement)

  scene.add(new THREE.HemisphereLight(0xf3ffe8, 0x142c22, 3))
  const keyLight = new THREE.DirectionalLight(0xffffe8, 4.5)
  keyLight.position.set(-3, 6, 5)
  scene.add(keyLight)
  const rimLight = new THREE.DirectionalLight(0xb4edbe, 3.5)
  rimLight.position.set(4, 1, -4)
  scene.add(rimLight)

  const world = new THREE.Group()
  const crystal = new THREE.Group()
  const network = new THREE.Group()
  world.add(crystal, network)
  scene.add(world)

  const greenMaterials = [0x235345, 0x477b5b, 0x123e33, 0x80a480, 0x264e3a, 0x39664d, 0x163c31, 0x5c8a66].map(color => new THREE.MeshPhysicalMaterial({
    color, metalness: 0.4, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.15, flatShading: true, transparent: true,
  }))

  const geometryFromFaces = (faces: number[][]) => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(faces.flat(), 3))
    geometry.computeVertexNormals()
    faces.forEach((_, index) => geometry.addGroup(index * 3, 3, index % greenMaterials.length))
    return geometry
  }
  const top = [0, 1.9, 0]
  const waist = [[-1, 0, 0], [0, 0, 0.68], [1, 0, 0], [0, 0, -0.68]]
  const center = [0, -0.48, 0]
  const upperFaces: number[][] = []
  const lowerFaces: number[][] = []
  for (let i = 0; i < 4; i++) {
    const current = waist[i]!
    const next = waist[(i + 1) % 4]!
    upperFaces.push([...top, ...current, ...next], [...center, ...next, ...current])
    lowerFaces.push([0, -1.9, 0, ...next.map((v, axis) => axis === 1 ? -0.33 : v), ...current.map((v, axis) => axis === 1 ? -0.33 : v)])
  }
  // Closed upper surface on the lower shard preserves the silhouette while it separates.
  lowerFaces.push([-1, -0.33, 0, 0, -0.33, -0.68, 1, -0.33, 0], [-1, -0.33, 0, 1, -0.33, 0, 0, -0.33, 0.68])
  const upper = new THREE.Mesh(geometryFromFaces(upperFaces), greenMaterials)
  const lower = new THREE.Mesh(geometryFromFaces(lowerFaces), greenMaterials)
  const edgeMaterial = new THREE.LineBasicMaterial({ color: 0xc4dfac, transparent: true, opacity: 0.55 })
  for (const shard of [upper, lower]) {
    shard.add(new THREE.LineSegments(new THREE.EdgesGeometry(shard.geometry), edgeMaterial))
    crystal.add(shard)
  }
  crystal.rotation.set(0.03, -0.5, -0.09)

  const orbitMaterials: THREE.LineBasicMaterial[] = []
  const orbitGroup = new THREE.Group()
  world.add(orbitGroup)
  for (let i = 0; i < 3; i++) {
    const points = Array.from({ length: 181 }, (_, j) => {
      const angle = (j / 180) * Math.PI * 2
      return new THREE.Vector3(Math.cos(angle) * (2.6 + i * .22), Math.sin(angle) * (2.6 + i * .22), 0)
    })
    const material = new THREE.LineBasicMaterial({ color: 0x668764, transparent: true, opacity: .26 - i * .05 })
    orbitMaterials.push(material)
    const orbit = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), material)
    orbit.rotation.set(1.0 + i * .35, -.4 + i * .55, -.2 + i * .35)
    orbitGroup.add(orbit)
  }

  // Fibonacci distribution creates an even, deterministic network without remote assets.
  const nodePositions: THREE.Vector3[] = []
  const nodeGeometry = new THREE.IcosahedronGeometry(.052, 1)
  const nodeMaterial = new THREE.MeshStandardMaterial({ color: 0x547b49, roughness: .45, metalness: .25 })
  const nodes = new THREE.InstancedMesh(nodeGeometry, nodeMaterial, 76)
  const dummy = new THREE.Object3D()
  for (let i = 0; i < 76; i++) {
    const y = 1 - (i / 75) * 2
    const radius = Math.sqrt(1 - y * y)
    const theta = i * Math.PI * (3 - Math.sqrt(5))
    const point = new THREE.Vector3(Math.cos(theta) * radius * 2.7, y * 2.7, Math.sin(theta) * radius * 2.7)
    nodePositions.push(point)
    dummy.position.copy(point)
    dummy.scale.setScalar(i % 7 === 0 ? 1.9 : 1)
    dummy.updateMatrix()
    nodes.setMatrixAt(i, dummy.matrix)
  }
  network.add(nodes)
  const connections: number[] = []
  nodePositions.forEach((point, i) => {
    nodePositions.slice(i + 1).forEach(other => {
      if (point.distanceTo(other) < 1.1) connections.push(...point.toArray(), ...other.toArray())
    })
  })
  const connectionGeometry = new THREE.BufferGeometry()
  connectionGeometry.setAttribute('position', new THREE.Float32BufferAttribute(connections, 3))
  const connectionMaterial = new THREE.LineBasicMaterial({ color: 0x72956a, transparent: true, opacity: .12 })
  network.add(new THREE.LineSegments(connectionGeometry, connectionMaterial))

  const dustGeometry = new THREE.BufferGeometry()
  dustGeometry.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 75 }, (_, i) => [Math.sin(i * 17.3) * 3.5, Math.cos(i * 9.7) * 3, Math.sin(i * 3.1) * 2]).flat(), 3))
  const dustMaterial = new THREE.PointsMaterial({ color: 0x7d9a63, size: .027, transparent: true, opacity: .65, sizeAttenuation: true })
  world.add(new THREE.Points(dustGeometry, dustMaterial))

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
  let reducedMotion = motionPreference.matches
  let progress = 0
  let targetProgress = 0
  let pointerX = 0
  let pointerY = 0
  let width = 1
  let height = 1
  let visible = true
  let lastTime = 0
  let animationTime = 0
  const experience = element.closest('.nexus-experience')

  const resize = () => {
    width = element.clientWidth
    height = element.clientHeight
    if (!width || !height) return
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height)
  }
  const readScroll = () => {
    if (!experience) return
    const bounds = experience.getBoundingClientRect()
    targetProgress = THREE.MathUtils.clamp((88 - bounds.top) / Math.max(1, bounds.height - height), 0, 1)
  }
  const onPointer = (event: PointerEvent) => {
    pointerX = (event.clientX / window.innerWidth - .5) * 2
    pointerY = (event.clientY / window.innerHeight - .5) * 2
  }

  const render = (time: number) => {
    // Limit rendering to 40 fps, and avoid catch-up jumps after tab switching.
    if (time - lastTime < 25 && lastTime !== 0) return
    const delta = Math.min((time - lastTime) / 1000, .05)
    lastTime = time
    progress = reducedMotion ? 0 : props.paused ? progress : THREE.MathUtils.damp(progress, targetProgress, 5, delta)
    const mobile = width < 681
    if (!props.paused) animationTime += delta * .22
    const seconds = reducedMotion ? 0 : animationTime
    const expansion = THREE.MathUtils.smoothstep(progress, .25, .88)
    const crystalScale = THREE.MathUtils.lerp(1, .46, expansion)
    world.position.x = mobile ? 0 : camera.aspect * 1.83
    world.position.y = mobile ? -1.78 : -.05
    world.scale.setScalar(mobile ? .73 : .97)
    world.rotation.y = reducedMotion ? 0 : pointerX * .035
    world.rotation.x = reducedMotion ? 0 : pointerY * .025
    crystal.rotation.y = -.5 + progress * Math.PI * 1.45 + Math.sin(seconds) * .13
    crystal.rotation.z = -.09 + Math.sin(seconds * .7) * .035
    crystal.scale.setScalar(crystalScale)
    upper.position.y = expansion * .65
    lower.position.y = -expansion * .65
    crystal.position.y = Math.sin(seconds * 1.6) * .07
    network.rotation.set(progress * .3, seconds * .22 + progress * .8, -.12)
    network.scale.setScalar(THREE.MathUtils.lerp(.74, 1.1, expansion))
    nodeMaterial.transparent = true
    nodeMaterial.opacity = .035 + expansion * .9
    connectionMaterial.opacity = .008 + expansion * .32
    orbitGroup.rotation.y = seconds * .12 + progress * .6
    orbitGroup.rotation.z = progress * .4
    orbitMaterials.forEach((material, index) => { material.opacity = (.26 - index * .05) * (1 - expansion * .45) })
    renderer.render(scene, camera)
  }
  const updateLoop = () => {
    renderer.setAnimationLoop(null)
    lastTime = 0
    if (!visible || document.hidden) return
    if (reducedMotion || props.paused) render(0)
    else renderer.setAnimationLoop(render)
  }
  const onMotionChange = () => { reducedMotion = motionPreference.matches; updateLoop() }
  const stopMotionWatch = watch(() => props.paused, updateLoop)
  const observer = new IntersectionObserver(([entry]) => { visible = entry?.isIntersecting ?? false; updateLoop() }, { rootMargin: '120px' })
  if (experience) observer.observe(experience)
  const sizeObserver = new ResizeObserver(() => { resize(); readScroll(); if (reducedMotion) render(0) })
  sizeObserver.observe(element)
  window.addEventListener('scroll', readScroll, { passive: true })
  window.addEventListener('pointermove', onPointer, { passive: true })
  document.addEventListener('visibilitychange', updateLoop)
  motionPreference.addEventListener('change', onMotionChange)
  const onContextLost = (event: Event) => { event.preventDefault(); renderer.setAnimationLoop(null); ready.value = false }
  const onContextRestored = () => { ready.value = true; updateLoop() }
  renderer.domElement.addEventListener('webglcontextlost', onContextLost)
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored)
  resize()
  readScroll()
  updateLoop()
  ready.value = true

  cleanup = () => {
    renderer.setAnimationLoop(null)
    stopMotionWatch()
    observer.disconnect()
    sizeObserver.disconnect()
    window.removeEventListener('scroll', readScroll)
    window.removeEventListener('pointermove', onPointer)
    document.removeEventListener('visibilitychange', updateLoop)
    motionPreference.removeEventListener('change', onMotionChange)
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
    renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored)
    const geometries = new Set<THREE.BufferGeometry>()
    const materials = new Set<THREE.Material>()
    scene.traverse(object => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) {
        geometries.add(object.geometry)
        const list = Array.isArray(object.material) ? object.material : [object.material]
        list.forEach(material => materials.add(material))
      }
    })
    geometries.forEach(geometry => geometry.dispose())
    materials.forEach(material => material.dispose())
    nodes.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
  }
})

onBeforeUnmount(() => cleanup())
</script>

<template>
  <div ref="host" class="ethereum-scene" :class="{ 'scene-ready': ready }" aria-hidden="true">
    <div class="scene-halo" />
    <svg v-if="!ready" class="ethereum-fallback" viewBox="0 0 300 400" fill="none"><ellipse cx="150" cy="215" rx="135" ry="65" transform="rotate(-28 150 215)" stroke="#8aa27a" stroke-width=".6" /><path d="M150 35L65 200L150 245L235 200Z" fill="#2c5c45" /><path d="M150 35V245L235 200Z" fill="#6b8c66" /><path d="M65 220L150 360L235 220L150 265Z" fill="#234e3d" /><path d="M150 265V360L235 220Z" fill="#799774" /></svg>
    <span v-if="!ready" class="scene-fallback-note">ETHEREUM · CONNECTED BY TRUST</span>
  </div>
</template>

<style scoped>
.ethereum-scene { position: relative; width: 100%; height: 100%; pointer-events: none; }
.ethereum-scene :deep(canvas) { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; }
.scene-halo { position: absolute; width: 48%; aspect-ratio: 1; right: 1%; top: 50%; transform: translateY(-50%); border-radius: 50%; background: radial-gradient(ellipse, #d4dfb789 0%, #dde5ca52 40%, transparent 69%); }
.ethereum-fallback { position: absolute; width: 33%; height: 70%; right: 8%; top: 13%; }
.scene-fallback-note { position: absolute; bottom: 13%; right: 13%; font-size: 7px; letter-spacing: 1px; color: #7d8c72; }
@media (max-width: 680px) { .scene-halo { width: 100%; right: 0; top: 73%; }.ethereum-fallback { width: 62%; height: 43%; right: 19%; top: 53%; }.scene-fallback-note { right: 23%; bottom: 3%; } }
</style>
