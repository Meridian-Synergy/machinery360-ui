<script setup lang="ts">
import { computed, type Component } from 'vue'
import McSpinner from '../McSpinner/McSpinner.vue'

/**
 * McButton — the single CTA system for Machinery360.
 *
 * ⚠️ ONE button system per app. Never mix utility classes (.btn-*) with this
 * component in the same consumer: that is what produces divergent CTAs for the
 * same semantic action across pages (vécu wp360 2026-07-15). Before styling a
 * CTA, find the same semantic action elsewhere and replicate it exactly.
 *
 * Fixed semantic taxonomy — decided ONCE, not per screen:
 *   primary   → the page's main action
 *   secondary → neutral / back / cancel
 *   warning   → consequential but REVERSIBLE action
 *   danger    → destructive action
 *   ghost     → tertiary, inline
 *
 * Every variant is theme-adaptive: no `dark` prop, no hard-coded surface. A
 * variant that hard-codes a theme surface becomes invisible in the other theme.
 */
const props = withDefaults(defineProps<{
  variant?: 'primary' | 'secondary' | 'warning' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  /** Renders <a> instead of <button> when set */
  href?: string
  /**
   * Rend un autre élément ou composant — typiquement `NuxtLink` pour une action
   * de navigation.
   *
   * ⚠️ Dans une app SPA (`ssr: false`), un `href` produit un `<a>` nu : le clic
   * RECHARGE la page entière, ce qui refait l'init de session et repart d'un
   * écran blanc. Pour naviguer à l'intérieur de l'app, c'est `:as="NuxtLink"`
   * qu'il faut, jamais `href`. `href` reste juste pour les liens sortants.
   */
  as?: string | Component
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  /** Shows a spinner and blocks interaction; keeps the label for layout stability */
  loading?: boolean
  block?: boolean
}>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
})

const isDisabled = computed(() => props.disabled || props.loading)

/** `as` prime, puis `href` (lien sortant), sinon un vrai bouton. */
const tag = computed(() => props.as ?? (props.href ? 'a' : 'button'))
/**
 * `disabled` n'existe que sur `<button>`. Posé sur un `<a>` ou un `NuxtLink`,
 * l'attribut est ignoré par le navigateur : le lien reste cliquable alors qu'on
 * le croit neutralisé. D'où le repli sur `aria-disabled` partout ailleurs.
 */
const isNativeButton = computed(() => tag.value === 'button')

/**
 * Attributs natifs, construits en OMETTANT ce qui ne s'applique pas — jamais en
 * liant `undefined`.
 *
 * ⚠️ La nuance a coûté un CTA mort. Quand `as` porte un composant (`NuxtLink`),
 * un `:href="undefined"` écrit ici ne disparaît pas : il descend jusqu'à
 * l'élément racine rendu par l'enfant et EFFACE le `href` que celui-ci vient de
 * poser. Le bouton s'affichait parfaitement et ne menait nulle part. Ni le
 * build ni le typecheck ne voient ça.
 */
const nativeAttrs = computed(() => {
  const attrs: Record<string, unknown> = {}
  if (props.loading) attrs['aria-busy'] = 'true'

  if (isNativeButton.value) {
    attrs.type = props.type
    if (isDisabled.value) attrs.disabled = true
    return attrs
  }

  // Un lien désactivé perd sa cible : `aria-disabled` seul n'empêche rien.
  if (props.href && !isDisabled.value) attrs.href = props.href
  if (isDisabled.value) attrs['aria-disabled'] = 'true'
  return attrs
})
const spinnerSize = computed(() => (props.size === 'lg' ? 18 : props.size === 'sm' ? 12 : 14))
</script>

<template>
  <component
    :is="tag"
    class="mc-button"
    :class="[`mc-button--${variant}`, `mc-button--${size}`, { 'mc-button--block': block, 'mc-button--loading': loading }]"
    v-bind="nativeAttrs"
  >
    <McSpinner v-if="loading" :size="spinnerSize" class="mc-button__spinner" />
    <slot />
  </component>
</template>

<style scoped>
.mc-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--mc-space-sm, 8px);
  border: 1px solid transparent;
  border-radius: var(--mc-radius-md, 8px);
  font-family: inherit;
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none;
  cursor: pointer;
  transition: background var(--mc-transition-base, 0.2s ease),
              border-color var(--mc-transition-base, 0.2s ease),
              color var(--mc-transition-base, 0.2s ease);
}
.mc-button:disabled,
.mc-button[aria-disabled='true'] {
  opacity: 0.55;
  cursor: not-allowed;
  /* Un lien désactivé reste navigable : `aria-disabled` informe l'assistance
   * technique mais n'empêche rien. `pointer-events: none` coupe réellement le
   * clic, sans quoi un CTA grisé emmène quand même l'utilisateur ailleurs. */
  pointer-events: none;
}
.mc-button--block { width: 100%; }

/* Sizes — min-height keeps every variant on a 44px touch target at md/lg
 * (WCAG 2.5.8 asks 24px minimum; 44px is the comfortable target). */
.mc-button--sm { padding: 6px 12px;  font-size: var(--mc-text-xs, 0.75rem);   min-height: 32px; }
.mc-button--md { padding: 10px 18px; font-size: var(--mc-text-sm, 0.875rem);  min-height: 44px; }
.mc-button--lg { padding: 14px 26px; font-size: var(--mc-text-md, 1rem);      min-height: 52px; }

/* Primary — bleu sur n'importe quelle surface. Le bleu
 * s'éclaircit en sombre pour se détacher du fond, donc le texte posé dessus
 * s'inverse avec lui (`on-accent`) : le blanc n'y tenait que 2,96:1. */
.mc-button--primary {
  background: var(--mc-color-blue, #1560a8);
  color: var(--mc-color-on-accent, #fff);
}
.mc-button--primary:hover:not(:disabled):not([aria-disabled='true']) {
  background: var(--mc-color-blue-dark, #0e4478);
}

/* Secondary — outline, theme-adaptive: borrows the page's text/border tokens
 * rather than committing to a light or dark surface. */
.mc-button--secondary {
  background: transparent;
  border-color: var(--mc-color-border, #dce0e7);
  color: var(--mc-color-text, #2e3742);
}
.mc-button--secondary:hover:not(:disabled):not([aria-disabled='true']) {
  border-color: var(--mc-color-slate, #66707d);
}

.mc-button--warning {
  background: var(--mc-color-warning, #9a5b00);
  color: var(--mc-color-on-accent, #fff);
}
.mc-button--danger {
  background: var(--mc-color-error, #c0392b);
  color: var(--mc-color-on-accent, #fff);
}

.mc-button--ghost {
  background: transparent;
  color: var(--mc-color-blue-dark, #0e4478);
}
.mc-button--ghost:hover:not(:disabled):not([aria-disabled='true']) {
  background: color-mix(in srgb, var(--mc-color-blue, #1560a8) 12%, transparent);
}

.mc-button__spinner { flex-shrink: 0; }
</style>
