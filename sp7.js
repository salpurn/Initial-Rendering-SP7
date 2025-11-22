function vec2_sub(a,b){ return [a[0]-b[0], a[1]-b[1]]; }
function vec2_add(a,b){ return [a[0]+b[0], a[1]+b[1]]; }
function vec2_mul(a,s){ return [a[0]*s, a[1]*s]; }
function vec2_len(a){ return Math.hypot(a[0], a[1]); }
function vec2_norm(a){ const l=vec2_len(a)||1; return [a[0]/l, a[1]/l]; }
function perp(a){ return [-a[1], a[0]]; }

// compute miter offset for joint between segments a->b and b->c
function computeMiter(a, b, c, halfWidth) {
    const v1 = vec2_norm(vec2_sub(b,a));
    const v2 = vec2_norm(vec2_sub(c,b));
    const n1 = perp(v1);
    const n2 = perp(v2);
    // average normals
    const n = vec2_norm(vec2_add(n1, n2));
    // compute miter length correction = 1 / (n · n1)
    const denom = (n[0]*n1[0] + n[1]*n1[1]) || 1;
    const miterLen = 1 / denom;
    return vec2_mul(n, halfWidth * miterLen);
}

// Build stroke mesh from centerline points (array of [x,y] pairs)
// options: { halfWidth, depth, xOffset } (depth = z half-depth)
function buildStroke(centerline, opts = {}) {
    const halfWidth = opts.halfWidth || 0.18;
    const depth = (typeof opts.depth === 'number') ? opts.depth : 0.08;
    const xOffset = opts.xOffset || 0;

    // ensure centerline is array of [x,y]
    const pts = centerline.map(p => [p[0] + xOffset, p[1]]);

    const frontVerts = []; // front z = +depth
    const backVerts = [];  // back z = -depth
    const indices = [];

    // compute offsets for each center point (miter)
    const offsets = [];
    for (let i=0;i<pts.length;i++){
        if (i===0){
            // start cap: normal of first segment
            const v = vec2_norm(vec2_sub(pts[1], pts[0]));
            const n = perp(v);
            offsets.push(vec2_mul(n, halfWidth));
        } else if (i===pts.length-1){
            const v = vec2_norm(vec2_sub(pts[i], pts[i-1]));
            const n = perp(v);
            offsets.push(vec2_mul(n, halfWidth));
        } else {
            offsets.push(computeMiter(pts[i-1], pts[i], pts[i+1], halfWidth));
        }
    }

    // create vertex pairs per point: left and right (using offset)
    // left = center + offset, right = center - offset
    for (let i=0;i<pts.length;i++){
        const c = pts[i];
        const o = offsets[i];
        const left = vec2_add(c, o);
        const right = vec2_sub(c, o);
        // front
        frontVerts.push(left[0], left[1], depth);
        frontVerts.push(right[0], right[1], depth);
        // back (note ordering to keep consistent winding)
        backVerts.push(left[0], left[1], -depth);
        backVerts.push(right[0], right[1], -depth);
    }

    // indices:
    // front: for each segment i -> i+1, quads between (L_i,R_i) and (L_{i+1}, R_{i+1})
    // vertex layout: for k-th center point:
    //   front: idx = k*2, k*2+1
    //   back: idx = frontCount + k*2, frontCount + k*2+1
    const frontCount = frontVerts.length / 3; // equals pts.length*2
    for (let i=0;i<pts.length-1;i++){
        const a = i*2;       // L_i (front)
        const b = i*2+1;     // R_i (front)
        const c = (i+1)*2;   // L_{i+1}
        const d = (i+1)*2+1; // R_{i+1}
        // front face triangles (a, c, b) and (b, c, d) — keep CCW
        indices.push(a, c, b);
        indices.push(b, c, d);

        // back face (reverse winding): offset by frontCount
        const A = a + frontCount, B = b + frontCount, C = c + frontCount, D = d + frontCount;
        indices.push(A, B, C);
        indices.push(B, D, C);

        // side walls — connect front to back along quad edges
        // left edge wall (a -> c)
        indices.push(a, a+frontCount, c+frontCount);
        indices.push(a, c+frontCount, c);
        // right edge wall (b -> d)
        indices.push(b, d+frontCount, b+frontCount);
        indices.push(b, d, d+frontCount);
    }

    // caps at start and end (triangulate a small quad)
    // start cap (connect front L0,R0 with back L0,R0)
    const L0 = 0, R0 = 1, BL0 = L0 + frontCount, BR0 = R0 + frontCount;
    indices.push(L0, R0, BR0);
    indices.push(L0, BR0, BL0);
    // end cap
    const Ln = (pts.length-1)*2, Rn = Ln+1, BLn = Ln + frontCount, BRn = Rn + frontCount;
    indices.push(Ln, BRn, Rn);
    indices.push(Ln, BLn, BRn);

    // assemble vertices: front then back
    const vertices = frontVerts.concat(backVerts);
    return { vertices, indices };
}

// ---------------------------
// Define centerlines for S, P, 7
// (tweak these points to shape the letters)
// ---------------------------
const centerS = [
    [-0.1,  0.9], [-0.9, 0.9],
    [-0.9,  -0.02], [-0.2, -0.02],
    [-0.2, -0.99], [-0.99, -0.99]
];

const centerP_bowl = [
    [ 0.06, 0.9], [0.55, 0.9],
    [0.8, 0.4], [0.8, 0.3],
    [ 0.15, 0.05]
];
const centerP_spine = [
    [ 0.15, 0.9], [0.15, 0.9], [0.15, -1.0], [ 0.15, -1.1]
];

const center7 = [
    [0.9,  0.9], [1.6, 0.9],
    [1.05, -1.0]
];

// ---------------------------
// Export main generator
// ---------------------------
export function generateSP7() {
    const depth = 0.09;
    const halfWidth = 0.1;

    const scale = 0.72;
    const globalX = -0.20;

    function S(p) { return [p[0] * scale + globalX, p[1] * scale]; }
    function P(p) { return [p[0] * scale + globalX, p[1] * scale]; }
    function S7(p){ return [p[0] * scale + globalX, p[1] * scale]; }

    // rebuild scaled/shifted centerlines
    const Smesh = buildStroke(centerS.map(S), {
        halfWidth: halfWidth * scale,
        depth,
    });

    const P_bowl_mesh = buildStroke(centerP_bowl.map(P), {
        halfWidth: halfWidth * scale,
        depth,
    });

    const P_spine_mesh = buildStroke(centerP_spine.map(P), {
        halfWidth: halfWidth * 0.9 * scale,
        depth,
    });

    const mesh7 = buildStroke(center7.map(S7), {
        halfWidth: halfWidth * scale,
        depth,
    });

    // merge meshes
    let vertices = [];
    let indices = [];
    let vOffset = 0;
    const meshes = [Smesh, P_bowl_mesh, P_spine_mesh, mesh7];

    for (const m of meshes) {
        vertices = vertices.concat(m.vertices);
        indices = indices.concat(m.indices.map(i => i + vOffset));
        vOffset += m.vertices.length / 3;
    }

    return { vertices, indices };
}