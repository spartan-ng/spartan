/**
 * Scripted chats for the AI Elements demos: write a conversation in code and stream it, with no
 * model, API route or network request.
 *
 * Its message parts have the same shape as AI SDK UI message parts, so a demo template works unchanged
 * with a real chat client.
 *
 * Docs-only. This is not part of any published spartan package.
 */
import { computed, DestroyRef, inject, signal } from '@angular/core';

export type ChatStatus = 'ready' | 'submitted' | 'streaming';

export type TextPart = { type: 'text'; text: string; state: 'streaming' | 'done' };

export type ReasoningPart = { type: 'reasoning'; text: string; state: 'streaming' | 'done' };

export type ToolState =
	| 'input-streaming'
	| 'input-available'
	| 'approval-requested'
	| 'approval-responded'
	| 'output-available'
	| 'output-error'
	| 'output-denied';

export type ToolApproval = { id: string; approved?: boolean };

export type ToolPart<TInput = unknown, TOutput = unknown> = {
	type: `tool-${string}`;
	toolCallId: string;
	state: ToolState;
	input: TInput;
	output?: TOutput;
	errorText?: string;
	approval?: ToolApproval;
};

export type ChatMessagePart = TextPart | ReasoningPart | ToolPart;

export type ChatMessage = {
	id: string;
	role: 'user' | 'assistant';
	parts: ChatMessagePart[];
};

type StreamOptions = { delayMs?: number };

type ToolStep =
	| { kind: 'sleep'; ms: number }
	| { kind: 'output'; output: unknown }
	| { kind: 'error'; errorText: string }
	| { kind: 'denied' };

type ToolOptions = {
	input: unknown;
	/** Pause until the person approves or denies. `output` then streams after approval. */
	needsApproval?: boolean;
	output?: unknown;
	errorText?: string;
};

type Operation =
	| { kind: 'text' | 'reasoning'; text: string; delayMs?: number }
	| { kind: 'sleep'; ms: number }
	| { kind: 'tool'; name: string; options: ToolOptions; steps: ToolStep[] };

/** Follows one tool call from input to output. */
export class ScriptedToolCall {
	constructor(private readonly _steps: ToolStep[]) {}

	public sleep(ms: number): this {
		this._steps.push({ kind: 'sleep', ms });
		return this;
	}

	public output(output: unknown): this {
		this._steps.push({ kind: 'output', output });
		return this;
	}

	public error(errorText = 'Tool failed.'): this {
		this._steps.push({ kind: 'error', errorText });
		return this;
	}

	public denied(): this {
		this._steps.push({ kind: 'denied' });
		return this;
	}
}

/** Adds parts to an assistant message in the order the methods are called. */
export class ScriptedWriter {
	public readonly operations: Operation[] = [];

	public text(text: string, options: StreamOptions = {}): this {
		this.operations.push({ kind: 'text', text, delayMs: options.delayMs });
		return this;
	}

	public reasoning(text: string, options: StreamOptions = {}): this {
		this.operations.push({ kind: 'reasoning', text, delayMs: options.delayMs });
		return this;
	}

	public sleep(ms: number): this {
		this.operations.push({ kind: 'sleep', ms });
		return this;
	}

	public tool(name: string, options: ToolOptions): ScriptedToolCall {
		const steps: ToolStep[] = [];
		this.operations.push({ kind: 'tool', name, options, steps });
		return new ScriptedToolCall(steps);
	}
}

export type AssistantContext = {
	writer: ScriptedWriter;
	/** The approval the person just answered. Set on the turn that follows a pending approval. */
	toolCall?: { approved: boolean };
};

type AssistantBuilder = (context: AssistantContext) => void;

export type ScriptedTurn =
	| { role: 'user'; id: string; text: string; sleepMs: number }
	| { role: 'assistant'; id: string; build: AssistantBuilder; sleepMs: number };

export class ScriptedChat {
	private readonly _turns: ScriptedTurn[] = [];
	private _sleepMs = 0;

	public get turns(): readonly ScriptedTurn[] {
		return this._turns;
	}

	public user(text: string): this {
		this._turns.push({ role: 'user', id: this._nextId(), text, sleepMs: this._takeSleep() });
		return this;
	}

