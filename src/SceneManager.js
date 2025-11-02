import * as THREE from 'three';

export class SceneManager {
    constructor(container, windowManager) {
        this.container = container;
        this.windowManager = windowManager;

        this.scene = new THREE.Scene();
        this.camera = null;
        this.renderer = null;
        this.sphere = null;
        this.connectionLines = [];

        this.sphereColor = this.getRandomColor();

        this.init();
    }

    init() {
        // Setup renderer
        this.renderer = new THREE.WebGLRenderer({
            alpha: true,
            antialias: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.container.appendChild(this.renderer.domElement);

        // Setup camera
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            2000
        );
        this.camera.position.z = 300;

        // Setup lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        const pointLight = new THREE.PointLight(0xffffff, 1, 1000);
        pointLight.position.set(0, 0, 200);
        this.scene.add(pointLight);

        // Create main sphere for this window
        this.createSphere();

        // Handle window resize
        window.addEventListener('resize', () => {
            this.onWindowResize();
        });
    }

    getRandomColor() {
        const colors = [
            0x00ff00, // Green
            0xff0000, // Red
            0x0000ff, // Blue
            0xffff00, // Yellow
            0xff00ff, // Magenta
            0x00ffff, // Cyan
            0xff8800, // Orange
            0x8800ff, // Purple
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    createSphere() {
        const geometry = new THREE.SphereGeometry(40, 32, 32);
        const material = new THREE.MeshPhongMaterial({
            color: this.sphereColor,
            emissive: this.sphereColor,
            emissiveIntensity: 0.3,
            shininess: 100
        });

        this.sphere = new THREE.Mesh(geometry, material);
        this.sphere.position.set(0, 0, 0);
        this.scene.add(this.sphere);

        // Add wireframe overlay
        const wireframeGeometry = new THREE.SphereGeometry(42, 16, 16);
        const wireframeMaterial = new THREE.MeshBasicMaterial({
            color: this.sphereColor,
            wireframe: true,
            transparent: true,
            opacity: 0.3
        });
        const wireframe = new THREE.Mesh(wireframeGeometry, wireframeMaterial);
        this.sphere.add(wireframe);
    }

    drawConnectionBeams(otherWindows) {
        // Clear previous connection lines
        this.connectionLines.forEach(line => {
            this.scene.remove(line);
            line.geometry.dispose();
            line.material.dispose();
        });
        this.connectionLines = [];

        otherWindows.forEach(otherWindow => {
            if (this.windowManager.isWindowAdjacent(otherWindow)) {
                this.drawBeamToWindow(otherWindow);
            }
        });
    }

    drawBeamToWindow(otherWindow) {
        // Calculate relative position of the other window's center
        const relativeX = (otherWindow.position.x + otherWindow.size.width / 2) -
                         (this.windowManager.position.x + this.windowManager.size.width / 2);

        const relativeY = -((otherWindow.position.y + otherWindow.size.height / 2) -
                          (this.windowManager.position.y + this.windowManager.size.height / 2));

        // Clamp to window edges to show direction
        const maxX = this.windowManager.size.width / 2;
        const maxY = this.windowManager.size.height / 2;

        const distance = Math.sqrt(relativeX * relativeX + relativeY * relativeY);
        const normalizedX = relativeX / distance;
        const normalizedY = relativeY / distance;

        const edgeX = Math.max(-maxX, Math.min(maxX, relativeX));
        const edgeY = Math.max(-maxY, Math.min(maxY, relativeY));

        // Create line from sphere center to edge in direction of other window
        const points = [];
        points.push(new THREE.Vector3(0, 0, 0));
        points.push(new THREE.Vector3(edgeX, edgeY, 0));

        const geometry = new THREE.BufferGeometry().setFromPoints(points);

        // Use a gradient-like effect by making the line fade
        const material = new THREE.LineBasicMaterial({
            color: this.sphereColor,
            transparent: true,
            opacity: 0.4,
            linewidth: 2
        });

        const line = new THREE.Line(geometry, material);
        this.scene.add(line);
        this.connectionLines.push(line);

        // Add small indicator sphere at the edge
        const indicatorGeometry = new THREE.SphereGeometry(5, 8, 8);
        const indicatorMaterial = new THREE.MeshBasicMaterial({
            color: this.sphereColor,
            transparent: true,
            opacity: 0.6
        });
        const indicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
        indicator.position.set(edgeX, edgeY, 0);
        this.scene.add(indicator);
        this.connectionLines.push(indicator);
    }

    update() {
        // Animate the sphere (gentle rotation)
        if (this.sphere) {
            this.sphere.rotation.y += 0.005;
            this.sphere.rotation.x += 0.002;
        }

        // Update connection beams
        const otherWindows = this.windowManager.getOtherWindows();
        this.drawConnectionBeams(otherWindows);
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    getScene() {
        return this.scene;
    }

    getCamera() {
        return this.camera;
    }

    getSphereColor() {
        return this.sphereColor;
    }
}
