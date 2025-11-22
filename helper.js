function translation(dx, dy, dz){
    var forMatrix = new Float32Array([
        1.0, 0.0, 0.0, 0.0,
        0.0, 1.0, 0.0, 0.0,
        0.0, 0.0, 1.0, 0.0,
        dx, dy, dz, 1.0
    ]);
    // Returns the matrix instead of setting the uniform
    return forMatrix;
}

function scale(sx, sy, sz){
    var forMatrix = new Float32Array([
        sx, 0.0, 0.0, 0.0,
        0.0, sy, 0.0, 0.0,
        0.0, 0.0, sz, 0.0,
        0.0, 0.0, 0.0, 1.0
    ]);
    // Returns the matrix instead of setting the uniform
    return forMatrix;
}

function shear(angle){
    var cota = 1/Math.tan(angle);
    var forMatrix = new Float32Array([
        1.0, cota, 0.0, 0.0,
        0.0, 1.0, 0.0, 0.0,
        0.0, 0.0, 1.0, 0.0,
        0.0, 0.0, 0.0, 1.0
    ]);
    // Returns the matrix instead of setting the uniform
    return forMatrix;
}

function rotateZ(angle){
    var sa = Math.sin(angle);
    var ca = Math.cos(angle);
    var forMatrix = new Float32Array([
        ca, -sa, 0.0, 0.0,
        sa, ca, 0.0, 0.0,
        0.0, 0.0, 1.0, 0.0,
        0.0, 0.0, 0.0, 1.0
    ]);
    // Returns the matrix instead of setting the uniform
    return forMatrix;
}

function rotateX(angle){
    var sa = Math.sin(angle);
    var ca = Math.cos(angle);
    var forMatrix = new Float32Array([
        1.0, 0.0, 0.0, 0.0,
        0.0, ca, sa, 0.0,
        0.0, -sa, ca, 0.0,
        0.0, 0.0, 0.0, 1.0
    ]);
    // Returns the matrix instead of setting the uniform
    return forMatrix;
}

function rotateY(angle){
    var sa = Math.sin(angle);
    var ca = Math.cos(angle);
    var forMatrix = new Float32Array([
        ca, 0.0, sa, 0.0,
        0.0, 1.0, 0.0, 0.0,
        -sa, 0.0, ca, 0.0,
        0.0, 0.0, 0.0, 1.0
    ]);
    // Returns the matrix instead of setting the uniform
    return forMatrix;
}

function multiplyMatrix(matA, matB){
    // Column-major multiplication: matC = matA * matB
    var matC = new Float32Array(16);
    for (var col = 0; col < 4; col++) {
        for (var row = 0; row < 4; row++) {
            var sum = 0.0;
            for (var k = 0; k < 4; k++) {
                sum += matA[k * 4 + row] * matB[col * 4 + k];
            }
            matC[col * 4 + row] = sum;
        }
    }
    return matC;
}

function perspective(fov, aspect, near, far){
    var f = 1.0 / Math.tan(fov / 2);
    var nf = 1 / (near - far);
    
    return new Float32Array([
        f / aspect, 0.0, 0.0, 0.0,
        0.0, f, 0.0, 0.0,
        0.0, 0.0, (far + near) * nf, -1.0, // Column-major order change
        0.0, 0.0, (2 * far * near) * nf, 0.0
    ]);
}
