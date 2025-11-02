import { Particle } from './Particle.js';
import { cleanupOldData } from './utils.js';

export class ParticleSystem {
    constructor(scene, windowManager) {
        this.scene = scene;
        this.windowManager = windowManager;
        this.particles = [];
        this.maxParticles = 100;

        // Check for incoming particles periodically
        setInterval(() => {
            this.checkForIncomingParticles();
        }, 50);

        // Cleanup old transfers
        setInterval(() => {
            this.cleanupOldTransfers();
        }, 1000);
    }

    createParticle(position, velocity, color) {
        // Limit number of particles
        if (this.particles.length >= this.maxParticles) {
            return null;
        }

        const particle = new Particle(
            this.scene,
            position,
            velocity,
            color,
            this.windowManager
        );

        this.particles.push(particle);
        return particle;
    }

    createParticleFromTransfer(transferData) {
        const particle = new Particle(
            this.scene,
            transferData.position,
            transferData.velocity,
            transferData.color,
            this.windowManager
        );

        // Restore age and lifespan
        particle.age = transferData.age || 0;
        particle.lifespan = transferData.lifespan || 300;
        particle.id = transferData.id;

        this.particles.push(particle);
        return particle;
    }

    checkForIncomingParticles() {
        try {
            const transfers = JSON.parse(localStorage.getItem('particle_transfers') || '[]');

            if (transfers.length === 0) return;

            // Find transfers for this window
            const myTransfers = transfers.filter(
                t => t.targetWindowId === this.windowManager.id
            );

            // Create particles from transfers
            myTransfers.forEach(transfer => {
                this.createParticleFromTransfer(transfer);
            });

            // Remove processed transfers
            if (myTransfers.length > 0) {
                const remainingTransfers = transfers.filter(
                    t => t.targetWindowId !== this.windowManager.id
                );
                localStorage.setItem('particle_transfers', JSON.stringify(remainingTransfers));
            }
        } catch (error) {
            console.error('Error checking incoming particles:', error);
        }
    }

    cleanupOldTransfers() {
        try {
            const transfers = JSON.parse(localStorage.getItem('particle_transfers') || '[]');
            const cleaned = transfers.filter(t => {
                return Date.now() - t.timestamp < 2000; // Keep only recent transfers
            });
            localStorage.setItem('particle_transfers', JSON.stringify(cleaned));
        } catch (error) {
            console.error('Error cleaning up transfers:', error);
        }
    }

    update() {
        // Update all particles
        this.particles = this.particles.filter(particle => particle.update());
    }

    getParticleCount() {
        return this.particles.length;
    }

    emitParticleBurst(position, count = 10, color) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            const speed = 3 + Math.random() * 2;

            const velocity = {
                x: Math.cos(angle) * speed,
                y: Math.sin(angle) * speed,
                z: (Math.random() - 0.5) * 2
            };

            this.createParticle(position, velocity, color);
        }
    }

    clear() {
        this.particles.forEach(particle => particle.destroy());
        this.particles = [];
    }
}
