import * as THREE from 'three';

// Creates flowing particle streams between windows
export class FlowEffect {
    constructor(scene, windowManager, color) {
        this.scene = scene;
        this.windowManager = windowManager;
        this.color = color;
        this.flowParticles = [];
        this.maxFlowParticles = 50;
    }

    update(otherWindows) {
        // Clear old flow particles
        this.flowParticles = this.flowParticles.filter(fp => {
            fp.life--;
            if (fp.life <= 0) {
                this.scene.remove(fp.mesh);
                fp.mesh.geometry.dispose();
                fp.mesh.material.dispose();
                return false;
            }

            // Animate flow particle
            fp.progress += 0.02;
            if (fp.progress > 1) fp.progress = 0;

            // Move along the path
            const x = fp.startX + (fp.endX - fp.startX) * fp.progress;
            const y = fp.startY + (fp.endY - fp.startY) * fp.progress;

            // Add wave effect
            const wave = Math.sin(fp.progress * Math.PI * 2 + Date.now() * 0.005) * 10;
            const perpX = -(fp.endY - fp.startY) / fp.distance;
            const perpY = (fp.endX - fp.startX) / fp.distance;

            fp.mesh.position.set(x + perpX * wave, y + perpY * wave, 0);

            // Fade in/out
            const fadeIn = Math.min(fp.progress * 5, 1);
            const fadeOut = Math.min((1 - fp.progress) * 5, 1);
            fp.mesh.material.opacity = Math.min(fadeIn, fadeOut) * 0.6;

            // Pulse scale
            const pulse = 1 + Math.sin(fp.progress * Math.PI * 4) * 0.3;
            fp.mesh.scale.setScalar(pulse);

            return true;
        });

        // Generate new flow particles to other windows
        otherWindows.forEach(otherWindow => {
            if (this.flowParticles.length < this.maxFlowParticles && Math.random() < 0.3) {
                this.createFlowParticle(otherWindow);
            }
        });
    }

    createFlowParticle(targetWindow) {
        const relativeX = (targetWindow.position.x + targetWindow.size.width / 2) -
                         (this.windowManager.position.x + this.windowManager.size.width / 2);

        const relativeY = -((targetWindow.position.y + targetWindow.size.height / 2) -
                          (this.windowManager.position.y + this.windowManager.size.height / 2));

        const distance = Math.sqrt(relativeX * relativeX + relativeY * relativeY);

        if (distance === 0) return;

        // Clamp to window edges
        const maxX = this.windowManager.size.width / 2;
        const maxY = this.windowManager.size.height / 2;
        const edgeX = Math.max(-maxX, Math.min(maxX, relativeX));
        const edgeY = Math.max(-maxY, Math.min(maxY, relativeY));

        // Create a glowing particle
        const geometry = new THREE.SphereGeometry(3, 16, 16);
        const material = new THREE.MeshBasicMaterial({
            color: this.color,
            transparent: true,
            opacity: 0.6
        });

        const mesh = new THREE.Mesh(geometry, material);

        // Add glow
        const glowGeometry = new THREE.SphereGeometry(6, 16, 16);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: this.color,
            transparent: true,
            opacity: 0.2
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        mesh.add(glow);

        this.scene.add(mesh);

        this.flowParticles.push({
            mesh,
            startX: 0,
            startY: 0,
            endX: edgeX,
            endY: edgeY,
            progress: 0,
            life: 100,
            distance
        });
    }

    destroy() {
        this.flowParticles.forEach(fp => {
            this.scene.remove(fp.mesh);
            fp.mesh.geometry.dispose();
            fp.mesh.material.dispose();
        });
        this.flowParticles = [];
    }
}
