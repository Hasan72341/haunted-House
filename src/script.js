import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import GUI from 'lil-gui'

/**
 * Base
 */
// Debug
// const gui = new GUI()

// Canvas
const canvas = document.querySelector('canvas.webgl')

// Scene
const scene = new THREE.Scene()

const fog = new THREE.Fog('#262837', 1, 15)
scene.fog = fog

const bushFunc = (bush2, str) => {

gui.add(bush2.position, 'x').min(-5).max(5).step(0.001).name(`${str} Position X`);
gui.add(bush2.position, 'y').min(0).max(5).step(0.001).name(`${str} Position Y`);
gui.add(bush2.position, 'z').min(-5).max(5).step(0.001).name(`${str} Position Z`);
gui.add(bush2.rotation, 'y').min(0).max(Math.PI * 2).step(0.001).name(`${str} Rotation Y`);
gui.add(bush2.scale, 'x').min(0.1).max(2).step(0.001).name(`${str} Scale X`);
gui.add(bush2.scale, 'y').min(0.1).max(2).step(0.001).name(`${str} Scale Y`);
gui.add(bush2.scale, 'z').min(0.1).max(2).step(0.001).name(`${str} Scale Z`);
}



/**
 * Textures
 */
const textureLoader = new THREE.TextureLoader()


const doorColorTexture = textureLoader.load('/textures/door/color.jpg')
const doorAlphaTexture = textureLoader.load('/textures/door/alpha.jpg')
const doorAmbientOcclusionTexture = textureLoader.load('/textures/door/ambientOcclusion.jpg')
const doorHeightTexture = textureLoader.load('/textures/door/height.jpg')
const doorNormalTexture = textureLoader.load('/textures/door/normal.jpg')
const doorMetalnessTexture = textureLoader.load('/textures/door/metalness.jpg')
const doorRoughnessTexture = textureLoader.load('/textures/door/roughness.jpg')


const bricksColorTexture = textureLoader.load('/textures/bricks/color.jpg')
const bricksAmbientOcclusionTexture = textureLoader.load('/textures/bricks/ambientOcclusion.jpg')
const bricksNormalTexture = textureLoader.load('/textures/bricks/normal.jpg')
const bricksRoughnessTexture = textureLoader.load('/textures/bricks/roughness.jpg')

const grassColorTexture = textureLoader.load('/textures/grass/color.jpg')
const grassAmbientOcclusionTexture = textureLoader.load('/textures/grass/ambientOcclusion.jpg')
const grassNormalTexture = textureLoader.load('/textures/grass/normal.jpg')
const grassRoughnessTexture = textureLoader.load('/textures/grass/roughness.jpg')


/**
 * House
 */ 
const house = new THREE.Group()
scene.add(house)

const walls = new THREE.Mesh(
    new THREE.BoxGeometry(4, 2.5, 4),
    new THREE.MeshStandardMaterial({ color: '#4e3728'
        , map: bricksColorTexture,
        aoMap: bricksAmbientOcclusionTexture,
        normalMap: bricksNormalTexture,
        roughnessMap: bricksRoughnessTexture
     })
)
walls.position.y = 2.5/2
walls.castShadow = true

house.add(walls)



// ghosts (configurable)
const DEFAULT_GHOST_COUNT = 6 // edit this default or use the GUI to change at runtime
const ghostColors = ['#ff00ff', '#00ff00', '#0000ff', '#ff8800', '#88ffea', '#ffd1ff']
let ghosts = []
let ghostParams = []

// GUI (runtime controls)
const gui = new GUI()
const ghostSettings = {
    count: DEFAULT_GHOST_COUNT,
    shadows: true
}