	public assistant(content: string | AssistantBuilder): this {
		const build: AssistantBuilder = typeof content === 'string' ? ({ writer }) => writer.text(content) : content;
		this._turns.push({ role: 'assistant', id: this._nextId(), build, sleepMs: this._takeSleep() });
		return this;
	}

	/** Wait this long before the next turn streams. */
	public sleep(ms: number): this {
		this._sleepMs += ms;
		return this;
	}

	/**
	 * The first `count` messages in their finished state, or every message. It stops before a
	 * continuation (an assistant turn that follows another), which only exists in a live chat.
	 */
	public get(count = Number.POSITIVE_INFINITY): ChatMessage[] {
		const messages: ChatMessage[] = [];

		for (const [index, turn] of this._turns.entries()) {
			const isContinuation = turn.role === 'assistant' && this._turns[index - 1]?.role === 'assistant';
			if (messages.length >= count || isContinuation) break;

			messages.push(
				turn.role === 'user'
					? userMessage(turn.id, turn.text)
					: { id: turn.id, role: 'assistant', parts: finishedParts(turn.id, runBuilder(turn.build)) },
			);
		}

		return messages;
	}

	/** The next scripted message from the person that is not in `messages` yet. */
	public next(messages: ChatMessage[]): ChatMessage | undefined {
		const shown = new Set(messages.map((message) => message.id));
		const turn = this._turns.find((candidate) => candidate.role === 'user' && !shown.has(candidate.id));

		return turn?.role === 'user' ? userMessage(turn.id, turn.text) : undefined;
	}

	private _nextId(): string {
		return `message-${this._turns.length + 1}`;
	}

	private _takeSleep(): number {
		const ms = this._sleepMs;
		this._sleepMs = 0;
		return ms;
	}
}

export function createChat(): ScriptedChat {
	return new ScriptedChat();
}

export function getMessageText(message: ChatMessage): string {
	return message.parts
		.filter((part): part is TextPart => part.type === 'text')
		.map((part) => part.text)
		.join('');
}

function userMessage(id: string, text: string): ChatMessage {
	return { id, role: 'user', parts: [{ type: 'text', text, state: 'done' }] };
}

function runBuilder(build: AssistantBuilder, toolCall?: { approved: boolean }): Operation[] {
	const writer = new ScriptedWriter();
	build({ writer, toolCall });
	return writer.operations;
}

/** The options of a tool call in a scripted reply, found by the ID its finished message gives it. */
function scriptedToolOptions(turn: ScriptedTurn | undefined, toolCallId: string): ToolOptions | undefined {
	if (turn?.role !== 'assistant') return undefined;

	const parts = runBuilder(turn.build).filter((operation) => operation.kind !== 'sleep');
	const call = parts.find((_, index) => toolCallId === `${turn.id}-call-${index + 1}`);

	return call?.kind === 'tool' ? call.options : undefined;
}

function toolPart(toolCallId: string, name: string, input: unknown): ToolPart {
	return { type: `tool-${name}`, toolCallId, state: 'input-available', input };
}

function applyToolStep(part: ToolPart, step: Exclude<ToolStep, { kind: 'sleep' }>): ToolPart {
	switch (step.kind) {
		case 'output':
			return { ...part, state: 'output-available', output: step.output };
		case 'error':
			return { ...part, state: 'output-error', errorText: step.errorText };
		case 'denied':
			return { ...part, state: 'output-denied' };
	}
}

function finishedParts(messageId: string, operations: Operation[]): ChatMessagePart[] {
	const parts: ChatMessagePart[] = [];

	for (const operation of operations) {
		if (operation.kind === 'sleep') continue;

		if (operation.kind !== 'tool') {
			parts.push({ type: operation.kind, text: operation.text, state: 'done' });
			continue;
		}

		const id = `${messageId}-call-${parts.length + 1}`;
		let part = toolPart(id, operation.name, operation.options.input);

		if (operation.options.needsApproval) {
			part = { ...part, state: 'approval-requested', approval: { id: `${id}-approval` } };
		} else {
			for (const step of operation.steps) {
				if (step.kind !== 'sleep') part = applyToolStep(part, step);
			}
		}

		parts.push(part);
	}

	return parts;
}

/** Splits text into words that keep their trailing whitespace, so joining them restores the text. */
function toChunks(text: string): string[] {
	return text.match(/^\s+|\S+\s*/g) ?? [];
}

