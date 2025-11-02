import { generateUniqueId, throttle, cleanupOldData } from './utils.js';

export class WindowManager {
    constructor() {
        this.id = generateUniqueId();
        this.position = { x: 0, y: 0 };
        this.size = { width: 0, height: 0 };
        this.screenBounds = { left: 0, top: 0, right: 0, bottom: 0 };
        this.otherWindows = new Map();

        this.init();
    }

    init() {
        // Update window data immediately
        this.updateWindowData();

        // IMPORTANT: Load existing windows from localStorage at startup
        this.loadExistingWindows();

        // Listen for storage changes from other windows
        window.addEventListener('storage', (e) => {
            if (e.key === 'windows') {
                this.handleWindowUpdate(e.newValue);
            }
        });

        // IMPORTANT: Poll localStorage at 60fps for perfect sync
        setInterval(() => {
            this.loadExistingWindows();
        }, 16); // ~60fps

        // Track window movement
        this.trackWindowMovement();

        // Handle window resize
        window.addEventListener('resize', () => {
            this.updateWindowData();
        });

        // Cleanup on window close
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });

        // Periodic cleanup of stale windows
        setInterval(() => {
            this.cleanupStaleWindows();
        }, 1000);
    }

    updateWindowData(sphereColor) {
        // Get current window position and size with HIGH PRECISION
        const newX = Math.round(window.screenX);
        const newY = Math.round(window.screenY);
        const newWidth = Math.round(window.innerWidth);
        const newHeight = Math.round(window.innerHeight);

        // Only update if changed to reduce localStorage writes
        const changed =
            this.position.x !== newX ||
            this.position.y !== newY ||
            this.size.width !== newWidth ||
            this.size.height !== newHeight;

        this.position = { x: newX, y: newY };
        this.size = { width: newWidth, height: newHeight };

        this.screenBounds = {
            left: this.position.x,
            top: this.position.y,
            right: this.position.x + this.size.width,
            bottom: this.position.y + this.size.height
        };

        // Save to localStorage (only if changed or first time)
        if (changed || !this._initialized) {
            this.saveToStorage(sphereColor);
            this._initialized = true;
        }
    }

    saveToStorage(sphereColor) {
        const windowData = {
            id: this.id,
            position: this.position,
            size: this.size,
            screenBounds: this.screenBounds,
            sphereColor: sphereColor, // Include sphere color!
            timestamp: Date.now()
        };

        try {
            const allWindows = JSON.parse(localStorage.getItem('windows') || '{}');
            allWindows[this.id] = windowData;
            localStorage.setItem('windows', JSON.stringify(allWindows));
        } catch (error) {
            console.error('Error saving to localStorage:', error);
        }
    }

    loadExistingWindows() {
        try {
            const allWindows = JSON.parse(localStorage.getItem('windows') || '{}');

            // Update other windows map
            for (const [windowId, windowData] of Object.entries(allWindows)) {
                if (windowId !== this.id) {
                    this.otherWindows.set(windowId, windowData);
                }
            }
        } catch (error) {
            console.error('Error loading existing windows:', error);
        }
    }

    handleWindowUpdate(newValue) {
        if (!newValue) return;

        try {
            const allWindows = JSON.parse(newValue);

            // Update other windows map
            for (const [windowId, windowData] of Object.entries(allWindows)) {
                if (windowId !== this.id) {
                    this.otherWindows.set(windowId, windowData);
                }
            }
        } catch (error) {
            console.error('Error parsing window data:', error);
        }
    }

    trackWindowMovement() {
        // Movement tracking is now done in the main animation loop
        // for real-time updates at 60fps
    }

    findWindowAtPosition(globalX, globalY) {
        for (const [windowId, windowData] of this.otherWindows) {
            const bounds = windowData.screenBounds;
            if (
                globalX >= bounds.left &&
                globalX <= bounds.right &&
                globalY >= bounds.top &&
                globalY <= bounds.bottom
            ) {
                return windowData;
            }
        }
        return null;
    }

    isWindowAdjacent(otherWindow) {
        const threshold = 50; // Pixels of proximity to consider "adjacent"

        const myBounds = this.screenBounds;
        const otherBounds = otherWindow.screenBounds;

        // Check if windows are close enough
        const horizontalOverlap = !(
            myBounds.right < otherBounds.left - threshold ||
            myBounds.left > otherBounds.right + threshold
        );

        const verticalOverlap = !(
            myBounds.bottom < otherBounds.top - threshold ||
            myBounds.top > otherBounds.bottom + threshold
        );

        return horizontalOverlap || verticalOverlap;
    }

    getOtherWindows() {
        return Array.from(this.otherWindows.values());
    }

    cleanupStaleWindows() {
        try {
            const allWindows = JSON.parse(localStorage.getItem('windows') || '{}');
            const cleaned = cleanupOldData(allWindows, 5000);
            localStorage.setItem('windows', JSON.stringify(cleaned));
        } catch (error) {
            console.error('Error cleaning up stale windows:', error);
        }
    }

    cleanup() {
        try {
            const allWindows = JSON.parse(localStorage.getItem('windows') || '{}');
            delete allWindows[this.id];
            localStorage.setItem('windows', JSON.stringify(allWindows));
        } catch (error) {
            console.error('Error during cleanup:', error);
        }
    }

    getWindowCount() {
        return this.otherWindows.size + 1; // +1 for current window
    }
}
