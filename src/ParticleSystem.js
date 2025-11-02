import { Particle } from './Particle.js';
import { cleanupOldData } from './utils.js';

export class ParticleSystem {
    constructor(scene, windowManager) {
        this.scene = scene;
        this.windowManager = windowManager;
        this.particles = [];
        this.maxParticles = 200; // Increased for more fluid effect
        this.ambientParticleTimer = 0;

        // Check for incoming particles periodically
        setInterval(() => {
            this.checkForIncomingParticles();
        }, 50);

        // Cleanup old transfers
        setInterval(() => {
            this.cleanupOldTransfers();
        }, 1000);

        // Generate initial ambient particles
        this.generateAmbientParticles(20);
    }

    generateAmbientParticles(count) {
        const halfWidth = this.windowManager.size.width / 2;
        const halfHeight = this.windowManager.size.height / 2;

        for (let i = 0; i < count; i++) {
            const position = {
                x: (Math.random() - 0.5) * halfWidth * 1.5,
                y: (Math.random() - 0.5) * halfHeight * 1.5,
                z: (Math.random() - 0.5) * 50
            };

            const velocity = {
                x: (Math.random() - 0.5) * 2,
                y: (Math.random() - 0.5) * 2,
                z: (Math.random() - 0.5) * 0.5
            };

            // Random color from palette
            const colors = [0x8800ff, 0xff0088, 0x00ff88, 0xff8800, 0x0088ff];
            const color = colors[Math.floor(Math.random() * colors.length)];

            this.createParticle(position, velocity, color, 2);
        }
    }

    createParticle(position, velocity, color, size) {
        // Limit number of particles
        if (this.particles.length >= this.maxParticles) {
            // Remove oldest particle
            const oldest = this.particles.shift();
            if (oldest) oldest.destroy();
        }

        const particle = new Particle(
            this.scene,
            position,
            velocity,
            color,
            this.windowManager,
            size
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
            this.windowManager,
            transferData.size || 4
        );

        // Restore age and lifespan
        particle.age = transferData.age || 0;
        particle.lifespan = transferData.lifespan || 500;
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

        // Continuously spawn ambient particles for fluid effect
        this.ambientParticleTimer++;
        if (this.ambientParticleTimer > 20) { // Every ~20 frames
            this.ambientParticleTimer = 0;

            // Maintain a minimum number of ambient particles
            if (this.particles.length < 30) {
                this.generateAmbientParticles(5);
            }
        }
    }

    getParticleCount() {
        return this.particles.length;
    }

    emitParticleBurst(position, count = 10, color) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            const speed = 3 + Math.random() * 3;

            const velocity = {
                x: Math.cos(angle) * speed,
                y: Math.sin(angle) * speed,
                z: (Math.random() - 0.5) * 2
            };

            this.createParticle(position, velocity, color, 5); // Larger burst particles
        }
    }

    clear() {
        this.particles.forEach(particle => particle.destroy());
        this.particles = [];
    }
}
