<script>
	// The pet: hand-painted pieces (lib/pet-art) stacked on one canvas. This picks which
	// pieces show, in what order, and puts each in the group that moves it (arms, legs,
	// torso, eyes), so what's worn moves with what it's on. It grows with care (a second
	// leaf, then a flower), its face shows how it feels, and `pose` moves its body: a walk
	// cycle, sitting, sleeping, and tucking up mid-jump.
	import { ITEM, LAYER } from '#lib/pet.js';
	import { ART, CANVAS } from '#lib/petArt.js';

	/**
	 * @type {{
	 *   feeling: import('#lib/pet.js').Feeling,
	 *   stage?: number, size?: number, hop?: number, wiggle?: number, hearts?: number,
	 *   pose?: 'stand' | 'walk' | 'sit' | 'sleep' | 'air',
	 *   wear?: { color?: string, on?: string[] },
	 *   still?: boolean
	 * }}
	 */
	// `still`: hold every animation (breathing, blinking) where it is. For the many small
	// copies in the wardrobe, which only come alive while pointed at.
	let { feeling, stage = 0, size = 120, hop = 0, wiggle = 0, hearts = 0, pose = 'stand', wear = {}, still = false } = $props();

	// Unique per critter, so many on one page each find their own tint.
	const uid = $props.id();
	const on = $derived(new Set(wear.on ?? []));
	const accent = $derived(ITEM[wear.color ?? 'c-none'].accent);
	const scale = $derived([0.8, 0.9, 1][stage]);
	const closed = $derived(feeling === 'sleepy' || feeling === 'frozen' || pose === 'sleep');
	const smiling = $derived(feeling === 'happy' || feeling === 'comfort');

	// ---- Its own face ----
	/** Eyes from the wardrobe are worn instead of its own, which come back when it shuts them. */
	const ownEyes = $derived(closed || !(on.has('stareyes') || on.has('gloweyes')));
	const eyes = $derived(
		closed ? 'eyes-closed' : smiling ? 'eyes-smile' : feeling === 'lonely' ? 'eyes-lonely' : feeling === 'bored' ? 'eyes-bored' : 'eyes-open'
	);
	const mouth = $derived(
		feeling === 'hungry' && pose !== 'sleep' ? 'mouth-hungry'
		: feeling === 'thirsty' && pose !== 'sleep' ? 'mouth-thirsty'
		: feeling === 'bored' ? 'mouth-bored'
		: feeling === 'lonely' ? 'mouth-lonely'
		: closed ? 'mouth-closed'
		: smiling ? 'mouth-smile'
		: 'mouth'
	);
	const mark = $derived(
		feeling === 'frozen' ? 'ice' : closed ? 'zz' : feeling === 'comfort' ? 'comfort' : feeling === 'thirsty' ? 'thirsty' : null
	);

	// ---- What it has on ----
	/** Hats that sit over the sprout, so it tucks away under them. */
	const COVERS = ['mushroom', 'hood', 'wizard', 'elfcrown', 'acorn', 'leafbrella', 'helm', 'frostcrown', 'phoenix'];
	const sprout = $derived(!COVERS.some((id) => on.has(id)));
	/** Behind the body, furthest back first: wings, what's draped down the back, the tail out
	 *  from under it, the quiver over it all. [item, its piece] */
	const BACK = [['wings'], ['dragonwings'], ['phoenixwings'], ['cape', 'cape-back'], ['cloak', 'cloak-back'], ['tail'], ['quiver'], ['elfears']];
	/** What's draped on the body and wrapped round the neck, from the skin out. */
	const DRAPED = ['hood', 'vines', 'cloak', 'cape', 'ivy', 'mantle', 'stole', 'moss'];
	const GEMS = ['pendant', 'pendant-sky', 'pendant-moss', 'pendant-sun', 'pendant-prism'];
	const FACE = ['sparkles', 'warpaint', 'arcane', 'beard', 'gloweyes', 'thirdeye', 'rune', 'crescent', 'stareyes', 'lens', 'leafmask', 'earflower'];
	/** One hat at a time, the first of these it has on (the hood is drawn with the body). */
	const HATS = ['vinecrown', 'bloom', 'mushroom', 'hood', 'wizard', 'circlet', 'elfcrown', 'acorn', 'frostcrown', 'phoenix', 'helm', 'leafbrella'];
	/** Necklaces a charm can hang from instead of its own string: how far below the string
	 *  their lower edge sits, at the middle. */
	const NECKLACES = /** @type {const} */ ([['moss', 7], ['stole', 4], ['ivy', 0], ['mantle', 0]]);

	const back = $derived(BACK.filter(([id]) => on.has(id)).map(([id, piece = id]) => piece));
	/** In front of the body, in order: each piece, and how far down it hangs. */
	const front = $derived.by(() => {
		/** @type {{ piece: string, dy: number }[]} */
		const out = [];
		const add = (piece, dy = 0) => out.push({ piece, dy });
		// The satchel, quiver and potions all ride one strap across the chest.
		const strap = on.has('satchel') || on.has('quiver') || on.has('potions');
		const gem = GEMS.find((id) => on.has(id));
		// A charm hangs from a necklace already on, else from the strap where it crosses the
		// middle, else from its own string.
		const necklace = NECKLACES.find(([id]) => on.has(id));
		const own = !necklace && !strap;
		const dy = necklace ? necklace[1] : strap ? -3.6 : 0;
		/** Something hangs in the middle of the chest: the potion there steps aside for it. */
		const middle = !!gem || ['amulet', 'tooth', 'beads', 'acorns', 'vinebow'].some((id) => on.has(id));

		for (const id of DRAPED) if (on.has(id)) add(id);
		if (strap) add(on.has('potions') ? 'strap-wide' : 'strap');
		if (on.has('satchel')) add('satchel');
		if (on.has('quiver') && !on.has('potions')) add('quiver-buckle');
		if (on.has('potions')) add('potions');
		if (on.has('potions') && !middle) add('potion-mid');
		if (on.has('beads')) add('beads');
		if (on.has('amulet')) {
			if (own) add('amulet-cord');
			add('amulet', dy);
		}
		if (gem) {
			add(own ? 'pendant-cord' : 'pendant-ring', dy);
			add(gem, dy);
		}
		if (on.has('acorns')) add('acorns');
		if (on.has('vinebow')) add('vinebow');
		if (on.has('tooth')) {
			if (own) add('tooth-cord');
			add('tooth', dy);
		}
		for (const id of FACE) if (on.has(id) && !(closed && (id === 'gloweyes' || id === 'stareyes'))) add(id);
		const hat = HATS.find((id) => on.has(id));
		if (hat && hat !== 'hood') add(hat);
		const horns = ['antlers', 'horns'].find((id) => on.has(id));
		if (horns) add(horns);
		if (on.has('halo')) add('halo');
		if (on.has('wisps')) add('wisps');
		return out.map((p) => ({ ...p, piece: `items/${p.piece}` }));
	});
	/** Held in the left hand, and in the right. */
	const left = $derived([...on].filter((id) => LAYER[id] === 'offhand'));
	const held = $derived([...on].find((id) => LAYER[id] === 'hand'));