function recreateGhosts() {
    // remove existing ghosts from scene
    ghosts.forEach(g => scene.remove(g))
    ghosts = []

    // ensure params array has entries for each ghost
    for (let i = 0; i < ghostSettings.count; i++) {
        if (!ghostParams[i]) {
            ghostParams[i] = {
                speed: 0.2 + i * 0.05,
                radius: 4 + i * 1.5,
                offset: Math.random() * Math.PI * 2,
                heightMult: 3 + i * 0.5,
                baseHeight: 0.1 + i * 0.05,
                color: ghostColors[i % ghostColors.length]
            }
        }
    }

    for (let i = 0; i < ghostSettings.count; i++) {
        const p = ghostParams[i]
        const color = p.color || ghostColors[i % ghostColors.length]
        const ghost = new THREE.PointLight(color, 2, 3)
        ghost.castShadow = !!ghostSettings.shadows
        if (ghost.castShadow) {
            // default map size, overridable by quality settings
            ghost.shadow.mapSize.width = 256
            ghost.shadow.mapSize.height = 256
            ghost.shadow.camera.near = 0.1
            ghost.shadow.camera.far = 20
        }
        scene.add(ghost)
        ghosts.push(ghost)
    }
}

// initial creation
recreateGhosts()

// GUI controls
gui.add(ghostSettings, 'count').min(0).max(20).step(1).name('Ghost Count').onChange(recreateGhosts)
gui.add(ghostSettings, 'shadows').name('Ghost Shadows').onChange(() => {
    // just recreate to apply shadow settings
    recreateGhosts()
})

// per-ghost params and utilities
const ghostFolder = gui.addFolder('Ghosts')
const qualitySettings = { quality: 'medium' }

function applyQuality() {
    const q = qualitySettings.quality
    const size = q === 'low' ? 128 : q === 'high' ? 1024 : 256
    ghosts.forEach(g => {
        if (g.castShadow) {
            g.shadow.mapSize.width = size
            g.shadow.mapSize.height = size
            // flag to update
            if (g.shadow.map) g.shadow.map.dispose()
        }
    })
}

function randomizeGhosts() {
    for (let i = 0; i < ghostSettings.count; i++) {
        ghostParams[i] = {
            speed: 0.1 + Math.random() * 0.8,
            radius: 2 + Math.random() * 10,
            offset: Math.random() * Math.PI * 2,
            heightMult: 1 + Math.random() * 4,
            baseHeight: 0.05 + Math.random() * 0.8,
            color: '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')
        }
    }
    recreateGhosts()
    applyQuality()
}

function resetGhosts() {
    ghostParams = []
    recreateGhosts()
    applyQuality()
}

ghostFolder.add({ randomize: randomizeGhosts }, 'randomize').name('Randomize')
ghostFolder.add({ reset: resetGhosts }, 'reset').name('Reset Defaults')
ghostFolder.open()

// Per-ghost editor
const perGhost = {
    selected: 0,
    speed: 0.2,
    radius: 4,
    offset: 0,
    heightMult: 3,
    baseHeight: 0.1,
    color: ghostColors[0]
}

function syncSelectedToParams() {
    const i = Math.max(0, Math.min(ghostSettings.count - 1, perGhost.selected))
    if (!ghostParams[i]) {
        // ensure there's a param entry
        ghostParams[i] = {
            speed: 0.2 + i * 0.05,
            radius: 4 + i * 1.5,
            offset: Math.random() * Math.PI * 2,
            heightMult: 3 + i * 0.5,
            baseHeight: 0.1 + i * 0.05,
            color: ghostColors[i % ghostColors.length]
        }
    }
    const p = ghostParams[i]
    perGhost.speed = p.speed
    perGhost.radius = p.radius
    perGhost.offset = p.offset
    perGhost.heightMult = p.heightMult
    perGhost.baseHeight = p.baseHeight
    perGhost.color = p.color
}

function writeParamsFromEditor() {
    const i = Math.max(0, Math.min(ghostSettings.count - 1, perGhost.selected))
    ghostParams[i] = {
        speed: perGhost.speed,
        radius: perGhost.radius,
        offset: perGhost.offset,
        heightMult: perGhost.heightMult,
        baseHeight: perGhost.baseHeight,
        color: perGhost.color
    }
    // update the actual light color immediately if exists
    if (ghosts[i]) ghosts[i].color.set(perGhost.color)
}

