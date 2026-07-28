<script>
	import { onMount } from 'svelte';
	import * as d3 from 'd3';

	import { getThemePalette } from '$lib/jdg-shared-styles.js';
	import { generateGradient } from '$lib/jdg-graphics-factory.js';
	import { getAccentColors } from '$lib/jdg-state-management.js';
	import { colorMode } from '$lib/stores/jdg-ui-store.js';

	// Number of vertical "columns" across the width. More columns = more, narrower trapezoids.
	export let numberOfColumns = 8;
	// Horizontal randomness applied to each column, as a fraction of a column's width.
	// 0 = perfectly even columns, higher = more irregular trapezoid widths/positions.
	// Kept low so the main trapezoids stay fairly consistent.
	export let xJitterRatio = 0.18;
	// Minimum distance each apex is pushed PAST its edge (fraction of height). Because
	// every apex lives off-screen, the visible shapes read as trapezoids, not triangles.
	// Larger values lengthen the legs' vertical span, making the divider lines more vertical.
	export let apexOvershootMin = 0.6;
	// Additional random overshoot on top of the minimum (fraction of height). Kept small so
	// the trapezoids are consistent; the interior divisions carry the randomness instead.
	export let apexOvershootRange = 0.2;
	// Draw the single connecting line that splits each trapezoid into two pieces.
	export let showBreakLine = true;
	// The divider is near-vertical: one end rides a leg near the TOP of the screen, the other
	// rides the opposite leg near the BOTTOM. The top end lands between these fractions of
	// height from the top; the bottom end the same distance up from the bottom. Exact heights
	// and which leg gets the top vs. bottom end are randomized per trapezoid.
	export let dividerBandMin = 0.2;
	export let dividerBandMax = 0.3;
	export let drawBorders = true;
	export let borderColorsHex = undefined;
	export let heightMultiplier = 1;

	let containerRef;

	function drawStretchedTriangles(mode) {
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
		const randomOvershoot = () =>
			height * d3.randomUniform(apexOvershootMin, apexOvershootMin + apexOvershootRange)();

		// Build a zigzag chain of nodes that strictly alternate between an off-screen
		// "top" apex and an off-screen "bottom" apex. All nodes stay within [0, width] so no
		// leg ever exits the left/right of the screen — every leg crosses the top/bottom edge.
		const nodes = [];
		for (let i = 0; i <= numberOfColumns; i++) {
			let x = i * columnWidth;
			if (i !== 0 && i !== numberOfColumns) {
				x += d3.randomUniform(-columnWidth * xJitterRatio, columnWidth * xJitterRatio)();
			}

			// Randomized overshoot supplies the scale/stretch variation; every apex sits
			// past its edge, so nothing points inside the viewport.
			const isTop = i % 2 === 0;
			const y = isTop ? -randomOvershoot() : height + randomOvershoot();
			nodes.push([x, y]);
		}

		// Cap the strip with vertical boundary edges pinned to the screen sides so the
		// outermost trapezoids are bounded by the top/bottom edges (never angling off the
		// left/right) while still covering the corners. Each cap node sits on the opposite
		// edge from its neighbor, keeping the top/bottom alternation intact.
		const firstIsTop = true; // node 0 is a top apex (i === 0)
		nodes.unshift([0, firstIsTop ? height + randomOvershoot() : -randomOvershoot()]);
		const lastIsTop = numberOfColumns % 2 === 0;
		nodes.push([width, lastIsTop ? height + randomOvershoot() : -randomOvershoot()]);

		// Triangle strip: each consecutive triple tiles the band with no gaps or overlaps.
		const triangleCount = nodes.length - 2;

		// Each trapezoid contributes up to two independently-filled regions (small apex
		// side + large base side), so generate enough gradient colors for all of them.
		const regionCount = showBreakLine ? triangleCount * 2 : triangleCount;
		const fillColors = generateGradient(
			regionCount,
			palette.backgroundFillRange0,
			palette.backgroundFillRange1,
			palette.backgroundFillRange2
		);

		const takeFill = () => {
			if (fillColors.length === 0) return palette.backgroundFillRange1;
			const idx = Math.floor(Math.random() * fillColors.length);
			return fillColors.splice(idx, 1)[0];
		};

		const effectiveBorderColors = borderColorsHex ?? (isDark ? ['#333333FF'] : ['#C3C3C3FF']);
		if (drawBorders) {
			effectiveBorderColors ?? getAccentColors();
		}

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

		for (let i = 0; i < triangleCount; i++) {
			// apex is the single off-screen vertex; legEndA/legEndB are the two nodes the
			// legs run toward.
			const legEndA = nodes[i];
			const apex = nodes[i + 1];
			const legEndB = nodes[i + 2];

			if (!showBreakLine) {
				strokePolygon(
					svg
						.append('polygon')
						.attr(
							'points',
							`${legEndA[0]},${legEndA[1]} ${apex[0]},${apex[1]} ${legEndB[0]},${legEndB[1]}`
						)
						.style('fill', takeFill())
				);
				continue;
			}

			// Split the trapezoid with one near-vertical divider. One leg hosts an endpoint
			// near the top of the screen, the other an endpoint near the bottom (assigned
			// randomly). The target heights are randomized within their edge bands, and each
			// endpoint's x is found by intersecting its leg with that height.
			const aTargetsTop = Math.random() < 0.5;
			const aTargetY = aTargetsTop
				? d3.randomUniform(height * dividerBandMin, height * dividerBandMax)()
				: d3.randomUniform(height * (1 - dividerBandMax), height * (1 - dividerBandMin))();
			const bTargetY = aTargetsTop
				? d3.randomUniform(height * (1 - dividerBandMax), height * (1 - dividerBandMin))()
				: d3.randomUniform(height * dividerBandMin, height * dividerBandMax)();

			const tA = (aTargetY - apex[1]) / (legEndA[1] - apex[1]);
			const tB = (bTargetY - apex[1]) / (legEndB[1] - apex[1]);
			const pA = [apex[0] + (legEndA[0] - apex[0]) * tA, aTargetY];
			const pB = [apex[0] + (legEndB[0] - apex[0]) * tB, bTargetY];

			// Small region hugging the (off-screen) apex.
			strokePolygon(
				svg
					.append('polygon')
					.attr('points', `${apex[0]},${apex[1]} ${pA[0]},${pA[1]} ${pB[0]},${pB[1]}`)
					.style('fill', takeFill())
			);

			// Large region on the base side; shares the pA–pB divider with the small region.
			strokePolygon(
				svg
					.append('polygon')
					.attr(
						'points',
						`${pA[0]},${pA[1]} ${legEndA[0]},${legEndA[1]} ${legEndB[0]},${legEndB[1]} ${pB[0]},${pB[1]}`
					)
					.style('fill', takeFill())
			);
		}
	}

	onMount(() => {
		// Subscribe to colorMode; fires immediately with current value for initial draw,
		// then redraws whenever the mode changes
		const unsubscribe = colorMode.subscribe((mode) => {
			drawStretchedTriangles(mode);
		});
		return unsubscribe;
	});
</script>

<div bind:this={containerRef} class="jdg-stretched-triangles"></div>

<style>
	.jdg-stretched-triangles {
		height: 150%;
		width: 100%;
		opacity: 50%;
	}
</style>
