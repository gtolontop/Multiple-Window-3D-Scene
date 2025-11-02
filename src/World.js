// Shared virtual world that all windows look into
export class World {
    constructor() {
        this.shapes = [];
        this.initialized = false;
        this.init();
    }

    init() {
        // Try to load existing world from localStorage
        const stored = localStorage.getItem('world_data');

        if (stored) {
            try {
                const data = JSON.parse(stored);
                this.shapes = data.shapes || [];
                this.initialized = true;
            } catch (e) {
                console.error('Error loading world:', e);
            }
        }

        // If no world exists, create the initial shared shapes
        if (!this.initialized) {
            this.createInitialShapes();
        }
    }

    createInitialShapes() {
        // Create shapes in the shared virtual world
        // These exist at fixed positions in the virtual space

        // Main central sphere
        this.shapes.push({
            id: 'main-sphere',
            type: 'sphere',
            position: { x: 0, y: 0, z: 0 },
            radius: 40,
            color: this.getRandomColor(),
            timestamp: Date.now()
        });

        this.saveWorld();
        this.initialized = true;
    }

    getRandomColor() {
        const colors = [
            0x00ff00, 0xff0000, 0x0000ff, 0xffff00,
            0xff00ff, 0x00ffff, 0xff8800, 0x8800ff
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    addShape(shape) {
        shape.timestamp = Date.now();
        this.shapes.push(shape);
        this.saveWorld();
    }

    updateShape(id, updates) {
        const shape = this.shapes.find(s => s.id === id);
        if (shape) {
            Object.assign(shape, updates);
            shape.timestamp = Date.now();
            this.saveWorld();
        }
    }

    removeShape(id) {
        this.shapes = this.shapes.filter(s => s.id !== id);
        this.saveWorld();
    }

    getShapes() {
        return this.shapes;
    }

    saveWorld() {
        try {
            localStorage.setItem('world_data', JSON.stringify({
                shapes: this.shapes,
                timestamp: Date.now()
            }));
        } catch (e) {
            console.error('Error saving world:', e);
        }
    }

    // Sync with localStorage
    sync() {
        const stored = localStorage.getItem('world_data');
        if (stored) {
            try {
                const data = JSON.parse(stored);
                this.shapes = data.shapes || [];
            } catch (e) {
                console.error('Error syncing world:', e);
            }
        }
    }
}
