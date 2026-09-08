<script>
	import { onDestroy } from 'svelte';
	import { css } from '@emotion/css';

	import { colorMode } from '$lib/stores/jdg-ui-store.js';
	import { jdgBreakpoints, jdgColors, jdgSizes, themeColors } from '$lib/jdg-shared-styles.js';
	import JDGSelect from '../Input/JDGSelect.svelte';

	export let year;
	export let rowCss = '';
	export let yearColumnCss = '';
	export let labelCss = '';
	export let stackFirstCss = '';
	export let stackSecondCss = '';
	export let enableYearJump = true;
	export let isJumpOpen = false;
	export let onClick = () => {};
	export let onDismiss = () => {};
	export let optionsGroup = undefined;
	export let inputValue = '';
	export let onSelectChange = () => {};

	/** Four-digit years → two lines (e.g. 19 / 78); otherwise null for a single-line label. */
	function splitYearHeadingForDisplay(value) {
		if (typeof value !== 'number' || !Number.isFinite(value)) return null;
		const y = Math.trunc(value);
		if (y < 1000 || y > 9999) return null;
		const s = String(y);
		return [s.slice(0, 2), s.slice(2)];
	}

	$: yearPair = splitYearHeadingForDisplay(year);

	let yearButtonEl;
	let jumpPanelEl;
	let listeningForOutsidePointer = false;

	function onOutsidePointerDown(event) {
		if (!isJumpOpen) return;
		const target = event.target;
		if (!(target instanceof Node)) return;
		if (jumpPanelEl && jumpPanelEl.contains(target)) return;
		if (yearButtonEl && yearButtonEl.contains(target)) return;
		onDismiss();
	}

	function bindOutsidePointerListener() {
		if (typeof window === 'undefined' || listeningForOutsidePointer) return;
		window.addEventListener('pointerdown', onOutsidePointerDown, true);
		listeningForOutsidePointer = true;
	}

	function unbindOutsidePointerListener() {
		if (typeof window === 'undefined' || !listeningForOutsidePointer) return;
		window.removeEventListener('pointerdown', onOutsidePointerDown, true);
		listeningForOutsidePointer = false;
	}

	$: if (isJumpOpen) {
		bindOutsidePointerListener();
	} else {
		unbindOutsidePointerListener();
	}

	onDestroy(unbindOutsidePointerListener);

	const yearTextButtonCss = css`
		display: block;
		width: 100%;
		appearance: none;
		background: none;
		border: none;
		padding: 0;
		margin: 0;
		font: inherit;
		font-weight: inherit;
		letter-spacing: inherit;
		line-height: inherit;
		color: inherit;
		text-align: inherit;
		cursor: pointer;
		&:hover,
		&:focus-visible {
			opacity: 0.75;
		}
		&:focus-visible {
			outline: 2px solid ${jdgColors.active};
			outline-offset: 2px;
			border-radius: 4px;
		}
	`;

	const headingRowCss = css`
		position: relative;
	`;

	/** Matches the inter-item `gap` in `JDGTimelineEvent` `eventRowCss` (none at desktop). */
	const rowGapCss = css`
		@media (max-width: ${jdgBreakpoints.width[0].toString() + jdgBreakpoints.unit}) {
			gap: ${jdgSizes.nTimelineEventGapSize / 4 + jdgSizes.timelineUnit};
		}
		@media (min-width: ${jdgBreakpoints.width[0].toString() +
			jdgBreakpoints.unit}) and (max-width: ${jdgBreakpoints.width[1].toString() +
			jdgBreakpoints.unit}) {
			gap: ${jdgSizes.nTimelineEventGapSize / 4 + jdgSizes.timelineUnit};
		}
	`;

	/**
	 * Matches the extra right margin `JDGTimelineEvent` puts on its date/year column
	 * (`eventDateYearCss > :nth-child(1)`), so the node/line/panel land on the spine.
	 */
	const yearColumnGapCss = css`
		@media (max-width: ${jdgBreakpoints.width[0].toString() + jdgBreakpoints.unit}) {
			margin-right: ${jdgSizes.nTimelineEventGapSize / 4 + jdgSizes.timelineUnit};
		}
		@media (min-width: ${jdgBreakpoints.width[0].toString() +
			jdgBreakpoints.unit}) and (max-width: ${jdgBreakpoints.width[1].toString() +
			jdgBreakpoints.unit}) {
			margin-right: ${jdgSizes.nTimelineEventGapSize / 4 + jdgSizes.timelineUnit};
		}
		@media (min-width: ${jdgBreakpoints.width[1].toString() + jdgBreakpoints.unit}) {
			margin-right: ${jdgSizes.timelineEventGapSize};
		}
	`;

	$: headingRowOpenCss = isJumpOpen
		? css`
				z-index: 4;
			`
		: '';

	let eventNodeCss = css``;
	$: eventNodeCss = css`
		flex-shrink: 0;
		height: ${jdgSizes.timelineEventNodeSize};
		aspect-ratio: 1;
		border-radius: 1rem;
		background-color: ${$themeColors.textSecondary};
		margin-left: ${-((jdgSizes.nTimelineEventNodeSize - jdgSizes.nTimelineSpineWidth) / 2) +
		jdgSizes.timelineUnit};
	`;

	// The connector line only shows on desktop, matching `JDGTimelineEvent`.
	let eventLineCss = css``;
	$: eventLineCss = css`
		display: none;
		flex-shrink: 0;
		width: 2rem;
		height: ${jdgSizes.nTimelineEventNodeSize / 3 + jdgSizes.timelineUnit};
		background-color: ${$themeColors.textSecondary};
		@media (min-width: ${jdgBreakpoints.width[1].toString() + jdgBreakpoints.unit}) {
			display: flex;
		}
	`;

	/**
	 * Fills the remaining row width (like `.timeline-event-content-outer-container`) so the
	 * absolutely-positioned panel can anchor to both the content start and the row's right edge.
	 */
	const jumpSlotCss = css`
		position: relative;
		flex: 1 1 0;
		min-width: 0;
		align-self: center;
		height: 0;
		overflow: visible;
	`;

	let jumpPanelCss = css``;
	$: jumpPanelCss = css`
		position: absolute;
		left: 3px;
		right: 3px;
		top: 0;
		transform: translateY(-50%);
		z-index: 2;
		width: auto;
		max-width: 16rem;
		box-sizing: border-box;
		height: max-content;
		display: flex;
		flex-direction: column;
		align-items: stretch;
		justify-content: flex-start;
		gap: 8px;
		padding: 8px;
		border-radius: 8px;
		background-color: ${$colorMode === 'dark'
			? 'rgba(40, 40, 40, 0.96)'
			: 'rgba(245, 245, 245, 0.96)'};
		box-shadow: 0 4px 16px rgba(0, 0, 0, ${$colorMode === 'dark' ? 0.45 : 0.18});
	`;

	let jumpLabelCss = css``;
	$: jumpLabelCss = css`
		margin: 0;
		font-weight: bold;
		line-height: 1.2;
		color: ${$themeColors.text};
		font-size: ${jdgSizes.fontSizeBodySm};
	`;