const editorFolder = gui.addFolder('Edit Ghost')
editorFolder.add(perGhost, 'selected').min(0).max(19).step(1).name('Ghost Index').onChange(() => { syncSelectedToParams() })
editorFolder.add(perGhost, 'speed').min(0).max(2).step(0.01).onChange(writeParamsFromEditor)
editorFolder.add(perGhost, 'radius').min(0).max(20).step(0.1).onChange(writeParamsFromEditor)
editorFolder.add(perGhost, 'offset').min(0).max(Math.PI * 2).step(0.01).onChange(writeParamsFromEditor)
editorFolder.add(perGhost, 'heightMult').min(0).max(10).step(0.1).onChange(writeParamsFromEditor)
editorFolder.add(perGhost, 'baseHeight').min(0).max(2).step(0.01).onChange(writeParamsFromEditor)
editorFolder.addColor(perGhost, 'color').onChange(writeParamsFromEditor)
editorFolder.open()

// initialize editor values
syncSelectedToParams()

const qualityFolder = gui.addFolder('Quality')
qualityFolder.add(qualitySettings, 'quality', ['low', 'medium', 'high']).name('Shadow Quality').onChange(applyQuality)
qualityFolder.open()

// toggle GUI with 'G'
window.addEventListener('keydown', (e) => {
    if (e.key && e.key.toLowerCase() === 'g') {
        const el = gui.domElement
        if (el.style.display === 'none') el.style.display = ''
        else el.style.display = 'none'
    }
})


// Floor
const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshStandardMaterial({ color: '#a9c388' 
        , map: grassColorTexture,
        aoMap: grassAmbientOcclusionTexture,
        normalMap: grassNormalTexture,
        roughnessMap: grassRoughnessTexture
    })
)


floor.rotation.x = - Math.PI * 0.5
floor.position.y = 0

floor.receiveShadow = true
scene.add(floor)




//roof
const roof = new THREE.Mesh(
    new THREE.ConeGeometry(3, 1, 4),
    new THREE.MeshStandardMaterial({ color: '#ab5050' })
)

roof.position.y = 3
roof.rotation.y = Math.PI * 0.25
roof.castShadow = true

house.add(roof)


//door
const door = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1.5),
    new THREE.MeshStandardMaterial({
        color: '#3b1919',
        side: THREE.DoubleSide
        , map: doorColorTexture,
        aoMap: doorAmbientOcclusionTexture,
        transparent: true,
        alphaMap: doorAlphaTexture
        , normalMap: doorNormalTexture,
        displacementMap: doorHeightTexture,
        metalnessMap: doorMetalnessTexture,
        roughnessMap: doorRoughnessTexture

    })
)

door.position.set(0, 1.5/2, 2.001)


house.add(door)


//bush

const bushGeometry = new THREE.SphereGeometry(0.5, 16, 16)
const bushMaterial = new THREE.MeshStandardMaterial({ color: '#70d022' })

const Bush1 = new THREE.Mesh(bushGeometry, bushMaterial)

Bush1.castShadow = true

house.add(Bush1)

Bush1.position.x = 1.5
Bush1.position.y = 0.3
Bush1.position.z = 2.5



const bush2 = new THREE.Mesh(bushGeometry, bushMaterial)
house.add(bush2)

bush2.position.set(1.927,0,2.787)
bush2.scale.set(0.622, 0.902, 0.412)
bush2.castShadow = true

const bush3 = new THREE.Mesh(bushGeometry, bushMaterial)
house.add(bush3)
bush3.position.set(-1.146,0.083,2.173)
bush3.castShadow = true


const bush4 = new THREE.Mesh(bushGeometry, bushMaterial)
house.add(bush4)
bush4.position.set(-1.515,0,2.419)
bush4.scale.set(0.739,0.575,0.482)
bush4.castShadow = true




//graves
const graves = new THREE.Group()

const graveGeometry = new THREE.BoxGeometry(0.6, 0.8, 0.2)
const graveMaterial = new THREE.MeshStandardMaterial({ color: '#b2b2b2' })

