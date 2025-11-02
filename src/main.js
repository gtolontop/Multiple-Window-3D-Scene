import { WindowManager } from './WindowManager.js';
import { SceneManager } from './SceneManager.js';
import { ParticleSystem } from './ParticleSystem.js';

class App {
    constructor() {
        this.windowManager = null;
        this.sceneManager = null;
        this.particleSystem = null;

        this.fps = 0;
        this.frameCount = 0;
        this.lastFpsUpdate = Date.now();

        this.init();
    }

    init() {
        // Initialize window manager
        this.windowManager = new WindowManager();

        // Initialize scene manager
        const container = document.getElementById('canvas-container');
        this.sceneManager = new SceneManager(container, this.windowManager);

        // Initialize particle system
        this.particleSystem = new ParticleSystem(
            this.sceneManager.getScene(),
            this.windowManager
        );

        // Setup UI
        this.updateUI();

        // Setup click handler for particle generation
        this.setupInteraction();

        // Start animation loop
        this.animate();

        console.log('Multi-Window 3D Scene initialized!');
        console.log('Window ID:', this.windowManager.id);
    }

    setupInteraction() {
        window.addEventListener('click', (event) => {
            // Convert screen coordinates to Three.js coordinates
            const x = event.clientX - window.innerWidth / 2;
            const y = -(event.clientY - window.innerHeight / 2);

            // Create a burst of particles
            this.particleSystem.emitParticleBurst(
                { x, y, z: 0 },
                15,
                this.sceneManager.getSphereColor()
            );
        });

        // Optional: Create particles on spacebar
        window.addEventListener('keydown', (event) => {
            if (event.code === 'Space') {
                event.preventDefault();

                // Create random particles from the sphere
                for (let i = 0; i < 10; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const speed = 4 + Math.random() * 4;

                    const velocity = {
                        x: Math.cos(angle) * speed,
                        y: Math.sin(angle) * speed,
                        z: (Math.random() - 0.5) * 2
                    };

                    this.particleSystem.createParticle(
                        { x: 0, y: 0, z: 0 },
                        velocity,
                        this.sceneManager.getSphereColor(),
                        4 // particle size
                    );
                }
            }
        });
    }

    updateUI() {
        document.getElementById('window-id').textContent =
            this.windowManager.id.substr(-8);

        document.getElementById('position').textContent =
            `${this.windowManager.position.x}, ${this.windowManager.position.y}`;

        document.getElementById('size').textContent =
            `${this.windowManager.size.width}x${this.windowManager.size.height}`;

        const windowCount = this.windowManager.getWindowCount();
        document.getElementById('window-count').textContent = windowCount;

        document.getElementById('particle-count').textContent =
            this.particleSystem.getParticleCount();

        // Display connection info
        const otherWindows = this.windowManager.getOtherWindows();
        if (otherWindows.length > 0) {
            document.getElementById('connection-info').textContent =
                `Connected to ${otherWindows.length} window(s)`;
            document.getElementById('connection-info').style.color = '#0f0';

            // Debug: Show other window positions
            const debugInfo = otherWindows.map(w =>
                `[${w.position.x},${w.position.y}]`
            ).join(' ');
            document.getElementById('other-windows-debug').textContent = debugInfo;
        } else {
            document.getElementById('connection-info').textContent =
                'No other windows detected';
            document.getElementById('connection-info').style.color = '#f80';
            document.getElementById('other-windows-debug').textContent = 'none';
        }

        document.getElementById('fps').textContent = this.fps;
    }

    calculateFPS() {
        this.frameCount++;
        const now = Date.now();
        const elapsed = now - this.lastFpsUpdate;

        if (elapsed >= 1000) {
            this.fps = Math.round((this.frameCount * 1000) / elapsed);
            this.frameCount = 0;
            this.lastFpsUpdate = now;
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // Update window position EVERY frame for perfect sync
        this.windowManager.updateWindowData(this.sceneManager.getSphereColor());

        // Update systems
        this.sceneManager.update();
        this.particleSystem.update();

        // Render scene
        this.sceneManager.render();

        // Update UI (throttled)
        if (this.frameCount % 10 === 0) {
            this.updateUI();
        }

        // Calculate FPS
        this.calculateFPS();
    }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new App();
    });
} else {
    new App();
}