export type ScriptedChatOptions = {
	/** Messages shown before anything is sent. */
	messages?: ChatMessage[];
	/** Default delay between words of streamed text and reasoning. */
	delayMs?: number;
	/** The reply to a message that is not part of the script, such as text the person typed. */
	fallback?: string;
};

type PendingApproval = { options: ToolOptions };

/** The live chat behind a demo. Its members are named after the AI SDK `Chat` class. */
export class ScriptedChatSession {
	private readonly _messages = signal<ChatMessage[]>([]);
	private readonly _status = signal<ChatStatus>('ready');
	private readonly _pending = new Map<string, PendingApproval>();
	/** The scripted turn each continued reply has reached. Continuations keep the ID of the first one. */
	private readonly _reached = new Map<string, number>();
	private _generation = 0;
	private _fallbackReplies = 0;

	public readonly messages = this._messages.asReadonly();
	public readonly status = this._status.asReadonly();
	public readonly busy = computed(() => this._status() !== 'ready');
	public readonly nextMessage = computed(() => this._chat.next(this._messages()));

	constructor(
		private readonly _chat: ScriptedChat,
		private readonly _options: ScriptedChatOptions = {},
	) {
		this._messages.set(_options.messages ?? []);
	}

	/** Replaces the transcript and cancels anything still streaming. */
	public setMessages(messages: ChatMessage[]): void {
		this.stop();
		this._pending.clear();
		this._reached.clear();
		this._messages.set(messages);
	}

	public stop(): void {
		this._generation++;
		this._status.set('ready');
	}

	/** Appends a scripted message from the person and streams the reply that follows it. */
	public async sendMessage(message: ChatMessage): Promise<void> {
		if (this.busy()) return;

		const generation = ++this._generation;
		this._messages.update((messages) => [...messages, message]);

		const index = this._chat.turns.findIndex((turn) => turn.id === message.id);
		const reply = index === -1 ? undefined : this._chat.turns[index + 1];

		if (index === -1 && this._options.fallback !== undefined) {
			await this._replyWithFallback(this._options.fallback, generation);
			return;
		}

		if (reply?.role !== 'assistant') return;

		this._status.set('submitted');
		if (!(await this._wait(reply.sleepMs, generation))) return;

		this._messages.update((messages) => [...messages, { id: reply.id, role: 'assistant', parts: [] }]);
		if (!(await this._stream(reply.id, runBuilder(reply.build), generation))) return;

		this._status.set('ready');
	}

	private async _replyWithFallback(text: string, generation: number): Promise<void> {
		this._status.set('submitted');
		if (!(await this._wait(this._options.delayMs ?? 50, generation))) return;

		const id = `fallback-${++this._fallbackReplies}`;
		this._messages.update((messages) => [...messages, { id, role: 'assistant', parts: [] }]);
		if (!(await this._stream(id, [{ kind: 'text', text }], generation))) return;

		this._status.set('ready');
	}

	/** Answers a pending approval, then continues the reply once every approval has an answer. */
	public async addToolApprovalResponse({ id, approved }: { id: string; approved: boolean }): Promise<void> {
		const message = this._messages().find((candidate) => candidate.parts.some((part) => isPendingApproval(part, id)));
		if (!message || this.busy()) return;

		this._updateParts(message.id, (parts) =>
			parts.map((part) =>
				isPendingApproval(part, id) ? { ...part, state: 'approval-responded', approval: { id, approved } } : part,
			),
		);

		const parts = this._messages().find((candidate) => candidate.id === message.id)!.parts;
		if (parts.some((part) => 'state' in part && part.state === 'approval-requested')) return;

		const generation = ++this._generation;
		this._status.set('submitted');

		const turn = this._reached.get(message.id) ?? this._chat.turns.findIndex((turn) => turn.id === message.id);

		for (const part of parts) {
			if (!('toolCallId' in part) || part.state !== 'approval-responded') continue;

			const pending = this._pending.get(part.toolCallId);
			if (!(await this._wait(this._options.delayMs ?? 50, generation))) return;

			this._status.set('streaming');
			// A request from an installed transcript never streamed, so its options come from the script.
			const options = pending?.options ?? scriptedToolOptions(this._chat.turns[turn], part.toolCallId);
			const { output, errorText } = options ?? {};
			const step: ToolStep = !part.approval?.approved
				? { kind: 'denied' }
				: errorText
					? { kind: 'error', errorText }
					: { kind: 'output', output };

			this._updateTool(message.id, part.toolCallId, (current) => applyToolStep(current, step));
			this._pending.delete(part.toolCallId);
		}

		const continuation = this._chat.turns[turn + 1];

		if (continuation?.role === 'assistant') {
			this._reached.set(message.id, turn + 1);
			if (!(await this._wait(continuation.sleepMs, generation))) return;
			const operations = runBuilder(continuation.build, { approved });
			if (!(await this._stream(message.id, operations, generation))) return;
		}

		this._status.set('ready');
	}

