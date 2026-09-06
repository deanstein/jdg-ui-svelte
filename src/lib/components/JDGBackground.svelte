<script>
	import JDGRandomDelaunay from '$lib/assets/svg/JDGRandomDelaunay.svelte';
	import { themeColors } from '$lib/jdg-shared-styles.js';
</script>

<div class="jdg-background-container" style="background-color: {$themeColors.headerBackground};">
	<slot>
		<JDGRandomDelaunay />
	</slot>
</div>

<style>
	.jdg-background-container {
		position: fixed;
		z-index: -1;
		width: 100%;
		height: 100%;
		background-position: center;
	}
</style>
