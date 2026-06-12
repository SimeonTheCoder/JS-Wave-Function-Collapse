import * as THREE from 'three';
import { OrbitControls } from 'https://unpkg.com/three@0.179.1/examples/jsm/controls/OrbitControls.js';
import { FBXLoader } from 'https://unpkg.com/three@0.179.1/examples/jsm/loaders/FBXLoader.js';

const cityGrid = [
	[2, 1, 4, 3, 1, 2],
	[1, 1, 1, 1, 1, 4],
	[4, 1, 2, 3, 1, 1],
	[1, 1, 1, 1, 4, 0],
	[2, 3, 0, 1, 2, 4],
	[4, 1, 1, 1, 5, 0],
];
const colors = [
	0x676767, //pavement
	0x00ff00, // green
	0xff0000, // red
	0x0000ff, // blue
	0xff69b4, // pink
];

// renderCity(cityGrid, colors);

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

	const cellSize = 2;
	const gap = 0.3;
	const spacing = cellSize + gap;

	const rows = matrix.length;
	const cols = matrix[0].length;

	const cityWidth = cols * spacing;
	const cityDepth = rows * spacing;

	const offsetX = -(cityWidth - spacing) / 2;
	const offsetZ = -(cityDepth - spacing) / 2;

	const defaultHeight = 1;

	const planeGeometry = new THREE.PlaneGeometry(spacing, spacing);

	let cellGeometry = new THREE.BoxGeometry(cellSize, defaultHeight, cellSize);

	const loader = new FBXLoader();
	await loader.load('./model.fbx', (object) => {
		console.log(object);

		object.scale.setScalar(0.01);

		const box = new THREE.Box3().setFromObject(object);
		const center = box.getCenter(new THREE.Vector3());

		object.position.sub(center); // 👈 this is the magic violence

		const box2 = new THREE.Box3().setFromObject(object);

		console.log(box2.min);
		console.log(box2.max);
		console.log(box2.getSize(new THREE.Vector3()));

		object.traverse((child) => {
			if (child.isMesh) {
				console.log('mesh', child);
				console.log('geometry', child.geometry);
				console.log('material', child.material);
				cellGeometry = child.geometry;
			}

			child.material = new THREE.MeshPhysicalMaterial({
				color: 0xcccccc,
			});
		});

		scene.add(object);
	});

	scene.add(new THREE.AxesHelper(500));

	const materials = colors.map(
		(c, i) =>
			new THREE.MeshStandardMaterial({
				color: colors[i],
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

	function generateCity() {
		const dummy = new THREE.Object3D();

		// Count instances first
		let roadCount = 0;
		const buildingCounts = new Array(materials.length).fill(0);

		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const prefabId = matrix[row][col];

				if (prefabId === 0) continue;

				if (prefabId === 1) {
					roadCount++;
					continue;
				}

				const height = Math.floor(Math.random() * 5) + 1;
				buildingCounts[prefabId - 1] += height;
			}
		}

		// Roads
		const roadMaterial = materials[0];
		const roads = new THREE.InstancedMesh(
			planeGeometry,
			roadMaterial,
			roadCount,
		);

		roads.receiveShadow = true;

		// Buildings
		const buildingMeshes = {};

		for (let i = 1; i < materials.length; i++) {
			if (buildingCounts[i] === 0) continue;

			const mesh = new THREE.InstancedMesh(
				cellGeometry,
				materials[i],
				buildingCounts[i],
			);

			mesh.castShadow = true;
			mesh.receiveShadow = true;

			buildingMeshes[i] = {
				mesh,
				index: 0,
			};

			scene.add(mesh);
		}

		scene.add(roads);

		let roadIndex = 0;

		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const prefabId = matrix[row][col];

				if (prefabId === 0) continue;

				const x = col * spacing + offsetX;
				const z = row * spacing + offsetZ;

				if (prefabId === 1) {
					dummy.position.set(x, 0.1, z);
					dummy.rotation.set(-Math.PI / 2, 0, 0);
					dummy.scale.set(1, 1, 1);

					dummy.updateMatrix();

					roads.setMatrixAt(roadIndex++, dummy.matrix);
					continue;
				}

				const floors = Math.floor(Math.random() * 5) + 1;

				const entry = buildingMeshes[prefabId - 1];

				for (let floor = 0; floor < floors; floor++) {
					dummy.position.set(x, defaultHeight / 2 + floor, z);

					dummy.rotation.set(0, 0, 0);
					dummy.scale.set(1, 1, 1);

					dummy.updateMatrix();

					entry.mesh.setMatrixAt(entry.index++, dummy.matrix);
				}
			}
		}

		roads.instanceMatrix.needsUpdate = true;

		for (const key in buildingMeshes) {
			buildingMeshes[key].mesh.instanceMatrix.needsUpdate = true;
		}
	}

	function animate() {
		requestAnimationFrame(animate);

		controls.update();
		renderer.render(scene, camera);
	}
}
// scene.background = new THREE.Color(0x87ceeb);

