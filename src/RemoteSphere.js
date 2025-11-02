import * as THREE from 'three';

// Represents a sphere from another window
export class RemoteSphere {
    constructor(scene, windowData, currentWindowManager, globalCoords) {
        this.scene = scene;
        this.windowData = windowData;
        this.currentWindowManager = currentWindowManager;
        this.globalCoords = globalCoords;
        this.mesh = null;

        this.createMesh();
    }

    createMesh() {
        // Create sphere with EXACT same geometry as the main sphere
        const geometry = new THREE.SphereGeometry(40, 32, 32);
        const material = new THREE.MeshPhongMaterial({
            color: this.windowData.sphereColor || 0xff0000,
            transparent: true,
            opacity: 0.7, // More visible for better sync perception
            emissive: this.windowData.sphereColor || 0xff0000,
            emissiveIntensity: 0.3,
            shininess: 100
        });

        this.mesh = new THREE.Mesh(geometry, material);

        // Add EXACT same wireframe as main sphere
        const wireframeGeometry = new THREE.SphereGeometry(42, 16, 16);
        const wireframeMaterial = new THREE.MeshBasicMaterial({
            color: this.windowData.sphereColor || 0xff0000,
            wireframe: true,
            transparent: true,
            opacity: 0.3
        });
        const wireframe = new THREE.Mesh(wireframeGeometry, wireframeMaterial);
        this.mesh.add(wireframe);

        this.scene.add(this.mesh);
        this.updatePosition();
    }

    updatePosition(globalTime) {
        if (!this.mesh) return;

        // PIXEL-PERFECT POSITIONING:
        // Calculate absolute screen positions
        const otherWindowCenterX = this.windowData.position.x + this.windowData.size.width / 2;
        const otherWindowCenterY = this.windowData.position.y + this.windowData.size.height / 2;

        const myWindowCenterX = this.currentWindowManager.position.x + this.currentWindowManager.size.width / 2;
        const myWindowCenterY = this.currentWindowManager.position.y + this.currentWindowManager.size.height / 2;

        // Calculate pixel-perfect relative position
        const relativeX = otherWindowCenterX - myWindowCenterX;
        const relativeY = -(otherWindowCenterY - myWindowCenterY); // Flip Y for Three.js

        // Debug log (only occasionally to avoid spam)
        if (Math.random() < 0.01) {
            console.log('RemoteSphere position:', {
                other: { x: this.windowData.position.x, y: this.windowData.position.y },
                me: { x: this.currentWindowManager.position.x, y: this.currentWindowManager.position.y },
                relative: { x: relativeX, y: relativeY }
            });
        }

        // Position the sphere with EXACT coordinates (no rounding)
        this.mesh.position.set(relativeX, relativeY, 0);

        // SYNCHRONIZED rotation using global time
        const time = globalTime || this.globalCoords.getGlobalTime();
        this.mesh.rotation.y = time * 0.5;
        this.mesh.rotation.x = time * 0.2;

        // SYNCHRONIZED pulse effect
        const pulse = 1 + Math.sin(time) * 0.05;
        this.mesh.scale.setScalar(pulse);
    }

    update(windowData, globalTime) {
        this.windowData = windowData;
        this.updatePosition(globalTime);
    }

    destroy() {
        if (this.mesh) {
            this.scene.remove(this.mesh);
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();

            // Dispose wireframe
            if (this.mesh.children[0]) {
                this.mesh.children[0].geometry.dispose();
                this.mesh.children[0].material.dispose();
            }

            this.mesh = null;
        }
    }
}
