import { vertices, colors, indices } from "./data.js";

function main(){
    var canvas = document.getElementById("myCanvas");
    var gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (!gl) {
        console.error("WebGL not supported in this browser/environment.");
        return;
    }

    // Ensure helper functions are available (loaded from helper.js)
    if (typeof perspective !== "function" || typeof translation !== "function" ||
        typeof rotateY !== "function" || typeof multiplyMatrix !== "function") {
        console.error("Matrix helpers not found. Make sure helper.js is loaded.");
        return;
    }

    var program;

    function compileShader(source, type){
        var shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error("Shader compile error:", gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    }

    // --- Buffer Setup ---
    var vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

    var colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);

    var indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    // --- Shaders ---
    var vertexShaderCode = document.getElementById("vertexShaderCode").text;

    var vertexShader = compileShader(vertexShaderCode, gl.VERTEX_SHADER);

    var fragmentShaderCode = `
        precision mediump float;
        varying vec3 vColor;
        void main(){
            gl_FragColor = vec4(vColor, 1.0);
        }
    `;

    var fragmentShader = compileShader(fragmentShaderCode, gl.FRAGMENT_SHADER);
    if (!vertexShader || !fragmentShader) {
        return;
    }

    program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error("Program link error:", gl.getProgramInfoLog(program));
        return;
    }
    gl.useProgram(program);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearDepth(1.0);
    gl.depthFunc(gl.LEQUAL);

    // --- Attributes ---
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    var aPos = gl.getAttribLocation(program, "aPosition");
    if (aPos === -1) {
        console.error("Attribute aPosition not found.");
        return;
    }
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(aPos);

    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    var aColor = gl.getAttribLocation(program, "aColor");
    if (aColor === -1) {
        console.error("Attribute aColor not found.");
        return;
    }
    gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(aColor);

    // --- Matrix Uniform ---
    var uFormMatrix = gl.getUniformLocation(program, 'uFormMatrix');
    if (!uFormMatrix) {
        console.error("Uniform uFormMatrix not found.");
        return;
    }

    var angle = 0;

    var aspect = canvas.width / canvas.height;
    var projMatrix = perspective(Math.PI / 4, aspect, 0.1, 100.0);
    var viewMatrix = translation(0.0, 0.0, -3.0);

    let rotX = 0, rotY = 0;
    let lastX = 0, lastY = 0;
    let velX = 0;
    let velY = 0;
    let damping = 0.98;
    let isDragging = false;
    const sensitivity = 0.01;

    canvas.addEventListener("mousedown", (e) => {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        velX = 0;
        velY = 0;
    });

    canvas.addEventListener("mouseup", () => {
        isDragging = false;
    });

    canvas.addEventListener("mouseleave", () => {
        isDragging = false;
    });

    canvas.addEventListener("mousemove", (e) => {
        if (!isDragging) return;

        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;

        rotY -= dx * sensitivity;
        rotX += dy * sensitivity;

        velY = dx * sensitivity;
        velX = dy * sensitivity;

        const maxTilt = Math.PI / 2;
        rotX = Math.max(-maxTilt, Math.min(maxTilt, rotX));

        lastX = e.clientX;
        lastY = e.clientY;
    });

    function render(){
        var rotYMat = rotateY(rotY);
        var rotXMat = rotateX(rotX);
        var rotMat = multiplyMatrix(rotYMat, rotXMat);

        var mvMatrix = multiplyMatrix(viewMatrix, rotMat);
        var finalMatrix = multiplyMatrix(projMatrix, mvMatrix);

        gl.uniformMatrix4fv(uFormMatrix, false, finalMatrix);

        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(0.95, 0.85, 0.9, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

        if (!isDragging) {
            rotY -= velY;
            rotX += velX;

            velX *= damping;
            velY *= damping;

            if (Math.abs(velX) < 0.0001) velX = 0;
            if (Math.abs(velY) < 0.0001) velY = 0;
        }

        requestAnimationFrame(render);
    }
    render();
}

window.main = main;
