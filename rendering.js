import { modules } from './modules.js';

const ctx = document.querySelector('canvas').getContext('2d');

const width = document.querySelector('canvas').width;
const height = document.querySelector('canvas').height;

let cellsX = 50;
let cellsY = 50;

let cellWidth = width / cellsX;
let cellHeight = height / cellsY;

function updateSize(field) {
	cellsX = field[0].length;
	cellsY = field.length;

	cellWidth = width / cellsX;
	cellHeight = height / cellsY;
}

export function renderField(field) {
	updateSize(field);

	for (let i = 0; i < field.length; i++) {
		for (let j = 0; j < field[i].length; j++) {
			renderModule(field[i][j] > 0 ? field[i][j] : 0, j, i);
		}
	}
}

export function renderModule(moduleIndex, cellX, cellY) {
	for (let i = 0; i < 3; i++) {
		for (let j = 0; j < 3; j++) {
			const curr = modules[moduleIndex].data[i][j];

			if (curr == 1) ctx.fillStyle = 'gray';
			else ctx.fillStyle = moduleIndex == 0 ? 'lightgray' : 'black';

			ctx.fillRect(
				(cellX + j / 3) * cellWidth,
				(cellY + i / 3) * cellHeight,
				cellWidth / 3 + 1,
				cellHeight / 3 + 1,
			);
		}
	}

	// ctx.strokeRect(
	// 	cellX * cellWidth,
	// 	cellY * cellHeight,
	// 	cellWidth,
	// 	cellHeight,
	// );
}
