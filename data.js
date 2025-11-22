import { generateSP7 } from "./sp7.js";

const mesh = generateSP7();

export const vertices = mesh.vertices;
export const indices = mesh.indices;

export const colors = [];
for (let i = 0; i < vertices.length / 3; i++) {
    const z = vertices[i*3 + 2];
    if (z > 0) {
        colors.push(0.988, 0.424, 0.522); // front pink
    } else {
        colors.push(0.6, 0.15, 0.2); // back darker
    }
}