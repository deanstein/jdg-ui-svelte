/*** CORE EXPORTS ***/

// 🧠 Schemas
export { default as jdgImageMeta } from './schemas/jdg-image-meta.js';
export { default as JDG_NOTIFICATION_TYPES } from './schemas/jdg-notification-types.js';
export { default as jdgNavItem } from './schemas/jdg-nav-item.js';
// 🕰️ Timeline Schemas
export { default as jdgTimelineEvent } from './schemas/timeline/jdg-timeline-event.js';
export { default as jdgTimelineHost } from './schemas/timeline/jdg-timeline-host.js';
export { default as jdgTimelineEventImage } from './schemas/timeline/jdg-timeline-event-image.js';
export { default as jdgTimelineEventReference } from './schemas/timeline/jdg-timeline-event-reference.js';
export {
	default as JDG_TIMELINE_EVENT_TYPES,
	JDG_TIMELINE_EVENT_KEYS
} from './schemas/timeline/jdg-timeline-event-types.js';
export { default as jdgTimelineRowItem } from './schemas/timeline/jdg-timeline-row-item.js';

// 🏪 Stores
export * from './stores/jdg-ui-store.js';
export { default as jdgSharedUrlsStore } from './stores/jdg-shared-urls-store.js';

// 🔑 Context keys (for Svelte setContext/getContext)
export { default as JDG_CONTEXTS } from './jdg-contexts.js';

// 🧩 Management & State (named exports — export * is correct)
export * from './jdg-persistence-management.js';
export * from './jdg-state-management.js';
export * from './jdg-ui-management.js';

// 🛠️ Utilities (named exports)
export * from './jdg-utils.js';

// 🧵 Shared Assets
export * from './jdg-shared-strings.js';
export * from './jdg-shared-styles.js';
export { default as getJdgImageMetaRegistry } from './jdg-image-meta-registry.js';

/*** SVELTE EXPORTS ***/

import JDGAccentBlock from './components/JDGAccentBlock.svelte';
export { JDGAccentBlock };

import JDGAccentBlockWithText from './components/JDGAccentBlockWithText.svelte';
export { JDGAccentBlockWithText };

import JDGAccentText from './components/JDGAccentText.svelte';
export { JDGAccentText };

import JDGAdminLoginModal from './components/DevTools/JDGAdminLoginModal.svelte';
export { JDGAdminLoginModal };

import JDGAnimateOnVisible from './components/JDGAnimateOnVisible.svelte';
export { JDGAnimateOnVisible };

import JDGAnchorTag from './components/JDGAnchorTag.svelte';
export { JDGAnchorTag };

import JDGAppContainer from './components/JDGAppContainer.svelte';
export { JDGAppContainer };

import JDGBackground from './components/JDGBackground.svelte';
export { JDGBackground };

import JDGBodyCopy from './components/JDGBodyCopy.svelte';
export { JDGBodyCopy };

import JDGButton from './components/Input/JDGButton.svelte';
export { JDGButton };

import JDGCheckbox from './components/Input/JDGCheckbox.svelte';
export { JDGCheckbox };

import JDGClipFade from './components/JDGClipFade.svelte';
export { JDGClipFade };

import JDGColorModeToggle from './components/JDGColorModeToggle.svelte';
export { JDGColorModeToggle };

import JDGCombobox from './components/Input/JDGCombobox.svelte';
export { JDGCombobox };

import JDGComposeButton from './components/Compose/JDGComposeButton.svelte';
export { JDGComposeButton };

import JDGComposeToolbar from './components/Compose/JDGComposeToolbar.svelte';
export { JDGComposeToolbar };

import JDGContentBoxFloating from './components/JDGContentBoxFloating.svelte';
export { JDGContentBoxFloating };

import JDGContentContainer from './components/JDGContentContainer.svelte';
export { JDGContentContainer };

import JDGDatePicker from './components/Input/JDGDatePicker.svelte';
export { JDGDatePicker };

import JDGDevToolbar from './components/DevTools/JDGDevToolbar.svelte';
export { JDGDevToolbar };

import JDGDevToolbarSticky from './components/DevTools/JDGDevToolbarSticky.svelte';
export { JDGDevToolbarSticky };

import JDGDevOverlay from './components/DevTools/JDGDevOverlay.svelte';
export { JDGDevOverlay };

import JDGFeatureCard from './components/JDGFeatureCard.svelte';
export { JDGFeatureCard };

import JDGFlyout from './components/Input/JDGFlyout.svelte';
export { JDGFlyout };

import JDGForm from './components/Input/JDGForm.svelte';
export { JDGForm };

import JDGFooter from './components/JDGFooter.svelte';
export { JDGFooter };

import JDGFullWidthContainer from './components/JDGFullWidthContainer.svelte';
export { JDGFullWidthContainer };

import JDGGridLayout from './components/JDGGridLayout.svelte';
export { JDGGridLayout };

import JDGH3H4 from './components/JDGH3H4.svelte';
export { JDGH3H4 };

import JDGHeader from './components/JDGHeader.svelte';
export { JDGHeader };

import JDGIFrame from './components/JDGIFrame.svelte';
export { JDGIFrame };

import JDGImage from './components/Image/JDGImage.svelte';
export { JDGImage };

import JDGImageAvatar from './components/Image/JDGImageAvatar.svelte';
export { JDGImageAvatar };

import JDGMissingImageKeys from './components/Image/JDGMissingImageKeys.svelte';
export { JDGMissingImageKeys };

import JDGImageCaptionAttribution from './components/Image/JDGImageCaptionAttribution.svelte';
export { JDGImageCaptionAttribution };

import JDGImageCarousel from './components/Image/JDGImageCarousel.svelte';
export { JDGImageCarousel };

