import * as THREE from 'three';

export class Particle {
    constructor(scene, startPosition, velocity, color = 0xff0000, windowManager) {
        this.scene = scene;
        this.windowManager = windowManager;
        this.id = `particle-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // Local position (within the current window)
        this.position = { ...startPosition };

        // Velocity
        this.velocity = velocity || {
            x: (Math.random() - 0.5) * 5,
            y: (Math.random() - 0.5) * 5,
            z: (Math.random() - 0.5) * 2
        };

        this.color = color;
        this.active = true;
        this.lifespan = 300; // frames
        this.age = 0;

        // Create Three.js mesh
        const geometry = new THREE.SphereGeometry(3, 8, 8);
        const material = new THREE.MeshBasicMaterial({
            color: this.color,
            transparent: true,
            opacity: 1
        });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.set(this.position.x, this.position.y, this.position.z);

        this.scene.add(this.mesh);
    }

    update() {
        if (!this.active) return false;

        // Update age
        this.age++;
        if (this.age > this.lifespan) {
            this.destroy();
            return false;
        }

        // Update position
        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;
        this.position.z += this.velocity.z;

        // Update mesh position
        this.mesh.position.set(this.position.x, this.position.y, this.position.z);

        // Fade out near end of life
        const lifeFraction = this.age / this.lifespan;
        this.mesh.material.opacity = 1 - lifeFraction;

        // Calculate global screen position
        const globalPosition = this.getGlobalScreenPosition();

        // Check if particle is out of bounds
        if (this.isOutOfBounds()) {
            const targetWindow = this.windowManager.findWindowAtPosition(
                globalPosition.x,
                globalPosition.y
            );

            if (targetWindow) {
                // Transfer particle to target window
                this.transferToWindow(targetWindow);
                return false;
            } else {
                // No window found, destroy particle
                this.destroy();
                return false;
            }
        }

        return true;
    }

    getGlobalScreenPosition() {
        // Convert 3D position to 2D screen position
        const screenX = this.position.x + this.windowManager.size.width / 2;
        const screenY = -this.position.y + this.windowManager.size.height / 2;

        return {
            x: this.windowManager.position.x + screenX,
            y: this.windowManager.position.y + screenY
        };
    }

    isOutOfBounds() {
        const margin = 50;
        const halfWidth = this.windowManager.size.width / 2;
        const halfHeight = this.windowManager.size.height / 2;

        return (
            this.position.x < -halfWidth - margin ||
            this.position.x > halfWidth + margin ||
            this.position.y < -halfHeight - margin ||
            this.position.y > halfHeight + margin
        );
    }

    transferToWindow(targetWindow) {
        const globalPos = this.getGlobalScreenPosition();

        // Convert global position to local position in target window
        const localX = globalPos.x - targetWindow.position.x - targetWindow.size.width / 2;
        const localY = -(globalPos.y - targetWindow.position.y - targetWindow.size.height / 2);

        const particleData = {
            id: this.id,
            position: { x: localX, y: localY, z: this.position.z },
            velocity: this.velocity,
            color: this.color,
            age: this.age,
            lifespan: this.lifespan,
            targetWindowId: targetWindow.id,
            timestamp: Date.now()
        };

        // Store in localStorage transfer queue
        try {
            const transfers = JSON.parse(localStorage.getItem('particle_transfers') || '[]');
            transfers.push(particleData);
            localStorage.setItem('particle_transfers', JSON.stringify(transfers));
        } catch (error) {
            console.error('Error transferring particle:', error);
        }

        // Destroy this particle
        this.destroy();
    }

    destroy() {
        this.active = false;
        if (this.mesh) {
            this.scene.remove(this.mesh);
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
            this.mesh = null;
        }
    }

    getData() {
        return {
            id: this.id,
            position: this.position,
            velocity: this.velocity,
            color: this.color,
            age: this.age,
            lifespan: this.lifespan
        };
    }
}
