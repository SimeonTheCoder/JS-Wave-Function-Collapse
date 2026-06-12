import * as THREE from 'three';
import { OrbitControls } from 'https://unpkg.com/three@0.179.1/examples/jsm/controls/OrbitControls.js';
import { FBXLoader } from 'https://unpkg.com/three@0.179.1/examples/jsm/loaders/FBXLoader.js';

const manager = new THREE.LoadingManager();
const loader = new FBXLoader(manager);

// THIS is the magic line
manager.setURLModifier((url) => {
	return './assets/' + url.split(/[/\\]/).pop();
});

export default async function renderCity(matrix, colors) {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color(0x87ceeb);

	const camera = new THREE.PerspectiveCamera(
		60,
		window.innerWidth / window.innerHeight,
		0.1,
		1000,
	);

	const renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setSize(window.innerWidth - 20, window.innerHeight - 20);
	renderer.shadowMap.enabled = true;

	document.body.appendChild(renderer.domElement);

	const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
	scene.add(ambientLight);

	const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
	directionalLight.position.set(20, 30, 20);
	directionalLight.castShadow = true;
	scene.add(directionalLight);

	scene.add(new THREE.AxesHelper(500));

	const cellSize = 2;
	const gap = 0.3;
	const spacing = cellSize + gap;

	const rows = matrix.length;
	const cols = matrix[0].length;

	const cityWidth = cols * spacing;
	const cityDepth = rows * spacing;

	const offsetX = -(cityWidth - spacing) / 2;
	const offsetZ = -(cityDepth - spacing) / 2;

	const planeGeometry = new THREE.PlaneGeometry(spacing, spacing);

	// -----------------------
	// Load FBX
	// -----------------------

	const buildingPrefab = await new Promise((resolve, reject) => {
		loader.load(
			'./model.fbx',
			(object) => {
				object.scale.setScalar(0.01);

				const box = new THREE.Box3().setFromObject(object);
				const center = box.getCenter(new THREE.Vector3());

				// center X/Z
				object.position.x -= center.x;
				object.position.z -= center.z;

				// align bottom to ground
				object.position.y -= box.min.y;

				object.traverse((child) => {
					if (child.isMesh) {
						child.castShadow = true;
						child.receiveShadow = true;

						const mat = child.material;

						if (mat) {
							mat.transparent = false;
							mat.opacity = 1;

							// kill accidental alpha maps
							if ('alphaMap' in mat) mat.alphaMap = null;

							mat.depthWrite = true;
							mat.depthTest = true;

							mat.needsUpdate = true;
						}
					}
				});

				resolve(object);
			},
			undefined,
			reject,
		);
	});

	// Measure height AFTER centering
	const buildingHeight = new THREE.Box3()
		.setFromObject(buildingPrefab)
		.getSize(new THREE.Vector3()).y;

	console.log('Building height:', buildingHeight);

	// -----------------------
	// Materials
	// -----------------------

	const materials = colors.map(
		(color) =>
			new THREE.MeshStandardMaterial({
				color,
			}),
	);

	generateGround();
	generateCity();

	camera.position.set(15, 15, 15);

	const controls = new OrbitControls(camera, renderer.domElement);
	controls.target.set(0, 0, 0);
	controls.enableDamping = true;

	window.addEventListener('resize', () => {
		camera.aspect = window.innerWidth / window.innerHeight;
		camera.updateProjectionMatrix();

		renderer.setSize(window.innerWidth, window.innerHeight);
	});

	animate();

	// ============================================================
	// Ground
	// ============================================================

	function generateGround() {
		const groundGeometry = new THREE.PlaneGeometry(
			cityWidth + 4,
			cityDepth + 4,
		);

		const groundMaterial = new THREE.MeshStandardMaterial({
			color: 0xcccccc,
		});

		const ground = new THREE.Mesh(groundGeometry, groundMaterial);

		ground.rotation.x = -Math.PI / 2;
		ground.receiveShadow = true;

		scene.add(ground);
	}

	// ============================================================
	// City
	// ============================================================

	function generateCity() {
		const dummy = new THREE.Object3D();

		let roadCount = 0;

		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				if (matrix[row][col] === 1) {
					roadCount++;
				}
			}
		}

		const roads = new THREE.InstancedMesh(
			planeGeometry,
			materials[0],
			roadCount,
		);

		roads.receiveShadow = true;

		scene.add(roads);

		let roadIndex = 0;

		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const prefabId = matrix[row][col];

				if (prefabId === 0) continue;

				const x = col * spacing + offsetX;
				const z = row * spacing + offsetZ;

				// Roads
				if (prefabId === 1) {
					dummy.position.set(x, 0.05, z);
					dummy.rotation.set(-Math.PI / 2, 0, 0);
					dummy.scale.set(1, 1, 1);

					dummy.updateMatrix();

					roads.setMatrixAt(roadIndex++, dummy.matrix);

					continue;
				}

				// Buildings
				const floors = Math.floor(Math.random() * 5) + 1;

				for (let floor = 0; floor < floors; floor++) {
					const section = buildingPrefab.clone(true);

					section.position.set(x, floor * buildingHeight, z);

					scene.add(section);
				}
			}
		}

		roads.instanceMatrix.needsUpdate = true;
	}

	// ============================================================
	// Render Loop
	// ============================================================

	function animate() {
		requestAnimationFrame(animate);

		controls.update();

		renderer.render(scene, camera);
	}
}