</script>

{#snippet piece(/** @type {string} */ name, dy = 0)}
	{@const art = ART[name]}
	<image
		href={art.url}
		x={CANVAS.x}
		y={CANVAS.y + dy}
		width={CANVAS.size}
		height={CANVAS.size}
		filter={art.tint ? `url(#tint-${uid})` : undefined}
	/>
{/snippet}

<svg class="critter pose-{pose}" class:frozen={feeling === 'frozen'} class:still data-accent={accent} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
	<!-- For pieces painted in greys: mid grey takes its colour exactly, darker greys shade
	     it, lighter ones light it. Frozen, it's icy. -->
	<defs>
		<filter id="tint-{uid}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
			<feFlood result="colour" style:flood-color={feeling === 'frozen' ? 'color-mix(in srgb, rgb(var(--sky-d)) 45%, var(--c-text-3))' : 'var(--c-accent)'} />
			<feBlend in="SourceGraphic" in2="colour" mode="hard-light" />
			<feComposite operator="in" in2="SourceAlpha" />
		</filter>
	</defs>

	<!-- Each key replays its animation: a hop when a leaf comes in, a wiggle when poked. -->
	{#key `${hop}-${wiggle}`}
		<g class="move" class:hop={hop > 0} class:wiggle={wiggle > 0}>
			<g class="bob">
				<g transform="translate(60 110) scale({scale}) translate(-60 -110)">
					{#each back as p}{@render piece(`items/${p}`)}{/each}

					<g class="arm l">{@render piece('body/arm-l')}</g>
					<g class="arm r">{@render piece('body/arm-r')}</g>
					<g class="leg l">{@render piece('body/leg-l')}</g>
					<g class="leg r">{@render piece('body/leg-r')}</g>

					<g class="torso">
						{#if sprout}
							{@render piece('body/sprout')}
							{#if stage >= 1}{@render piece('body/sprout-leaf2')}{/if}
							{#if stage >= 2}{@render piece('body/sprout-bloom')}{/if}
						{/if}
						{@render piece('body/body')}
						{#if smiling}{@render piece('body/cheeks')}{/if}
						{#if ownEyes}
							<!-- blinking, and now and then a glance to each side -->
							<g class="glance" class:still={closed}>
								<g class="eyes" class:blink={!closed}>{@render piece(`face/${eyes}`)}</g>
							</g>
						{/if}
						{@render piece(`face/${mouth}`)}
						{#each front as p}{@render piece(p.piece, p.dy)}{/each}
					</g>

					<!-- In its hands: in front of the body, in groups that move exactly like the
					     arms behind it, so what it holds swings with each step. -->
					{#each left as id}<g class="arm l">{@render piece(`items/${id}`)}</g>{/each}
					{#if held}
						<g class="arm r">
							{@render piece(`items/${held}`)}
							{@render piece('body/hand-r')}
						</g>
					{/if}
				</g>
			</g>
		</g>
	{/key}

	{#if mark}<g class:zz={mark === 'zz'}>{@render piece(`marks/${mark}`)}</g>{/if}
	{#key hearts}
		{#if hearts > 0}<g class="hearts">{@render piece('marks/hearts')}</g>{/if}
	{/key}
</svg>

<style>
	.critter {
		display: block;
		overflow: visible;
	}

	/* ======== How it moves ========
	   Every group turns about a fixed point of the 120 canvas (each piece fills the whole
	   painting canvas, so its own box says nothing about where the pet is). */
	.move,
	.bob,
	.torso,
	.leg,
	.arm,
	.eyes,
	.hearts,
	.zz {
		transform-box: view-box;
	}
	.move,
	.bob {
		transform-origin: 60px 115px;
	}
	.torso {
		transform-origin: 60px 109px;
	}
	/* Feet turn from their top outer corner. */
	.leg.l {
		transform-origin: 35px 104px;
	}
	.leg.r {
		transform-origin: 65px 104px;
	}
	/* Arms turn at the shoulder, so the copies in front (holding things) move exactly like
	   the arms behind whatever they carry. */
	.arm.l {
		transform-origin: 16px 77px;
	}
	.arm.r {
		transform-origin: 104px 77px;
	}
	.eyes {
		transform-origin: 60px 73px;
	}
	.hearts {
		transform-origin: 60px 32px;
	}
	.leg,
	.arm,
	.torso {
		transition: transform 220ms var(--ease-out);
	}

	/* Standing: breathes, arms hang and sway a touch with it. */
	.pose-stand .bob {
		animation: breathe 3.2s var(--ease-in-out) infinite;
	}
	.pose-stand .arm {
		animation: sway 3.2s var(--ease-in-out) infinite;
	}
	.pose-stand .arm.r {
		animation-direction: reverse;
	}
	.hop {
		animation: hop 520ms var(--ease-out);
	}
	.wiggle {
		animation: wiggle 460ms var(--ease-out);
	}

	/* Walking: one foot lifts and swings forward while the other pushes back; arms swing
	   against the feet; the body leans into the walk and rises on each step. */
	.pose-walk .leg {
		animation: step 0.5s linear infinite;
	}
	.pose-walk .leg.r {
		animation-delay: -0.25s;
	}
	.pose-walk .arm {
		animation: swing 0.5s var(--ease-in-out) infinite;
	}
	.pose-walk .arm.l {
		animation-delay: -0.25s;
	}
	.pose-walk .torso {
		animation: stride 0.25s var(--ease-in-out) infinite alternate;
	}

	/* Sitting: settles onto its bottom, feet out in front, arms resting. */
	.pose-sit .torso {
		transform: translateY(5px) scale(1.04, 0.94);
	}
	.pose-sit .leg.l {
		transform: translate(-4px, 1px) rotate(-12deg);
	}
	.pose-sit .leg.r {
		transform: translate(4px, 1px) rotate(12deg);
	}
	.pose-sit .arm.l {
		transform: translate(3px, 5px) rotate(-30deg);
	}
	.pose-sit .arm.r {
		transform: translate(-3px, 5px) rotate(30deg);
	}
	/* Asleep: curled low, breathing slow and deep. */
	.pose-sleep .torso {
		animation: snore 3.4s var(--ease-in-out) infinite;
	}
	.pose-sleep .arm {
		transform: translateY(6px) rotate(0);
	}
	.pose-sleep .leg {
		transform: translateY(-1px) scaleX(0.9);
	}
	/* In the air: feet tucked up, arms thrown up. */
	.pose-air .leg {
		transform: translateY(-6px) scale(0.9);
	}
	.pose-air .arm.l {
		transform: rotate(50deg) translateY(-4px);
	}
	.pose-air .arm.r {
		transform: rotate(-50deg) translateY(-4px);
	}

	/* Eyes: blink, and now and then look one way, then the other. */
	.eyes.blink {
		animation: blink 5s infinite;
	}
	.pose-stand .glance:not(.still),
	.pose-sit .glance:not(.still) {
		animation: glance 9s var(--ease-in-out) infinite;
	}
	/* Around it: the zz drift, hearts float up and away. */
	.zz {
		animation: drift 2.6s var(--ease-in-out) infinite;
	}
	.hearts {
		animation: float-up 1.1s var(--ease-out) both;
	}

	/* !important: each animation is set with the `animation` shorthand in a more specific
	   rule, which would otherwise put it back to running. */
	.frozen *,
	.still * {
		animation-play-state: paused !important;
	}

	@keyframes breathe {
		50% {
			transform: translateY(-1.5px) scale(1.012, 0.988);
		}
	}
	@keyframes sway {
		50% {
			transform: rotate(5deg);
		}
	}
	@keyframes hop {
		30% {
			transform: translateY(-14px) scale(0.95, 1.06);
		}
		60% {
			transform: translateY(0) scale(1.06, 0.94);
		}
	}
	@keyframes wiggle {
		25% {
			transform: rotate(-7deg);
		}
		60% {
			transform: rotate(6deg);
		}
	}
	@keyframes step {
		0% {
			transform: translate(-7px, 0);
		}
		30% {
			transform: translate(-1px, -6px);
		}
		50% {
			transform: translate(7px, 0);
		}
		100% {
			transform: translate(-7px, 0);
		}
	}
	@keyframes swing {
		0%,
		100% {
			transform: rotate(-24deg);
		}
		50% {
			transform: rotate(24deg);
		}
	}
	@keyframes stride {
		from {
			transform: rotate(4deg) translateY(0) scale(1.01, 0.99);
		}
		to {
			transform: rotate(4deg) translateY(-3px) scale(0.99, 1.01);
		}
	}
	@keyframes snore {
		0%,
		100% {
			transform: translateY(6px) scale(1.05, 0.9);
		}
		50% {
			transform: translateY(5px) scale(1.09, 0.86);
		}
	}
	@keyframes blink {
		0%,
		95%,
		100% {
			transform: scaleY(1);
		}
		97% {
			transform: scaleY(0.1);
		}
	}
	@keyframes glance {
		0%,
		58%,
		100% {
			transform: translateX(0);
		}
		62%,
		72% {
			transform: translateX(-3px);
		}
		77%,
		88% {
			transform: translateX(3px);
		}
	}
	@keyframes drift {
		50% {
			transform: translateY(-3px);
			opacity: 0.5;
		}
	}
	@keyframes float-up {
		from {
			opacity: 0;
			transform: translateY(8px) scale(0.6);
		}
		30% {
			opacity: 1;
		}
		to {
			opacity: 0;
			transform: translateY(-22px) scale(1.1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.critter,
		.critter * {
			animation: none !important;
		}
	}
</style>