</script>

<div
	class="timeline-decade-heading {rowCss} {headingRowCss} {headingRowOpenCss} {enableYearJump
		? rowGapCss
		: ''}"
	data-timeline-year={year}
>
	<div class="timeline-decade-heading__year {yearColumnCss} {enableYearJump ? yearColumnGapCss : ''}">
		<p class="timeline-decade-heading__label {labelCss}">
			{#if enableYearJump}
				<button
					bind:this={yearButtonEl}
					type="button"
					class={yearTextButtonCss}
					title="Jump to another year"
					aria-label="Jump to another year"
					aria-expanded={isJumpOpen}
					on:click|stopPropagation={() => onClick(year)}
				>
					{#if yearPair}
						<span class={stackFirstCss}>{yearPair[0]}</span><span class={stackSecondCss}
							>{yearPair[1]}</span
						>
					{:else}
						{year}
					{/if}
				</button>
			{:else if yearPair}
				<span class={stackFirstCss}>{yearPair[0]}</span><span class={stackSecondCss}
					>{yearPair[1]}</span
				>
			{:else}
				{year}
			{/if}
		</p>
	</div>
	{#if enableYearJump && isJumpOpen}
		<div class={eventNodeCss} aria-hidden="true"></div>
		<div class={eventLineCss} aria-hidden="true"></div>
		<div class={jumpSlotCss}>
			<div
				bind:this={jumpPanelEl}
				class={jumpPanelCss}
				on:change={onSelectChange}
				on:click|stopPropagation
				on:keydown|stopPropagation
				role="presentation"
			>
				<div class={jumpLabelCss}>Jump to year</div>
				<JDGSelect {optionsGroup} bind:inputValue />
			</div>
		</div>
	{/if}
</div>
