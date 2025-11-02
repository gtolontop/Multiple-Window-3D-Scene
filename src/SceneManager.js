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

        // Setup ORTHOGRAPHIC camera - KEY for perfect pixel alignment!
        // This maps screen coordinates 1:1 to 3D space
        const aspect = window.innerWidth / window.innerHeight;
        const frustumSize = 1000;

        this.camera = new THREE.OrthographicCamera(
            frustumSize * aspect / -2,  // left
            frustumSize * aspect / 2,   // right
            frustumSize / 2,            // top
            frustumSize / -2,           // bottom
            0,                          // near
            10000                       // far
        );

        this.camera.position.z = 2.5;

        // Setup lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        const pointLight = new THREE.PointLight(0xffffff, 1, 1000);
        pointLight.position.set(0, 0, 200);
        this.scene.add(pointLight);

        // Create main sphere for this window
        this.createSphere();

        // Flow effect disabled for virtual world approach
        // this.flowEffect = new FlowEffect(this.scene, this.windowManager, this.sphereColor);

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
        // This window's cube/sphere - positioned at THIS window's screen location
        const size = 80;

        const geometry = new THREE.BoxGeometry(size, size, size);
        const material = new THREE.MeshPhongMaterial({
            color: this.sphereColor,
            emissive: this.sphereColor,
            emissiveIntensity: 0.3
        });

        this.sphere = new THREE.Mesh(geometry, material);

        // Position will be updated based on window position
        this.updateShapePosition();

        this.scene.add(this.sphere);

        // Add edges for better visibility
        const edges = new THREE.EdgesGeometry(geometry);
        const line = new THREE.LineSegments(
            edges,
            new THREE.LineBasicMaterial({ color: 0xffffff, linewidth: 2 })
        );
        this.sphere.add(line);
    }

    updateShapePosition() {
        if (!this.sphere) return;

        // Position shape at center of THIS window's screen position
        const targetX = this.windowManager.position.x + this.windowManager.size.width / 2;
        const targetY = this.windowManager.position.y + this.windowManager.size.height / 2;

        // Smooth interpolation for fluid movement (lerp factor 0.05)
        this.sphere.position.x += (targetX - this.sphere.position.x) * 0.05;
        this.sphere.position.y += (targetY - this.sphere.position.y) * 0.05;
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

        // No more connection beams or remote spheres with virtual world approach!
        // All windows see the same world from different angles
    }

    updateCameraPosition() {
        // ORTHOGRAPHIC CAMERA POSITIONING - Direct screen coordinate mapping
        // Camera position = window's top-left corner position on screen

        const targetX = this.windowManager.position.x + this.windowManager.size.width / 2;
        const targetY = this.windowManager.position.y + this.windowManager.size.height / 2;

        // Smooth lerp interpolation (0.05 factor for fluid motion)
        this.camera.position.x += (targetX - this.camera.position.x) * 0.05;
        this.camera.position.y += (targetY - this.camera.position.y) * 0.05;
    }

    updateRemoteSpheres(otherWindows) {
        // NO MORE REMOTE SPHERES!
        // With the virtual world approach, all windows see the SAME sphere
        // No need to render "ghost" spheres anymore

        // Clean up any existing remote spheres
        for (const [windowId, remoteSphere] of this.remoteSpheres.entries()) {
            remoteSphere.destroy();
            this.remoteSpheres.delete(windowId);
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