for (let i = 0; i < 50; i++)
{
    const grave = new THREE.Mesh(graveGeometry, graveMaterial)
    const angle = Math.random() * Math.PI * 2
    const A = 3.5 + Math.random() * 6
    grave.position.x = A*Math.cos(angle) 
    grave.position.z = A*Math.sin(angle)
    grave.position.y = 0.3 + (Math.random() * 0.2)/2
    grave.rotation.y = (Math.random() - 0.5) * Math.PI * 0.1
    grave.rotation.x = (Math.random() - 0.5) * Math.PI * 0.1
    grave.rotation.z = (Math.random() - 0.5) * Math.PI * 0.1
    grave.castShadow = true

    graves.add(grave)
}

//uv

door.geometry.setAttribute('uv2', new THREE.BufferAttribute(door.geometry.attributes.uv.array, 2))
walls.geometry.setAttribute('uv2', new THREE.BufferAttribute(walls.geometry.attributes.uv.array, 2))
floor.geometry.setAttribute('uv2', new THREE.BufferAttribute(floor.geometry.attributes.uv.array, 2))


scene.add(graves)

//grass

grassColorTexture.repeat.set(8,8)
grassAmbientOcclusionTexture.repeat.set(8,8)
grassNormalTexture.repeat.set(8,8)
grassRoughnessTexture.repeat.set(8,8)

grassColorTexture.wrapS = THREE.RepeatWrapping
grassColorTexture.wrapT = THREE.RepeatWrapping
grassAmbientOcclusionTexture.wrapS = THREE.RepeatWrapping
grassAmbientOcclusionTexture.wrapT = THREE.RepeatWrapping
grassNormalTexture.wrapS = THREE.RepeatWrapping
grassNormalTexture.wrapT = THREE.RepeatWrapping
grassRoughnessTexture.wrapS = THREE.RepeatWrapping
grassRoughnessTexture.wrapT = THREE.RepeatWrapping

/**
 * Lights
 */
// Ambient light
const ambientLight = new THREE.AmbientLight('#afcefd', 0.12)
// gui.add(ambientLight, 'intensity').min(0).max(1).step(0.001)
scene.add(ambientLight)

// Directional light
const moonLight = new THREE.DirectionalLight('#afcefd', 0.12)
moonLight.position.set(4, 5, - 2)
// gui.add(moonLight, 'intensity').min(0).max(1).step(0.001)
// gui.add(moonLight.position, 'x').min(- 5).max(5).step(0.001)
// gui.add(moonLight.position, 'y').min(- 5).max(5).step(0.001)
// gui.add(moonLight.position, 'z').min(- 5).max(5).step(0.001)
scene.add(moonLight)
//doorlight
const doorLight = new THREE.PointLight('#ff8400', 3, 7)
doorLight.position.set(0, 2.2, 2.7)
house.add(doorLight)

doorLight.castShadow = true
moonLight.castShadow = true

/**
 * Sizes
 */
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
}

window.addEventListener('resize', () =>
{
    // Update sizes
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight

    // Update camera
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()

    // Update renderer
    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

/**
 * Camera
 */
// Base camera
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100)
camera.position.x = 4
camera.position.y = 2
camera.position.z = 5
scene.add(camera)

// Controls
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
    canvas: canvas
})
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setClearColor('#262837')
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap

/**
 * Animate
 */
const clock = new THREE.Clock()

const tick = () =>
{
    const elapsedTime = clock.getElapsedTime()


    // animate ghosts
    const t = elapsedTime
    ghosts.forEach((g, i) => {
        // vary speed and radius per ghost using ghostParams
        const p = ghostParams[i] || {
            speed: 0.2 + i * 0.05,
            radius: 4 + i * 1.5,
            offset: i,
            heightMult: 3 + i * 0.5,
            baseHeight: 0.1 + i * 0.1,
            color: ghostColors[i % ghostColors.length]
        }
        const angle = t * (i % 2 === 0 ? 1 : -1) * p.speed
        g.position.x = Math.cos(angle + p.offset) * p.radius
        g.position.z = Math.sin(angle + p.offset) * p.radius
        g.position.y = Math.abs(Math.sin(t * p.heightMult + p.offset)) + p.baseHeight
        // apply color live if changed
        if (p.color && g.color) g.color.set(p.color)
    })

    // Update controls
    controls.update()

    // Render
    renderer.render(scene, camera)

    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

tick()