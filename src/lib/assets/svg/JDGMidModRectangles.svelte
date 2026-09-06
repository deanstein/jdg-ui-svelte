<script>
	import { onMount } from 'svelte';
	import * as d3 from 'd3';

	import { getThemePalette } from '$lib/jdg-shared-styles.js';
	import { generateGradient } from '$lib/jdg-graphics-factory.js';
	import { getAccentColors } from '$lib/jdg-state-management.js';
	import { colorMode } from '$lib/stores/jdg-ui-store.js';

	// Number of vertical "columns" of stacked slats across the width. More columns =
	// more, narrower rectangles.
	export let numberOfColumns = 11;
	// How slanted the near-vertical column dividers are, as a fraction of a column's
	// width. 0 = perfectly rectangular slats, higher = more tapered/mid-century.
	export let columnJitterRatio = 0.35;
	// Height of each stacked rectangle within a column, as a fraction of viewport height.
	// Every cell picks a random height in this band, so columns stagger against each other.
	export let minCellRatio = 0.08;
	export let maxCellRatio = 0.24;
	// Probability that any given rectangle is overlaid with the vertical "woodgrain" hatch.
	export let textureChance = 0.35;
	export let drawBorders = true;
	export let borderColorsHex = undefined;
	export let heightMultiplier = 1;

	let containerRef;

	function drawMidModRectangles(mode) {
		if (!containerRef) return;

		d3.select(containerRef).selectAll('*').remove();

		const palette = getThemePalette(mode);
		const isDark = mode === 'dark';

		const width = window.innerWidth;
		const height = window.innerHeight * heightMultiplier;

		const svg = d3
			.select(containerRef)
			.append('svg')
			.attr('width', '100%')
			.attr('height', '100%')
			.attr('preserveAspectRatio', 'xMidYMid slice')
			.attr('viewBox', `0 0 ${width} ${height}`);

		const columnWidth = width / numberOfColumns;

		// Each column is bounded by two near-vertical divider lines. A divider is defined by
		// a top x and a bottom x; the interior dividers are jittered independently top vs.
		// bottom so the slats taper like the mid-century reference. The outermost dividers
		// stay pinned to the screen edges for a clean full bleed.
		const dividers = [];
		for (let i = 0; i <= numberOfColumns; i++) {
			const baseX = i * columnWidth;
			const isEdge = i === 0 || i === numberOfColumns;
			const jitter = () =>
				isEdge
					? 0
					: d3.randomUniform(-columnWidth * columnJitterRatio, columnWidth * columnJitterRatio)();
			dividers.push({ topX: baseX + jitter(), bottomX: baseX + jitter() });
		}

		// x on a divider line at a given y (dividers span the full 0..height band).
		const xAt = (divider, y) => divider.topX + (divider.bottomX - divider.topX) * (y / height);

		// First lay out every cell so we can size the color gradient to match.
		const cells = [];
		for (let c = 0; c < numberOfColumns; c++) {
			const left = dividers[c];
			const right = dividers[c + 1];
			let y = 0;
			while (y < height) {
				const cellHeight = height * d3.randomUniform(minCellRatio, maxCellRatio)();
				const yTop = y;
				const yBottom = Math.min(y + cellHeight, height);
				cells.push({ left, right, yTop, yBottom });
				y = yBottom;
			}
		}

		const fillColors = generateGradient(
			Math.max(cells.length, 3),
			palette.backgroundFillRange0,
			palette.backgroundFillRange1,
			palette.backgroundFillRange2
		);

		const takeFill = () => {
			if (fillColors.length === 0) return palette.backgroundFillRange1;
			return fillColors[Math.floor(Math.random() * fillColors.length)];
		};

		const effectiveBorderColors = borderColorsHex ?? (isDark ? ['#333333FF'] : ['#C3C3C3FF']);
		if (drawBorders) {
			effectiveBorderColors ?? getAccentColors();
		}

		// Vertical "woodgrain" hatch, painted over a subset of the slats for texture.
		const hatchId = `jdg-midmod-hatch-${Math.random().toString(36).slice(2)}`;
		const hatchColor = isDark ? 'rgba(20, 20, 20, 0.35)' : 'rgba(120, 120, 120, 0.4)';
		const pattern = svg
			.append('defs')
			.append('pattern')
			.attr('id', hatchId)
			.attr('patternUnits', 'userSpaceOnUse')
			.attr('width', 4)
			.attr('height', 8);
		pattern
			.append('line')
			.attr('x1', 1)
			.attr('y1', 0)
			.attr('x2', 1)
			.attr('y2', 8)
			.attr('stroke', hatchColor)
			.attr('stroke-width', 1);

		const strokePolygon = (selection) => {
			if (drawBorders) {
				selection
					.style(
						'stroke',
						effectiveBorderColors[Math.floor(Math.random() * effectiveBorderColors.length)]
					)
					.style('stroke-width', '2px');
			}
			return selection;
		};

		cells.forEach(({ left, right, yTop, yBottom }) => {
			const points =
				`${xAt(left, yTop)},${yTop} ` +
				`${xAt(right, yTop)},${yTop} ` +
				`${xAt(right, yBottom)},${yBottom} ` +
				`${xAt(left, yBottom)},${yBottom}`;

			strokePolygon(svg.append('polygon').attr('points', points).style('fill', takeFill()));

			if (Math.random() < textureChance) {
				svg
					.append('polygon')
					.attr('points', points)
					.style('fill', `url(#${hatchId})`)
					.style('stroke', 'none');
			}
		});
	}

	onMount(() => {
		// Subscribe to colorMode; fires immediately with current value for initial draw,
		// then redraws whenever the mode changes
		const unsubscribe = colorMode.subscribe((mode) => {
			drawMidModRectangles(mode);
		});
		return unsubscribe;
	});
</script>

<div bind:this={containerRef} class="jdg-mid-mod-rectangles"></div>

<style>
	.jdg-mid-mod-rectangles {
		height: 150%;
		width: 100%;
		opacity: 50%;
	}
</style>
