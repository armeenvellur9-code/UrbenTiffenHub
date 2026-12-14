// ==================== IMAGE STORAGE UTILITY ====================
// Manages hero images for HomeChefs with Base64 persistence using localStorage
// Supports multiple chefs with unique IDs

const IMAGE_STORAGE_KEY = 'uthChefHeroImages';
const IMAGE_SIZE_LIMIT = 500 * 1024; // 500KB per image

/**
 * Initializes the image storage system
 */
function initializeImageStorage() {
    if (!localStorage.getItem(IMAGE_STORAGE_KEY)) {
        localStorage.setItem(IMAGE_STORAGE_KEY, JSON.stringify({}));
    }
}

/**
 * Converts a File object to Base64 Data URL
 * @param {File} file - The image file to convert
 * @param {Function} callback - Called with (dataUrl, error)
 */
function fileToDataURL(file, callback) {
    if (!file) {
        callback(null, 'No file provided');
        return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
        callback(null, 'Invalid file type. Please select an image.');
        return;
    }

    // Validate file size
    if (file.size > 150 * 1024 * 1024) { // 150MB max
        callback(null, 'File too large. Maximum 150MB allowed.');
        return;
    }

    const reader = new FileReader();

    reader.onload = function (event) {
        const dataUrl = event.target.result;
        callback(dataUrl, null);
    };

    reader.onerror = function () {
        callback(null, 'Failed to read file');
    };

    reader.readAsDataURL(file);
}

/**
 * Compresses an image (Base64) to reduce storage size
 * @param {String} dataUrl - The Base64 image data URL
 * @param {Function} callback - Called with (compressedDataUrl, error)
 */
function compressImageData(dataUrl, callback) {
    const canvas = document.getElementById('imageCompressionCanvas');
    if (!canvas) {
        callback(dataUrl, null);
        return;
    }

    const img = new Image();

    img.onload = function () {
        // Resize to max dimensions
        const maxWidth = 1200;
        const maxHeight = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
            if (width > maxWidth) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
            }
        } else {
            if (height > maxHeight) {
                width = Math.round((width * maxHeight) / height);
                height = maxHeight;
            }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
            callback(dataUrl, null);
            return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        try {
            // Compress to 70% quality JPEG
            const compressedUrl = canvas.toDataURL('image/jpeg', 0.7);
            callback(compressedUrl, null);
        } catch (error) {
            callback(dataUrl, null);
        }
    };

    img.onerror = function () {
        callback(dataUrl, null);
    };

    img.src = dataUrl;
}

/**
 * Saves a hero image for a specific chef
 * @param {String|Number} chefId - Unique chef identifier
 * @param {String} dataUrl - Base64 image data URL
 * @returns {Object} - { success: boolean, message: string, chefId: string }
 */
function saveChefHeroImage(chefId, dataUrl) {
    if (!chefId || !dataUrl) {
        return { success: false, message: 'Chef ID and image data required' };
    }

    const chefIdStr = String(chefId);

    try {
        const images = JSON.parse(localStorage.getItem(IMAGE_STORAGE_KEY)) || {};

        // Check size before storing
        const estimatedSize = dataUrl.length;
        if (estimatedSize > IMAGE_SIZE_LIMIT) {
            return {
                success: false,
                message: `Image too large (${Math.round(estimatedSize / 1024)}KB). Try compressing further.`
            };
        }

        images[chefIdStr] = {
            dataUrl: dataUrl,
            savedAt: new Date().toISOString(),
            size: estimatedSize
        };

        localStorage.setItem(IMAGE_STORAGE_KEY, JSON.stringify(images));

        return {
            success: true,
            message: 'Hero image saved successfully',
            chefId: chefIdStr
        };
    } catch (error) {
        if (error.name === 'QuotaExceededError') {
            return { success: false, message: 'Storage quota exceeded. Please clear data or use a smaller image.' };
        }
        return { success: false, message: 'Failed to save image: ' + error.message };
    }
}

/**
 * Retrieves a hero image for a specific chef
 * @param {String|Number} chefId - Unique chef identifier
 * @returns {String|null} - Base64 image data URL or null if not found
 */
function getChefHeroImage(chefId) {
    if (!chefId) {
        return null;
    }

    try {
        const images = JSON.parse(localStorage.getItem(IMAGE_STORAGE_KEY)) || {};
        const chefIdStr = String(chefId);
        const imageData = images[chefIdStr];

        if (imageData && imageData.dataUrl) {
            return imageData.dataUrl;
        }
        return null;
    } catch (error) {
        return null;
    }
}

/**
 * Deletes a hero image for a specific chef
 * @param {String|Number} chefId - Unique chef identifier
 * @returns {Object} - { success: boolean, message: string }
 */
function deleteChefHeroImage(chefId) {
    if (!chefId) {
        return { success: false, message: 'Chef ID required' };
    }

    try {
        const images = JSON.parse(localStorage.getItem(IMAGE_STORAGE_KEY)) || {};
        const chefIdStr = String(chefId);

        if (images[chefIdStr]) {
            delete images[chefIdStr];
            localStorage.setItem(IMAGE_STORAGE_KEY, JSON.stringify(images));
            return { success: true, message: 'Hero image deleted' };
        }

        return { success: false, message: 'No image found for this chef' };
    } catch (error) {
        return { success: false, message: 'Failed to delete image: ' + error.message };
    }
}

/**
 * Gets all stored hero images
 * @returns {Object} - Key-value pairs of { chefId: imageData }
 */
function getAllChefHeroImages() {
    try {
        return JSON.parse(localStorage.getItem(IMAGE_STORAGE_KEY)) || {};
    } catch (error) {
        return {};
    }
}

/**
 * Clears all stored hero images
 * @returns {Object} - { success: boolean, message: string }
 */
function clearAllHeroImages() {
    try {
        localStorage.setItem(IMAGE_STORAGE_KEY, JSON.stringify({}));
        return { success: true, message: 'All hero images cleared' };
    } catch (error) {
        return { success: false, message: 'Failed to clear images: ' + error.message };
    }
}

/**
 * Gets storage statistics
 * @returns {Object} - { totalImages: number, totalSize: string, imagesByChef: Object }
 */
function getImageStorageStats() {
    try {
        const images = JSON.parse(localStorage.getItem(IMAGE_STORAGE_KEY)) || {};
        const imageIds = Object.keys(images);
        let totalSize = 0;

        const imagesByChef = {};
        imageIds.forEach((chefId) => {
            const size = images[chefId].size || 0;
            totalSize += size;
            imagesByChef[chefId] = {
                size: `${Math.round(size / 1024)}KB`,
                savedAt: images[chefId].savedAt
            };
        });

        return {
            totalImages: imageIds.length,
            totalSize: `${Math.round(totalSize / 1024)}KB`,
            imagesByChef: imagesByChef
        };
    } catch (error) {
        return { totalImages: 0, totalSize: '0KB', imagesByChef: {} };
    }
}

// Initialize on load
initializeImageStorage();