// const camera = new THREE.PerspectiveCamera(
//     60,
//     window.innerWidth / window.innerHeight,
//     0.1,
//     1000,
// );

// const renderer = new THREE.WebGLRenderer({ antialias: true });
// renderer.setSize(window.innerWidth - 20, window.innerHeight - 20);
// renderer.shadowMap.enabled = true;
// document.body.appendChild(renderer.domElement);

// const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
// scene.add(ambientLight);

// const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
// directionalLight.position.set(20, 30, 20);
// directionalLight.castShadow = true;
// scene.add(directionalLight);

// const cityGrid = [
//     [2, 1, 4, 3, 1, 2],
//     [1, 1, 1, 1, 1, 4],
//     [4, 1, 2, 3, 1, 1],
//     [1, 1, 1, 1, 4, 0],
//     [2, 3, 0, 1, 2, 4],
//     [4, 1, 1, 1, 5, 0],
// ];

// const cellSize = 2;
// const gap = 0.3;
// const spacing = cellSize + gap;

// const rows = cityGrid.length;
// const cols = cityGrid[0].length;

// const cityWidth = cols * spacing;
// const cityDepth = rows * spacing;

// const offsetX = -(cityWidth - spacing) / 2;
// const offsetZ = -(cityDepth - spacing) / 2;

// const groundGeometry = new THREE.PlaneGeometry(cityWidth + 4, cityDepth + 4);

// const groundMaterial = new THREE.MeshStandardMaterial({
//     color: 0xcccccc,
// });

// const ground = new THREE.Mesh(groundGeometry, groundMaterial);

// ground.rotation.x = -Math.PI / 2;
// ground.receiveShadow = true;
// scene.add(ground);

// const gridHelper = new THREE.GridHelper(
//     Math.max(cityWidth, cityDepth) + 4,
//     Math.max(rows, cols) + 2
// );
// scene.add(gridHelper);

// for (let row = 0; row < rows; row++) {
//     for (let col = 0; col < cols; col++) {
//         const prefabId = cityGrid[row][col];

//         if (prefabId === 0) continue;
//         if (prefabId === 1) {
//             const geometry = new THREE.PlaneGeometry(spacing, spacing);
//             const material = new THREE.MeshStandardMaterial({
//                 color: colors[prefabId],
//             });
//             const road = new THREE.Mesh(geometry, material);
//             road.receiveShadow = true;
//             road.rotation.x = -Math.PI / 2;

//             road.position.set(
//                 col * spacing + offsetX,
//                 0.1,
//                 row * spacing + offsetZ,
//             );

//             scene.add(road);
//             continue;
//         }

//         const height = Math.floor(Math.random() * 5) + 1;

//         for (let floor = 0; floor < height; floor++) {
//             const defaultHeight = 1;
//             const geometry = new THREE.BoxGeometry(
//                 cellSize,
//                 defaultHeight,
//                 cellSize,
//             );

//             const material = new THREE.MeshStandardMaterial({
//                 color: colors[prefabId],
//             });

//             const building = new THREE.Mesh(geometry, material);

//             building.castShadow = true;
//             building.receiveShadow = true;

//             building.position.set(
//                 col * spacing + offsetX,
//                 defaultHeight / 2 + floor,
//                 row * spacing + offsetZ,
//             );

//             scene.add(building);
//         }
//     }
// }

// // ----------------------
// // Camera
// // ----------------------

// camera.position.set(15, 15, 15);

// const controls = new OrbitControls(camera, renderer.domElement);

// controls.target.set(0, 0, 0);
// controls.enableDamping = true;

// // ----------------------
// // Resize
// // ----------------------

// window.addEventListener("resize", () => {
//     camera.aspect = window.innerWidth / window.innerHeight;
//     camera.updateProjectionMatrix();

//     renderer.setSize(window.innerWidth, window.innerHeight);
// });

// ----------------------
// Render Loop
// ----------------------
