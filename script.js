import { modules } from './modules.js';
import { renderField } from './rendering.js';
import { generateField } from './wfc.js';

const width = 50;
const height = 50;

// const field = generateField(width, height, modules, (i, j) =>
// 	i == 0 || i == width - 1 || j == 0 || j == height - 1 ? 0 : -1,
// );

const field = generateField(width, height, modules, (i, j) => {
	const x = ((j - width / 2) / width) * 2;
	const y = ((i - height / 2) / height) * 2;

	const d = x * x + y * y;

	const radius = 0.8;

	return d < radius ? -1 : 0;
});

renderField(field);
