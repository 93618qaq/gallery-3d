import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { OrbitControls } from './lib/OrbitControls.js';

const positionButtons = document.querySelectorAll('[data-v]');
const lampButton = document.querySelector('#lamp');
const plainButton = document.querySelector('#plain');
const spinButton = document.querySelector('#spin');
const status = document.querySelector('#msg');

function direction(yaw, elevation) {
    const theta = THREE.MathUtils.degToRad(yaw);
    const phi = THREE.MathUtils.degToRad(elevation);
    return new THREE.Vector3(
        Math.sin(theta) * Math.cos(phi),
        Math.sin(phi),
        Math.cos(theta) * Math.cos(phi)
    );
}

export async function startViewer(mountGalleryStage) {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    document.body.append(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.005, 20);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minDistance = 0.14;
    controls.maxDistance = 1.6;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    const oldMaterials = new Map();
    const clay = new THREE.MeshStandardMaterial({ color: 0xb9b4ac, roughness: 0.78 });

    try {
        const settings = {"model": "model.glb", "rotation": [-0.02208192360621912, 0.993936485203952, -0.04054638906408606, -0.09979299757060674], "scale": 0.22524483134535248, "offset": [-0.00702312199879332, 0.14053463725009419, -0.009404515604302366]};
        const { scene: artwork } = await new GLTFLoader().loadAsync(settings.model);
        artwork.quaternion.fromArray(settings.rotation);
        artwork.scale.setScalar(settings.scale);
        artwork.position.fromArray(settings.offset);
        scene.add(artwork);
        artwork.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(artwork, true);
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        const targetAt = (x, y, z) => [
            center.x + size.x * x,
            bounds.min.y + size.y * y,
            center.z + size.z * z
        ];
        const views = {
            home: [targetAt(0, 0.53, 0), 0, 14, 0.66],
            face: [targetAt(0.25, 0.80, .02), 0, 12, 0.31],
            remote: [targetAt(0.29, 0.63, .23), 30, 24, 0.37],
            tv: [targetAt(-0.25, 0.80, .02), 8, 13, 0.33],
            switch: [targetAt(0.32, 0.36, .03), 82, 14, 0.34],
            back: [targetAt(0, 0.48, -.12), 180, 14, 0.66],
            feet: [targetAt(0, 0.16, .09), 26, 7, 0.46],
            ...settings.views
        };
        const showView = (name) => {
            const [target, yaw, elevation, distance] = views[name];
            const multiplier = Math.max(1, 0.9 / camera.aspect);
            controls.autoRotate = false;
            spinButton.setAttribute('aria-pressed', 'false');
            controls.target.fromArray(target);
            camera.position.copy(controls.target).addScaledVector(
                direction(yaw, elevation), Math.min(distance * multiplier, controls.maxDistance)
            );
            controls.update();
        };
        showView('home');
        const pedestal = mountGalleryStage(THREE, scene, renderer, camera, artwork);

        artwork.traverse(object => {
            if (object.isMesh) oldMaterials.set(object, object.material);
        });
        for (const button of positionButtons) {
            button.addEventListener('click', () => showView(button.dataset.v));
        }
        spinButton.addEventListener('click', () => {
            controls.autoRotate = !controls.autoRotate;
            spinButton.setAttribute('aria-pressed', String(controls.autoRotate));
        });
        plainButton.addEventListener('click', () => {
            const on = plainButton.getAttribute('aria-pressed') !== 'true';
            plainButton.setAttribute('aria-pressed', String(on));
            for (const [object, material] of oldMaterials) object.material = on ? clay : material;
        });

        const reference = {"pos": [0.049764737126145306, 0.2788201136986967, 0.04473739213212362], "R": [0.5665611812265894, -0.20122217673053425, 0.79907325291174, -0.02620258665514511, 0.9648361642330975, 0.2615427319589412, -0.8236029701134588, -0.16911774531311277, 0.5413661753753204], "fov": 63.9876511326103, "w": 720, "h": 1280};
        const scanRotation = new THREE.Quaternion().fromArray([0.0025185011196111095, 0.9947933450962624, -0.01748374350152818, -0.10037019685878813]);
        const scanOffset = new THREE.Vector3().fromArray([0.0008161819203086634, 0.14641387200671582, -0.003409899942724634]);
        const texture = await new THREE.TextureLoader().loadAsync('./tv-interior-a195.png');
        texture.colorSpace = THREE.SRGBColorSpace;
        const warmLight = { value: 0 };
        const worldToReference = new THREE.Matrix4().set(
            reference.R[0], reference.R[3], reference.R[6], 0,
            reference.R[1], reference.R[4], reference.R[7], 0,
            reference.R[2], reference.R[5], reference.R[8], 0,
            0, 0, 0, 1
        );
        worldToReference.multiply(
            new THREE.Matrix4().makeTranslation(...reference.pos.map(value => -value))
        );
        const transform = new THREE.Matrix4().compose(
            scanOffset, scanRotation, new THREE.Vector3().setScalar(settings.scale)
        );
        transform.multiply(artwork.matrixWorld.clone().invert());
        worldToReference.multiply(transform);
        const chairView = {"pos": [-0.16651661868769851, 0.23173122327268017, 0.045712274825648616], "R": [0.2850694388232742, 0.44133417639928363, -0.8508581314126002, -0.05178251783416629, 0.8934859188113687, 0.44609582348701937, 0.9571070921771192, -0.08310870969862925, 0.2775589243322794], "fov": 42.1631017860456, "w": 720, "h": 405};
        const chairTexture = await new THREE.TextureLoader().loadAsync('./chair-back-b115.png');
        chairTexture.colorSpace = THREE.SRGBColorSpace;
        const chairReference = new THREE.Matrix4().set(
            chairView.R[0], chairView.R[3], chairView.R[6], 0,
            chairView.R[1], chairView.R[4], chairView.R[7], 0,
            chairView.R[2], chairView.R[5], chairView.R[8], 0,
            0, 0, 0, 1
        );
        chairReference.multiply(new THREE.Matrix4().makeTranslation(...chairView.pos.map(value => -value)));
        chairReference.multiply(transform);
        const chairFocalLength = 360 / Math.tan(THREE.MathUtils.degToRad(chairView.fov / 2));
        const focalLength = 640 / Math.tan(THREE.MathUtils.degToRad(reference.fov / 2));

        for (const material of new Set(oldMaterials.values())) {
            material.onBeforeCompile = shader => {
                shader.uniforms.tvReference = { value: worldToReference };
                shader.uniforms.tvFocalLength = { value: focalLength };
                shader.uniforms.tvPhotograph = { value: texture };
                shader.uniforms.tvWarmLight = warmLight;
                shader.uniforms.chairReference = { value: chairReference };
                shader.uniforms.chairFocalLength = { value: chairFocalLength };
                shader.uniforms.chairPhotograph = { value: chairTexture };
                shader.vertexShader = shader.vertexShader
                    .replace('#include <common>', `#include <common>
                        uniform mat4 tvReference;
                        uniform mat4 chairReference;
                        varying vec3 tvCameraPoint;
                        varying vec3 chairCameraPoint;`)
                    .replace('#include <project_vertex>', `#include <project_vertex>
                        vec4 scanPoint = modelMatrix * vec4(transformed, 1.0);
                        tvCameraPoint = (tvReference * scanPoint).xyz;
                        chairCameraPoint = (chairReference * scanPoint).xyz;`);
                shader.fragmentShader = shader.fragmentShader
                    .replace('#include <common>', `#include <common>
                        uniform sampler2D tvPhotograph;
                        uniform float tvFocalLength;
                        uniform float tvWarmLight;
                        uniform float chairFocalLength;
                        uniform sampler2D chairPhotograph;
                        varying vec3 tvCameraPoint;
                        varying vec3 chairCameraPoint;`)
                    .replace('#include <opaque_fragment>', `
                        float tvDepth = -tvCameraPoint.z;
                        if (tvDepth > 0.121 && tvDepth < 0.153) {
                            vec2 tvPixel = vec2(360., 640.)
                                + vec2(tvCameraPoint.x, -tvCameraPoint.y) * tvFocalLength / tvDepth;
                            vec2 tvUV = (tvPixel - vec2(219., 389.)) / vec2(204., 187.);
                            if (all(greaterThan(tvUV, vec2(0.))) && all(lessThan(tvUV, vec2(1.)))) {
                                vec4 photo = texture2D(tvPhotograph, vec2(tvUV.x, 1. - tvUV.y));
                                float inside = smoothstep(.121, .124, tvDepth) *
                                    (1. - smoothstep(.1515, .153, tvDepth));
                                vec2 lightOffset = tvUV - vec2(.19, .32);
                                float spill = exp(-12. * dot(lightOffset, lightOffset));
                                vec3 litPhoto = pow(photo.rgb, vec3(.73)) * vec3(2.05, 1.78, .87)
                                    + vec3(.26, .21, .045) * spill;
                                vec3 color = mix(photo.rgb * .88, litPhoto, tvWarmLight);
                                outgoingLight = mix(outgoingLight, color, inside * photo.a);
                            }
                        }
                        float chairDepth = -chairCameraPoint.z;
                        if (chairDepth > .109 && chairDepth < .189) {
                            vec2 chairPixel = vec2(640., 360.)
                                + vec2(chairCameraPoint.x, -chairCameraPoint.y) * chairFocalLength / chairDepth;
                            vec2 chairUV = (chairPixel - vec2(163., 150.)) / vec2(294., 220.);
                            if (all(greaterThan(chairUV, vec2(0.))) && all(lessThan(chairUV, vec2(1.)))) {
                                float expectedDepth = .118 + (chairPixel.x - 160.) * .000215;
                                float nearBack = 1. - smoothstep(.003, .011, abs(chairDepth - expectedDepth));
                                vec4 detail = texture2D(chairPhotograph, vec2(chairUV.x, 1. - chairUV.y));
                                outgoingLight = mix(outgoingLight, detail.rgb * .75, detail.a * nearBack);
                            }
                        }
                        #include <opaque_fragment>`);
            };
            material.customProgramCacheKey = () => 'tv-interior-and-chair-back';
            material.needsUpdate = true;
        }
        lampButton.disabled = false;
        lampButton.hidden = false;
        lampButton.addEventListener('click', () => {
            const on = lampButton.getAttribute('aria-pressed') !== 'true';
            warmLight.value = Number(on);
            lampButton.setAttribute('aria-pressed', String(on));
            lampButton.textContent = on ? '關電視燈' : '開電視燈';
        });
        if (new URLSearchParams(location.search).get('tv') === 'on') lampButton.click();
        // The matched-view camera uses the same artwork and lighting at the original lens framing.
        if (new URLSearchParams(location.search).has('match')) {
            document.querySelector('[data-v="tv"]').click();
        }
        if (new URLSearchParams(location.search).has('feet')) showView('feet');
        window.__dbg = { renderer, camera, scene, artwork, controls, pedestal, showView };
        status.textContent = '拖曳旋轉・雙指或滾輪縮放';
        window.addEventListener('resize', () => {
            camera.aspect = innerWidth / innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(innerWidth, innerHeight);
        });
        renderer.setAnimationLoop(() => {
            controls.update();
            renderer.render(scene, camera);
        });
    } catch (error) {
        status.textContent = '模型載入失敗，請重新整理。';
        console.error(error);
    }
}
