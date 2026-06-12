import * as THREE from 'https://unpkg.com/three@0.179.1/build/three.module.js';
import { OrbitControls } from 'https://unpkg.com/three@0.165.0/examples/jsm/controls/OrbitControls.js';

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

export default function renderCity(matrix, colors) {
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

		// const gridHelper = new THREE.GridHelper(
		//     Math.max(cityWidth, cityDepth) + 4,
		//     Math.max(rows, cols) + 2,
		// );
		// scene.add(gridHelper);
	}

	function generateCity() {
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const prefabId = matrix[row][col];

				if (prefabId === 0) continue;
				if (prefabId === 1) {
					const geometry = new THREE.PlaneGeometry(spacing, spacing);
					const material = new THREE.MeshStandardMaterial({
						color: colors[prefabId - 1],
					});

					const road = new THREE.Mesh(geometry, material);
					road.receiveShadow = true;
					road.rotation.x = -Math.PI / 2;

					road.position.set(
						col * spacing + offsetX,
						0.1,
						row * spacing + offsetZ,
					);

					scene.add(road);
					continue;
				}

				const height = Math.floor(Math.random() * 5) + 1;

				for (let floor = 0; floor < height; floor++) {
					const defaultHeight = 1;
					const geometry = new THREE.BoxGeometry(
						cellSize,
						defaultHeight,
						cellSize,
					);

					const material = new THREE.MeshStandardMaterial({
						color: colors[prefabId - 1],
					});

					const building = new THREE.Mesh(geometry, material);

					building.castShadow = true;
					building.receiveShadow = true;

					building.position.set(
						col * spacing + offsetX,
						defaultHeight / 2 + floor,
						row * spacing + offsetZ,
					);

					scene.add(building);
				}
			}
		}
	}

	function animate() {
		requestAnimationFrame(animate);

		controls.update();
		renderer.render(scene, camera);
	}
}
