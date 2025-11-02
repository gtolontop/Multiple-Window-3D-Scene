import * as THREE from 'three';

export class Particle {
    constructor(scene, startPosition, velocity, color = 0xff0000, windowManager, size = 4) {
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
        this.lifespan = 500; // frames - longer life
        this.age = 0;
        this.size = size;

        // Trail effect
        this.trail = [];
        this.maxTrailLength = 10;

        // Create Three.js mesh with glow effect
        const geometry = new THREE.SphereGeometry(this.size, 16, 16);
        const material = new THREE.MeshBasicMaterial({
            color: this.color,
            transparent: true,
            opacity: 1
        });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.set(this.position.x, this.position.y, this.position.z);

        // Add glow effect
        const glowGeometry = new THREE.SphereGeometry(this.size * 2, 16, 16);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: this.color,
            transparent: true,
            opacity: 0.3
        });
        this.glow = new THREE.Mesh(glowGeometry, glowMaterial);
        this.mesh.add(this.glow);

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

        // Add smooth easing to velocity for more fluid movement
        this.velocity.x *= 0.99; // Slight drag for more organic feel
        this.velocity.y *= 0.99;

        // Update position
        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;
        this.position.z += this.velocity.z;

        // Add subtle wobble for more organic movement
        const wobble = Math.sin(this.age * 0.1) * 0.5;
        const wobbleY = Math.cos(this.age * 0.15) * 0.5;

        // Update mesh position with wobble
        this.mesh.position.set(
            this.position.x + wobble,
            this.position.y + wobbleY,
            this.position.z
        );

        // Animate glow
        if (this.glow) {
            const pulse = 0.5 + Math.sin(this.age * 0.2) * 0.3;
            this.glow.scale.setScalar(pulse);
        }

        // Fade out near end of life with smooth curve
        const lifeFraction = this.age / this.lifespan;
        const smoothFade = 1 - Math.pow(lifeFraction, 2);
        this.mesh.material.opacity = smoothFade;
        if (this.glow) {
            this.glow.material.opacity = smoothFade * 0.3;
        }

        // Rotate for more visual interest
        this.mesh.rotation.x += 0.05;
        this.mesh.rotation.y += 0.03;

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
                // No window found, keep particle alive but bounce it back
                this.bounceBack();
            }
        }

        return true;
    }

    bounceBack() {
        // Bounce particles back instead of destroying them
        const halfWidth = this.windowManager.size.width / 2;
        const halfHeight = this.windowManager.size.height / 2;

        if (Math.abs(this.position.x) > halfWidth) {
            this.velocity.x *= -0.8;
            this.position.x = Math.sign(this.position.x) * halfWidth;
        }

        if (Math.abs(this.position.y) > halfHeight) {
            this.velocity.y *= -0.8;
            this.position.y = Math.sign(this.position.y) * halfHeight;
        }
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
            size: this.size,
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
