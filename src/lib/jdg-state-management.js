import { requireAdminMode } from './jdg-ui-management.js';
import {
	appAccentColors,
	highestZIndex,
	imageAspectRatios,
	imageViewerMeta,
	jumpToNavItems,
	showImageViewerModal,
	showNavSidebar,
	showDevTools,
	imagesLoading
} from './stores/jdg-ui-store.js';
import JDG_SAVE_STATUS from './schemas/jdg-save-status.js';
import {
	clearImageMetaRegistryCache,
	fetchImageMetaRegistry
} from './jdg-persistence-management.js';
import {
	draftImageMetaRegistry,
	draftImageRegistryRepo,
	registryReloadVersion,
	saveStatus
} from './stores/jdg-temp-store.js';
import { jdgSizes } from './jdg-shared-styles.js';

//
// ACCENT COLORS + HEADER STRIPES
//

export const getAccentColors = () => {
	let currentAccentColors;
	appAccentColors.subscribe((currentValue) => {
		currentAccentColors = currentValue;
	});
	return currentAccentColors;
};

//
// IMAGES
//

export const recordImageAspectRatio = (src, imageWidth, imageHeight, overwriteIfLarger = false) => {
	const imageAspectRatio = imageWidth / imageHeight;
	let updateNeeded = false; // only update the store when needed

	imageAspectRatios.subscribe((store) => {
		const prevAspectRatio = store[src]?.aspectRatio || 0;
		const prevWidth = store[src]?.width || 0;
		const prevHeight = store[src]?.height || 0;

		if (
			(imageWidth * imageHeight > prevWidth * prevHeight && overwriteIfLarger) ||
			Math.abs(imageAspectRatio - prevAspectRatio) > jdgSizes.imageAspectRatioUpdateThreshold
		) {
			updateNeeded = true;
		}
	});

	// only update the store the aspectRatio has changed considerably
	// and if the source width and height are larger (more accurate aspect ratio)
	if (updateNeeded) {
		imageAspectRatios.update((store) => {
			store = {
				...store,
				[src]: { width: imageWidth, height: imageHeight, aspectRatio: imageAspectRatio }
			};
			return store;
		});
	}
};

export const getImageAspectRatioRecord = (src) => {
	let aspectRatio = 0.0;
	imageAspectRatios.subscribe((store) => {
		aspectRatio = store[src]?.aspectRatio || 0.0;
	})();
	return aspectRatio;
};

//
// IMAGE LOADING STATE
//

export const addImageLoading = (src) => {
	imagesLoading.update((currentValue) => {
		currentValue.push(src);
		return currentValue;
	});
};

export const removeImageLoading = (src) => {
	imagesLoading.update((currentValue) => {
		const index = currentValue.findIndex((item) => JSON.stringify(item) === JSON.stringify(src));
		if (index !== -1) {
			currentValue.splice(index, 1);
		}
		return currentValue;
	});
};

//
// IMAGE DETAIL MODAL
//

export const showImageDetailModal = (imageMeta) => {
	showImageViewerModal.set(true);
	imageViewerMeta.set(imageMeta);
};

export const hideImageDetailModal = () => {
	showImageViewerModal.set(false);
	imageViewerMeta.set(undefined);
	// Clear registry context set by gallery when viewing a different registry
	draftImageMetaRegistry.set(undefined);
	draftImageRegistryRepo.set(undefined);
};

// Re-fetch image meta registry from GitHub after a save so editing can continue in-session
export const reloadImageMetaRegistryAfterSave = async (repoName) => {
	if (!repoName) {
		throw new Error('No image registry repo selected. Cannot reload registry.');
	}

	saveStatus.set(JDG_SAVE_STATUS.loading);

	try {
		clearImageMetaRegistryCache(repoName);
		const registry = await fetchImageMetaRegistry(repoName);
		draftImageMetaRegistry.set(registry);
		draftImageRegistryRepo.set(repoName);
		registryReloadVersion.update((version) => version + 1);
		saveStatus.set(null);
		return registry;
	} catch (err) {
		console.error('Failed to reload image meta registry:', err);
		saveStatus.set(JDG_SAVE_STATUS.saveFailed);
		throw err;
	}
};

//
// JUMP-TO
//

export const resetJumpToNavItems = () => {
	jumpToNavItems.update((currentValue) => {
		currentValue = [];
		return currentValue;
	});
};

export const addJumpToNavItem = (navItem) => {
	jumpToNavItems.update((currentValue) => {
		currentValue.push(navItem);
		return currentValue;
	});
};

export const removeJumpToNavItem = (navItem) => {
	jumpToNavItems.update((currentValue) => {
		const index = currentValue.findIndex(
			(item) => JSON.stringify(item) === JSON.stringify(navItem)
		);
		if (index !== -1) {
			currentValue.splice(index, 1);
		}
		return currentValue;
	});
};

//
// NAV SIDEBAR
//

export const getIsNavSideBarOpen = () => {
	let isOpen;
	showNavSidebar.subscribe((currentValue) => {
		isOpen = currentValue;
	});

	return isOpen;
};

//
// Z-INDICES
//

export const incrementHighestZIndex = () => {
	let newZIndex;
	highestZIndex.update((currentValue) => {
		currentValue + 1;
		newZIndex = currentValue;
		return currentValue;
	});
	return newZIndex;
};

export const getHighestZIndex = () => {
	let zIndex = 0;
	highestZIndex.subscribe((currentValue) => {
		zIndex = currentValue;
	});
	return zIndex;
};

//
// DEV TOOLS
//

export const toggleDevTools = () => {
	requireAdminMode(() => {
		showDevTools.update((currentValue) => {
			currentValue = !currentValue;
			return currentValue;
		});
	});
};