import JDGImageCompare from './components/Image/JDGImageCompare.svelte';
export { JDGImageCompare };

import JDGImageFullWidth from './components/Image/JDGImageFullWidth.svelte';
export { JDGImageFullWidth };

import JDGImageHybridGridCarousel from './components/Image/JDGImageHybridGridCarousel.svelte';
export { JDGImageHybridGridCarousel };

import JDGImageMetaModal from './components/Image/JDGImageMetaModal.svelte';
export { JDGImageMetaModal };

import JDGImageRegistryGallery from './components/Image/JDGImageRegistryGallery.svelte';
export { JDGImageRegistryGallery };

import JDGImageRegistryGalleryModal from './components/Image/JDGImageRegistryGalleryModal.svelte';
export { JDGImageRegistryGalleryModal };

import JDGImageSelector from './components/Image/JDGImageSelector.svelte';
export { JDGImageSelector };

import JDGImageTile from './components/Image/JDGImageTile.svelte';
export { JDGImageTile };

import JDGImageThumbnailGroup from './components/Image/JDGImageThumbnailGroup.svelte';
export { JDGImageThumbnailGroup };

import JDGImageToolbar from './components/Image/JDGImageToolbar.svelte';
export { JDGImageToolbar };

import JDGImageViewerModal from './components/Image/JDGImageViewerModal.svelte';
export { JDGImageViewerModal };

import JDGInputContainer from './components/Input/JDGInputContainer.svelte';
export { JDGInputContainer };

import JDGInputHint from './components/Input/JDGInputHint.svelte';
export { JDGInputHint };

import JDGJumpTo from './components/Nav/JDGJumpTo.svelte';
export { JDGJumpTo };

import JDGLoadingOverlay from './components/JDGLoadingOverlay.svelte';
export { JDGLoadingOverlay };

import JDGMaintenanceOverlay from './components/JDGMaintenanceOverlay.svelte';
export { JDGMaintenanceOverlay };

import JDGModal from './components/JDGModal.svelte';
export { JDGModal };

import JDGModalActionsBar from './components/JDGModalActionsBar.svelte';
export { JDGModalActionsBar };

import JDGNavItem from './components/Nav/JDGNavItem.svelte';
export { JDGNavItem };

import JDGNotificationBanner from './components/JDGNotificationBanner.svelte';
export { JDGNotificationBanner };

import JDGOverlay from './components/JDGOverlay.svelte';
export { JDGOverlay };

import JDGOverlayCarousel from './components/JDGOverlayCarousel.svelte';
export { JDGOverlayCarousel };

import JDGPortal from './components/JDGPortal.svelte';
export { JDGPortal };

import JDGVersionPackageJson from './components/Version/JDGVersionPackageJson.svelte';
export { JDGVersionPackageJson };

import JDGVersionNpmPackage from './components/Version/JDGVersionNpmPackage.svelte';
export { JDGVersionNpmPackage };

import JDGSaveStateBanner from './components/JDGSaveStateBanner.svelte';
export { JDGSaveStateBanner };

import JDGScrollBox from './components/JDGScrollBox.svelte';
export { JDGScrollBox };

import JDGScrollToTop from './components/JDGScrollToTop.svelte';
export { JDGScrollToTop };

import JDGSelect from './components/Input/JDGSelect.svelte';
export { JDGSelect };

import JDGSlider from './components/Input/JDGSlider.svelte';
export { JDGSlider };

import JDGSideNav from './components/Nav/JDGSideNav.svelte';
export { JDGSideNav };

import JDGSocialMedia from './components/JDGSocialMedia.svelte';
export { JDGSocialMedia };

import JDGStoreView from './components/DevTools/JDGStoreView.svelte';
export { JDGStoreView };

import JDGStripesHorizontal from './components/JDGStripesHorizontal.svelte';
export { JDGStripesHorizontal };

import JDGTextArea from './components/Input/JDGTextArea.svelte';
export { JDGTextArea };

import JDGTextInput from './components/Input/JDGTextInput.svelte';
export { JDGTextInput };

import JDGTimeline from './components/Timeline/JDGTimeline.svelte';
export { JDGTimeline };

import JDGTimelineEvent from './components/Timeline/JDGTimelineEvent.svelte';
export { JDGTimelineEvent };

import JDGTimelineEventForm from './components/Timeline/JDGTimelineEventForm.svelte';
export { JDGTimelineEventForm };

import JDGTimelineEventFormCarousel from './components/Timeline/JDGTimelineEventFormCarousel.svelte';
export { JDGTimelineEventFormCarousel };

import JDGTimelineEventModal from './components/Timeline/JDGTimelineEventModal.svelte';
export { JDGTimelineEventModal };

import JDGTopNav from './components/Nav/JDGTopNav.svelte';
export { JDGTopNav };

import JDGUpNext from './components/Nav/JDGUpNext.svelte';
export { JDGUpNext };

/*** SVG COMPONENTS ***/
import JDGCloseIcon from './assets/svg/JDGCloseIcon.svelte';
export { JDGCloseIcon };

import JDGLoadingSpinner from './assets/svg/JDGLoadingSpinner.svelte';
export { JDGLoadingSpinner };

import JDGMenuIcon from './assets/svg/JDGMenuIcon.svelte';
export { JDGMenuIcon };

import JDGMidModRectangles from './assets/svg/JDGMidModRectangles.svelte';
export { JDGMidModRectangles };

import JDGRandomDelaunay from './assets/svg/JDGRandomDelaunay.svelte';
export { JDGRandomDelaunay };

import JDGRandomGradient from './assets/svg/JDGRandomGradient.svelte';
export { JDGRandomGradient };

import JDGStretchedTriangles from './assets/svg/JDGStretchedTriangles.svelte';
export { JDGStretchedTriangles };