	/** Returns false when the session moved on while streaming. */
	private async _stream(messageId: string, operations: Operation[], generation: number): Promise<boolean> {
		this._status.set('streaming');

		for (const operation of operations) {
			if (operation.kind === 'sleep') {
				if (!(await this._wait(operation.ms, generation))) return false;
				continue;
			}

			if (operation.kind === 'tool') {
				const finished = await this._streamTool(messageId, operation, generation);
				// The session can move on between the tool finishing and this line resuming.
				if (!finished || generation !== this._generation) return false;
				continue;
			}

			const index = this._appendPart(messageId, { type: operation.kind, text: '', state: 'streaming' });
			let text = '';

			for (const chunk of toChunks(operation.text)) {
				if (!(await this._wait(operation.delayMs ?? this._options.delayMs ?? 50, generation))) return false;
				text += chunk;
				this._replacePart(messageId, index, { type: operation.kind, text, state: 'streaming' });
			}

			this._replacePart(messageId, index, { type: operation.kind, text, state: 'done' });
		}

		return true;
	}

	private async _streamTool(
		messageId: string,
		operation: Extract<Operation, { kind: 'tool' }>,
		generation: number,
	): Promise<boolean> {
		const count = this._messages().find((message) => message.id === messageId)?.parts.length ?? 0;
		const id = `${messageId}-call-${count + 1}`;
		this._appendPart(messageId, toolPart(id, operation.name, operation.options.input));

		if (operation.options.needsApproval) {
			if (!(await this._wait(this._options.delayMs ?? 50, generation))) return false;
			this._pending.set(id, { options: operation.options });
			this._updateTool(messageId, id, (part) => ({
				...part,
				state: 'approval-requested',
				approval: { id: `${id}-approval` },
			}));
			return true;
		}

		for (const step of operation.steps) {
			if (step.kind === 'sleep') {
				if (!(await this._wait(step.ms, generation))) return false;
			} else {
				this._updateTool(messageId, id, (part) => applyToolStep(part, step));
			}
		}

		return true;
	}

	private async _wait(ms: number, generation: number): Promise<boolean> {
		if (ms > 0) await new Promise((resolve) => setTimeout(resolve, ms));
		return generation === this._generation;
	}

	private _appendPart(messageId: string, part: ChatMessagePart): number {
		let index = 0;
		this._updateParts(messageId, (parts) => {
			index = parts.length;
			return [...parts, part];
		});
		return index;
	}

	private _replacePart(messageId: string, index: number, part: ChatMessagePart): void {
		this._updateParts(messageId, (parts) => parts.map((current, i) => (i === index ? part : current)));
	}

	private _updateTool(messageId: string, toolCallId: string, update: (part: ToolPart) => ToolPart): void {
		this._updateParts(messageId, (parts) =>
			parts.map((part) => ('toolCallId' in part && part.toolCallId === toolCallId ? update(part) : part)),
		);
	}

	private _updateParts(messageId: string, update: (parts: ChatMessagePart[]) => ChatMessagePart[]): void {
		this._messages.update((messages) =>
			messages.map((message) => (message.id === messageId ? { ...message, parts: update(message.parts) } : message)),
		);
	}
}

function isPendingApproval(part: ChatMessagePart, approvalId: string): part is ToolPart {
	return 'toolCallId' in part && part.state === 'approval-requested' && part.approval?.id === approvalId;
}

/** Creates a session for the current component and stops it when the component is destroyed. */
export function injectScriptedChat(chat: ScriptedChat, options?: ScriptedChatOptions): ScriptedChatSession {
	const session = new ScriptedChatSession(chat, options);
	inject(DestroyRef).onDestroy(() => session.stop());
	return session;
}
