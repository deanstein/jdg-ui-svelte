<script>
	import { css } from '@emotion/css';
	import { jdgColors } from '$lib/jdg-shared-styles.js';

	export let year;
	export let rowCss = '';
	export let yearColumnCss = '';
	export let labelCss = '';
	export let stackFirstCss = '';
	export let stackSecondCss = '';
	export let enableYearJump = true;
	export let onClick = () => {};

	/** Four-digit years → two lines (e.g. 19 / 78); otherwise null for a single-line label. */
	function splitYearHeadingForDisplay(value) {
		if (typeof value !== 'number' || !Number.isFinite(value)) return null;
		const y = Math.trunc(value);
		if (y < 1000 || y > 9999) return null;
		const s = String(y);
		return [s.slice(0, 2), s.slice(2)];
	}

	$: yearPair = splitYearHeadingForDisplay(year);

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
</script>

<div class="timeline-decade-heading {rowCss}" data-timeline-year={year}>
	<div class="timeline-decade-heading__year {yearColumnCss}">
		<p class="timeline-decade-heading__label {labelCss}">
			{#if enableYearJump}
				<button
					type="button"
					class={yearTextButtonCss}
					title="Jump to another year"
					aria-label="Jump to another year"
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
</div>
