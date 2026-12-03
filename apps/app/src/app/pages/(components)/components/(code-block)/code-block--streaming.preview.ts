import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCodeBlockImports, injectHighlightedCode } from '@spartan-ng/helm/code-block';

@Component({
	selector: 'spartan-code-block-streaming',
	imports: [HlmCodeBlockImports, HlmButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="w-full max-w-md">
			<hlm-code-block>
				<hlm-code-block-header>
					<hlm-code-block-title>debounced.ts</hlm-code-block-title>
					<hlm-code-block-actions>
						<button hlmBtn variant="ghost" size="xs" type="button" (click)="_replay()">Replay</button>
						<button hlmCodeBlockCopyButton [value]="_code()"></button>
					</hlm-code-block-actions>
				</hlm-code-block-header>
				<pre hlmCodeBlockContent>
					@for (line of _lines(); track $index) {
						<span hlmCodeBlockLine [html]="line"></span>
					}
				</pre>
			</hlm-code-block>
		</div>
	`,
})
export class CodeBlockStreaming {
	private readonly _source = `export function debounced<T>(source: () => T, delay = 300) {
  const value = signal(source());
  let timeout: ReturnType<typeof setTimeout>;

  effect(() => {
    const next = source();
    clearTimeout(timeout);
    timeout = setTimeout(() => value.set(next), delay);
  });

  return value.asReadonly();
}`;

	private readonly _sourceLines = this._source.split('\n');
	private _index = 0;
	private _timer: ReturnType<typeof setInterval> | undefined;

	protected readonly _code = signal('');
	protected readonly _lines = injectHighlightedCode(
		() => this._code(),
		() => 'typescript',
	);

	constructor() {
		inject(DestroyRef).onDestroy(() => clearInterval(this._timer));
		this._replay();
	}

	protected _replay(): void {
		clearInterval(this._timer);
		this._index = 0;
		this._code.set('');
		this._timer = setInterval(() => {
			this._index++;
			this._code.set(this._sourceLines.slice(0, this._index).join('\n'));
			if (this._index >= this._sourceLines.length) clearInterval(this._timer);
		}, 120);
	}
}
