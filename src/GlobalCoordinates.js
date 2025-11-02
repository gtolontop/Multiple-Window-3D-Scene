// Global coordinate system for perfect synchronization
export class GlobalCoordinates {
    constructor() {
        // Initialize global sync time
        this.initGlobalTime();
    }

    initGlobalTime() {
        // Try to get shared start time from localStorage
        const storedTime = localStorage.getItem('global_start_time');

        if (!storedTime) {
            // First window - set the global time
            this.globalStartTime = Date.now();
            localStorage.setItem('global_start_time', this.globalStartTime.toString());
        } else {
            // Use existing global time
            this.globalStartTime = parseInt(storedTime);
        }
    }

    // Get synchronized time across all windows
    getGlobalTime() {
        return (Date.now() - this.globalStartTime) * 0.001;
    }

    // Convert screen coordinates to Three.js world coordinates
    screenToWorld(screenX, screenY, windowManager, camera) {
        // Screen position relative to this window
        const localX = screenX - windowManager.position.x;
        const localY = screenY - windowManager.position.y;

        // Convert to Three.js coordinates (centered, Y-inverted)
        const worldX = localX - windowManager.size.width / 2;
        const worldY = -(localY - windowManager.size.height / 2);

        return { x: worldX, y: worldY };
    }

    // Convert Three.js world coordinates to screen coordinates
    worldToScreen(worldX, worldY, windowManager) {
        // Convert from Three.js coordinates to window-relative
        const localX = worldX + windowManager.size.width / 2;
        const localY = -(worldY - windowManager.size.height / 2);

        // Convert to global screen coordinates
        const screenX = windowManager.position.x + localX;
        const screenY = windowManager.position.y + localY;

        return { x: screenX, y: screenY };
    }

    // Check if a world position is visible in the current window
    isVisibleInWindow(worldX, worldY, windowManager) {
        const halfWidth = windowManager.size.width / 2;
        const halfHeight = windowManager.size.height / 2;

        return (
            worldX >= -halfWidth &&
            worldX <= halfWidth &&
            worldY >= -halfHeight &&
            worldY <= halfHeight
        );
    }
}
