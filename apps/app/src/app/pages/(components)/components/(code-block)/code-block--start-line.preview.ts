import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmCodeBlockImports, injectHighlightedCode } from '@spartan-ng/helm/code-block';

@Component({
	selector: 'spartan-code-block-start-line',
	imports: [HlmCodeBlockImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="w-full max-w-md">
			<hlm-code-block>
				<hlm-code-block-header>
					<hlm-code-block-title>app/dashboard/dashboard.component.ts</hlm-code-block-title>
					<hlm-code-block-actions>
						<button hlmCodeBlockCopyButton [value]="_code"></button>
					</hlm-code-block-actions>
				</hlm-code-block-header>
				<pre hlmCodeBlockContent lineNumbers [startLine]="10">
					@for (line of _lines(); track $index) {
						<span hlmCodeBlockLine [html]="line"></span>
					}
				</pre>
			</hlm-code-block>
		</div>
	`,
})
export class CodeBlockStartLine {
	protected readonly _code = `  if (!this._session) {
    this._router.navigate(['/login']);
  }

  return this._db.project.findMany({
    where: { ownerId: this._session.userId },
    orderBy: { updatedAt: 'desc' },
  });
}`;

	protected readonly _lines = injectHighlightedCode(
		() => this._code,
		() => 'typescript',
	);
}
