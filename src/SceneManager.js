import * as THREE from 'three';
import { FlowEffect } from './FlowEffect.js';
import { RemoteSphere } from './RemoteSphere.js';
import { GlobalCoordinates } from './GlobalCoordinates.js';

export class SceneManager {
    constructor(container, windowManager) {
        this.container = container;
        this.windowManager = windowManager;

        this.scene = new THREE.Scene();
        this.camera = null;
        this.renderer = null;
        this.sphere = null;
        this.connectionLines = [];
        this.flowEffect = null;
        this.remoteSpheres = new Map(); // Store spheres from other windows
        this.globalCoords = new GlobalCoordinates(); // Global coordinate system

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

        // Setup camera - VIRTUAL CAMERA APPROACH
        // Each window's camera looks at the same virtual world but from different positions
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            10000
        );

        // Camera position will be updated based on window position in updateCameraPosition()
        this.camera.position.z = 400;

        // Setup lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        const pointLight = new THREE.PointLight(0xffffff, 1, 1000);
        pointLight.position.set(0, 0, 200);
        this.scene.add(pointLight);

        // Create main sphere for this window
        this.createSphere();

        // Create flow effect
        this.flowEffect = new FlowEffect(this.scene, this.windowManager, this.sphereColor);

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
            if (line.geometry) line.geometry.dispose();
            if (line.material) line.material.dispose();
        });
        this.connectionLines = [];

        // Always draw connections to ALL other windows, not just adjacent
        otherWindows.forEach(otherWindow => {
            this.drawBeamToWindow(otherWindow);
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

        if (distance === 0) return; // Skip if windows are at the same position

        const normalizedX = relativeX / distance;
        const normalizedY = relativeY / distance;

        const edgeX = Math.max(-maxX, Math.min(maxX, relativeX));
        const edgeY = Math.max(-maxY, Math.min(maxY, relativeY));

        // Create line from sphere center to edge in direction of other window
        const points = [];
        points.push(new THREE.Vector3(0, 0, 0));
        points.push(new THREE.Vector3(edgeX, edgeY, 0));

        const geometry = new THREE.BufferGeometry().setFromPoints(points);

        // Use a brighter, more visible line
        const material = new THREE.LineBasicMaterial({
            color: this.sphereColor,
            transparent: true,
            opacity: 0.8,
            linewidth: 3
        });

        const line = new THREE.Line(geometry, material);
        this.scene.add(line);
        this.connectionLines.push(line);

        // Add larger, more visible indicator sphere at the edge
        const indicatorGeometry = new THREE.SphereGeometry(8, 16, 16);
        const indicatorMaterial = new THREE.MeshBasicMaterial({
            color: this.sphereColor,
            transparent: true,
            opacity: 0.9
        });
        const indicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
        indicator.position.set(edgeX, edgeY, 0);

        // Animate the indicator
        const time = Date.now() * 0.001;
        indicator.scale.setScalar(1 + Math.sin(time * 3) * 0.2);

        this.scene.add(indicator);
        this.connectionLines.push(indicator);

        // Add text label showing direction (using sprite-based text alternative)
        // Create an arrow indicator
        const arrowGeometry = new THREE.ConeGeometry(6, 15, 8);
        const arrowMaterial = new THREE.MeshBasicMaterial({
            color: this.sphereColor,
            transparent: true,
            opacity: 0.7
        });
        const arrow = new THREE.Mesh(arrowGeometry, arrowMaterial);

        // Position arrow at 70% along the line
        arrow.position.set(edgeX * 0.7, edgeY * 0.7, 0);

        // Rotate arrow to point in the direction of the line
        const angle = Math.atan2(edgeY, edgeX);
        arrow.rotation.z = angle - Math.PI / 2;

        this.scene.add(arrow);
        this.connectionLines.push(arrow);
    }

    update() {
        // Update camera position based on window position
        this.updateCameraPosition();

        // SYNCHRONIZED animation using global time
        if (this.sphere) {
            // Use global synchronized time for perfect alignment
            const globalTime = this.globalCoords.getGlobalTime();

            this.sphere.rotation.y = globalTime * 0.5;
            this.sphere.rotation.x = globalTime * 0.2;

            // Synchronized pulse effect
            const pulse = 1 + Math.sin(globalTime) * 0.05;
            this.sphere.scale.setScalar(pulse);
        }

        // Update connection beams and flow effects
        const otherWindows = this.windowManager.getOtherWindows();
        this.drawConnectionBeams(otherWindows);

        // Update flow effect
        if (this.flowEffect) {
            this.flowEffect.update(otherWindows);
        }

        // Update remote spheres (spheres from other windows)
        this.updateRemoteSpheres(otherWindows);
    }

    updateCameraPosition() {
        // NOUVELLE APPROCHE: La caméra se déplace dans le monde virtuel
        // basée sur la position de la fenêtre sur l'écran

        // Calculate camera offset based on window screen position
        const offsetX = this.windowManager.position.x;
        const offsetY = -this.windowManager.position.y; // Flip Y

        // Move camera to simulate window moving in virtual space
        // This creates the illusion that the world is continuous
        this.camera.position.x = offsetX;
        this.camera.position.y = offsetY;

        // Camera always looks at origin where main sphere is
        this.camera.lookAt(0, 0, 0);
    }

    updateRemoteSpheres(otherWindows) {
        // Get global time for synchronization
        const globalTime = this.globalCoords.getGlobalTime();

        // Create or update remote spheres
        otherWindows.forEach(windowData => {
            if (!this.remoteSpheres.has(windowData.id)) {
                // Create new remote sphere
                const remoteSphere = new RemoteSphere(
                    this.scene,
                    windowData,
                    this.windowManager,
                    this.globalCoords
                );
                this.remoteSpheres.set(windowData.id, remoteSphere);
            } else {
                // Update existing remote sphere with global time
                this.remoteSpheres.get(windowData.id).update(windowData, globalTime);
            }
        });

        // Remove remote spheres for windows that no longer exist
        const existingWindowIds = new Set(otherWindows.map(w => w.id));
        for (const [windowId, remoteSphere] of this.remoteSpheres.entries()) {
            if (!existingWindowIds.has(windowId)) {
                remoteSphere.destroy();
                this.remoteSpheres.delete(windowId);
            }
        }
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        // Update camera aspect ratio while maintaining FOV
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();

        // Update renderer size with exact pixel dimensions
        this.renderer.setSize(window.innerWidth, window.innerHeight, true);

        // Ensure pixel-perfect rendering
        this.renderer.setPixelRatio(window.devicePixelRatio);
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
