<script>
	import JDG_NOTIFICATION_TYPES from '$lib/schemas/jdg-notification-types.js';
	import JDG_SAVE_STATUS from '$lib/schemas/jdg-save-status.js';

	import { reloadImageMetaRegistryAfterSave } from '$lib/jdg-state-management.js';
	import { repoName } from '$lib/stores/jdg-ui-store.js';
	import {
		draftImageRegistryRepo,
		saveFunction,
		saveStatus,
		selectedGalleryRegistryRepo
	} from '$lib/stores/jdg-temp-store.js';

	import { JDGButton, JDGNotificationBanner, runFnSyncOrAsync } from '$lib/index.js';
	import { jdgSizes } from '$lib/jdg-shared-styles.js';

	export let showBanner = false;
	export let scrollOnStatusChange = true;

	let isReloadingRegistry = false;

	$: reloadRegistryRepoName = $selectedGalleryRegistryRepo || $draftImageRegistryRepo || $repoName;

	// Show the banner when there's a valid save status
	$: {
		if ($saveStatus !== null && $saveStatus !== undefined) {
			showBanner = true;
		} else {
			showBanner = false;
		}

		// Auto-dismiss success messages after a delay (but not successPersistent)
		if ($saveStatus?.notificationType !== JDG_NOTIFICATION_TYPES.successPersistent) {
			if (
				$saveStatus === JDG_SAVE_STATUS.loadSucccess ||
				$saveStatus === JDG_SAVE_STATUS.saveSuccess
			) {
				setTimeout(() => {
					saveStatus.set(null);
				}, 2000);
			}
		}
	}

	const onClickReloadRegistry = async () => {
		if (isReloadingRegistry || !reloadRegistryRepoName) return;
		isReloadingRegistry = true;
		try {
			await reloadImageMetaRegistryAfterSave(reloadRegistryRepoName);
		} catch (err) {
			alert(`Failed to reload registry: ${err.message}`);
		} finally {
			isReloadingRegistry = false;
		}
	};
</script>

<JDGNotificationBanner
	{showBanner}
	message={$saveStatus?.label}
	notificationType={$saveStatus?.notificationType}
	standalone={true}
	showCloseButton={false}
	{scrollOnStatusChange}
>
	{#if $saveStatus === JDG_SAVE_STATUS.unsavedChanges}
		<JDGButton
			label={'Save'}
			faIcon={'fa-floppy-disk'}
			onClickFunction={() => {
				runFnSyncOrAsync($saveFunction);
			}}
			fontSize={jdgSizes.bannerButtonFontSize}
			paddingTopBottom={'3px'}
			paddingLeftRight={'10px'}
		/>
	{/if}
	{#if $saveStatus === JDG_SAVE_STATUS.saveSuccessRebuilding}
		<JDGButton
			label={isReloadingRegistry ? 'Reloading...' : 'Reload registry'}
			faIcon={isReloadingRegistry ? 'fa-spinner fa-spin' : 'fa-rotate-right'}
			onClickFunction={onClickReloadRegistry}
			fontSize={jdgSizes.bannerButtonFontSize}
			paddingTopBottom={'3px'}
			paddingLeftRight={'10px'}
			isEnabled={!isReloadingRegistry && Boolean(reloadRegistryRepoName)}
		/>
	{/if}
</JDGNotificationBanner>
