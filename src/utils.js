// Utility functions

export function generateUniqueId() {
    return `window-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function getRandomColor() {
    const colors = [
        0x00ff00, // Green
        0xff0000, // Red
        0x0000ff, // Blue
        0xffff00, // Yellow
        0xff00ff, // Magenta
        0x00ffff, // Cyan
        0xff8800, // Orange
        0x8800ff, // Purple
    ];
    return colors[Math.floor(Math.random() * colors.length)];
}

export function throttle(func, limit) {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

export function isPointInBounds(point, bounds) {
    return (
        point.x >= bounds.left &&
        point.x <= bounds.right &&
        point.y >= bounds.top &&
        point.y <= bounds.bottom
    );
}

export function cleanupOldData(dataObject, maxAge = 5000) {
    const now = Date.now();
    const cleaned = {};

    for (const [key, value] of Object.entries(dataObject)) {
        if (value.timestamp && now - value.timestamp < maxAge) {
            cleaned[key] = value;
        }
    }

    return cleaned;
}
