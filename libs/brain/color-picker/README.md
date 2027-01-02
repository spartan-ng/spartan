# @spartan-ng/brain/color-picker

Secondary entry point of `@spartan-ng/brain`. It can be used by importing from `@spartan-ng/brain/color-picker`.

## Anatomy

```html
<div brnColorPicker [swatches]="swatches" [(value)]="color">
	<div brnColorSwatches aria-label="Colors">
		@for (swatch of swatches; track swatch.label) {
		<button [brnColorSwatch]="swatch.value"></button>
		}
	</div>

	<div brnColorArea aria-label="Shade">
		<div brnColorAreaThumb>
			<input brnColorAreaInput="saturation" aria-label="Saturation" />
			<input brnColorAreaInput="brightness" aria-label="Brightness" />
		</div>
	</div>

	<div brnColorHue aria-label="Hue">
		<div brnSliderTrack></div>
		<span brnColorHueThumb></span>
	</div>

	<input brnColorInput aria-label="Code" />
	<p [brnColorContrast]="background">Hard to read</p>
	<button brnColorClear>No color</button>
</div>
```

Every part is optional.

## Behavior

- The value is a lower-case `#rrggbb` code, or `null` for no color. There is no transparency.
- `valueChange` emits every change, `valueCommit` once a drag ends or for any other change.
- The hue and the saturation are kept while the color is black, white or a gray.
- `mixed` on `brnColorSwatches` is for several things with colors of their own, e.g. a selected text: no swatch is
  checked until one is taken. Write the color at `picked`: the picker keeps one color and gives no other back. An
  arrow key moves the choice and does not emit `picked`; Enter or Space on the swatch emits it.
- The code accepts `#1a7f37`, `1A7F37` and `#abc`, on Enter or when the input is left. Anything else stays in the
  input, marked as invalid, and changes nothing. Enter does not submit a form around the picker.
- With `brnColorPickerPopover` beside a popover, Escape takes the color back that was there when it opened.

## Copy & i18n

A swatch is named by its `label`, no color by `noneLabel`. Any other color is described in words, e.g. `dark green`;
pass `describeColor` to translate the description:

```ts
describeColor = ({ family, tone }: BrnColorDescription) => this.translate(family, tone);
```
