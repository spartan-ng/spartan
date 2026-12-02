import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createChat, getMessageText, ScriptedChatSession, type ToolPart } from './scripted-chat';

const toolParts = (session: ScriptedChatSession) =>
	session.messages().flatMap((message) => message.parts.filter((part): part is ToolPart => 'toolCallId' in part));

describe('createChat', () => {
	const chat = createChat()
		.user('Which versions are installed?')
		.assistant(({ writer }) => {
			writer.reasoning('I should check.');
			writer
				.tool('runCommand', { input: { command: 'node --version' } })
				.sleep(100)
				.output({ stdout: 'v24' });
			writer.tool('runCommand', { input: { command: 'pnpm --version' } }).error('not found');
			writer.text('Only Node is installed.');
		});

	it('returns finished messages', () => {
		const [question, answer] = chat.get();

		expect(getMessageText(question)).toBe('Which versions are installed?');
		expect(answer.parts.map((part) => part.type)).toEqual(['reasoning', 'tool-runCommand', 'tool-runCommand', 'text']);
		expect(answer.parts[1]).toMatchObject({ state: 'output-available', output: { stdout: 'v24' } });
		expect(answer.parts[2]).toMatchObject({ state: 'output-error', errorText: 'not found' });
	});

	it('limits the number of messages', () => {
		expect(chat.get(0)).toEqual([]);
		expect(chat.get(1)).toHaveLength(1);
	});

	it('finds the next message from the person', () => {
		expect(chat.next([])?.id).toBe(chat.get(1)[0].id);
		expect(chat.next(chat.get())).toBeUndefined();
	});
});

describe('ScriptedChatSession', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	const approvalChat = () =>
		createChat()
			.user('Clean up the build folder.')
			.assistant(({ writer }) => {
				writer.tool('runCommand', { input: { command: 'rm -rf dist' }, needsApproval: true, output: 'removed' });
			})
			.assistant(({ writer, toolCall }) => {
				writer.text(toolCall?.approved ? 'Removed it.' : 'Left it in place.');
			});

	it('streams the reply word by word and ends in the finished state', async () => {
		const chat = createChat().user('Hello').assistant('One two three');
		const session = new ScriptedChatSession(chat, { delayMs: 10 });

		const sent = session.sendMessage(chat.get(1)[0]);
		await vi.advanceTimersByTimeAsync(10);

		expect(session.status()).toBe('streaming');
		expect(getMessageText(session.messages()[1])).toBe('One ');

		await vi.runAllTimersAsync();
		await sent;

		expect(session.status()).toBe('ready');
		expect(session.messages()[1].parts).toEqual([{ type: 'text', text: 'One two three', state: 'done' }]);
	});

	it('waits for approval, then runs the tool and continues the same message', async () => {
		const chat = approvalChat();
		const session = new ScriptedChatSession(chat, { delayMs: 1 });

		void session.sendMessage(chat.get(1)[0]);
		await vi.runAllTimersAsync();

		const [pending] = toolParts(session);
		expect(pending.state).toBe('approval-requested');
		expect(session.status()).toBe('ready');

		void session.addToolApprovalResponse({ id: pending.approval!.id, approved: true });
		await vi.runAllTimersAsync();

		expect(toolParts(session)[0]).toMatchObject({ state: 'output-available', output: 'removed' });
		expect(session.messages()).toHaveLength(2);
		expect(getMessageText(session.messages()[1])).toBe('Removed it.');
	});

	it('does not run a denied tool', async () => {
		const chat = approvalChat();
		const session = new ScriptedChatSession(chat, { delayMs: 1 });

		void session.sendMessage(chat.get(1)[0]);
		await vi.runAllTimersAsync();
		void session.addToolApprovalResponse({ id: toolParts(session)[0].approval!.id, approved: false });
		await vi.runAllTimersAsync();

		expect(toolParts(session)[0].state).toBe('output-denied');
		expect(toolParts(session)[0].output).toBeUndefined();
		expect(getMessageText(session.messages()[1])).toBe('Left it in place.');
	});

	it('moves on to the next continuation after each approval', async () => {
		const chat = createChat()
			.user('Deploy it.')
			.assistant(({ writer }) => {
				writer.tool('runCommand', { input: 'build', needsApproval: true, output: 'built' });
			})
			.assistant(({ writer }) => {
				writer.tool('runCommand', { input: 'deploy', needsApproval: true, output: 'deployed' });
			})
			.assistant('Done.');
		const session = new ScriptedChatSession(chat, { delayMs: 1 });
		const approve = async (index: number) => {
			void session.addToolApprovalResponse({ id: toolParts(session)[index].approval!.id, approved: true });
			await vi.runAllTimersAsync();
		};

		void session.sendMessage(chat.get(1)[0]);
		await vi.runAllTimersAsync();
		await approve(0);
		await approve(1);

		expect(toolParts(session).map((part) => part.output)).toEqual(['built', 'deployed']);
		expect(session.messages()).toHaveLength(2);
		expect(getMessageText(session.messages()[1])).toBe('Done.');
	});

	it.each([
		['passed as the initial messages', true],
		['installed later', false],
	])('keeps the scripted output of a pending approval %s', async (_, initial) => {
		const chat = approvalChat();
		const session = new ScriptedChatSession(chat, { delayMs: 1, messages: initial ? chat.get() : [] });
		if (!initial) session.setMessages(chat.get());

		void session.addToolApprovalResponse({ id: toolParts(session)[0].approval!.id, approved: true });
		await vi.runAllTimersAsync();

		expect(toolParts(session)[0]).toMatchObject({ state: 'output-available', output: 'removed' });
		expect(getMessageText(session.messages()[1])).toBe('Removed it.');
	});

	it('adds nothing more when it is stopped while a tool streams', async () => {
		const chat = createChat()
			.user('Hello')
			.assistant(({ writer }) => {
				writer.tool('runCommand', { input: 'ls' }).output('files');
				writer.text('Listed.');
			});
		const session = new ScriptedChatSession(chat, { delayMs: 1 });
		vi.spyOn(session as unknown as { _streamTool: () => Promise<boolean> }, '_streamTool').mockImplementation(
			async () => {
				session.stop();
				return true;
			},
		);

		void session.sendMessage(chat.get(1)[0]);
		await vi.runAllTimersAsync();

		expect(session.messages()[1].parts).toEqual([]);
	});

	it('stops streaming when the transcript is replaced', async () => {
		const chat = createChat().user('Hello').assistant('One two three');
		const session = new ScriptedChatSession(chat, { delayMs: 10 });

		void session.sendMessage(chat.get(1)[0]);
		await vi.advanceTimersByTimeAsync(10);
		session.setMessages([]);
		await vi.runAllTimersAsync();

		expect(session.messages()).toEqual([]);
		expect(session.status()).toBe('ready');
	});
	describe('fallback reply', () => {
		const typed = (id: string, text: string) => ({
			id,
			role: 'user' as const,
			parts: [{ type: 'text' as const, text, state: 'done' as const }],
		});

		it('answers a message that is not in the script, word by word, and ends in the finished state', async () => {
			const chat = createChat().user('Hello').assistant('Hi');
			const session = new ScriptedChatSession(chat, { delayMs: 10, fallback: 'Only the script.' });

			const sent = session.sendMessage(typed('typed-1', 'Something else'));

			expect(session.status()).toBe('submitted');

			await vi.advanceTimersByTimeAsync(20);

			expect(session.status()).toBe('streaming');
			expect(getMessageText(session.messages()[1])).toBe('Only ');

			await vi.runAllTimersAsync();
			await sent;

			expect(session.status()).toBe('ready');
			expect(session.messages().map((message) => message.role)).toEqual(['user', 'assistant']);
			expect(getMessageText(session.messages()[1])).toBe('Only the script.');
		});

		it('gives every fallback reply its own id', async () => {
			const session = new ScriptedChatSession(createChat(), { delayMs: 1, fallback: 'No.' });

			void session.sendMessage(typed('typed-1', 'One'));
			await vi.runAllTimersAsync();
			void session.sendMessage(typed('typed-2', 'Two'));
			await vi.runAllTimersAsync();

			const ids = session.messages().map((message) => message.id);
			expect(new Set(ids).size).toBe(4);
		});

		it('adds no reply when there is no fallback', async () => {
			const session = new ScriptedChatSession(createChat(), { delayMs: 1 });

			void session.sendMessage(typed('typed-1', 'Something else'));
			await vi.runAllTimersAsync();

			expect(session.messages()).toHaveLength(1);
			expect(session.status()).toBe('ready');
		});

		it('does not use the fallback for a scripted message that has no scripted reply', async () => {
			const chat = createChat().user('Last word.');
			const session = new ScriptedChatSession(chat, { delayMs: 1, fallback: 'No.' });

			void session.sendMessage(chat.get(1)[0]);
			await vi.runAllTimersAsync();

			expect(session.messages()).toHaveLength(1);
		});

		it('keeps the partial reply when it is stopped while the fallback streams', async () => {
			const session = new ScriptedChatSession(createChat(), { delayMs: 10, fallback: 'One two three' });

			void session.sendMessage(typed('typed-1', 'Hi'));
			await vi.advanceTimersByTimeAsync(20);
			session.stop();
			await vi.runAllTimersAsync();

			expect(session.status()).toBe('ready');
			expect(getMessageText(session.messages()[1])).toBe('One ');
			expect(session.messages()[1].parts[0]).toMatchObject({ state: 'streaming' });
		});

		it('drops the fallback reply when the transcript is replaced while it streams', async () => {
			const session = new ScriptedChatSession(createChat(), { delayMs: 10, fallback: 'One two three' });

			void session.sendMessage(typed('typed-1', 'Hi'));
			await vi.advanceTimersByTimeAsync(20);
			session.setMessages([]);
			await vi.runAllTimersAsync();

			expect(session.messages()).toEqual([]);
			expect(session.status()).toBe('ready');
		});

		it('ignores a message sent while a reply is streaming', async () => {
			const session = new ScriptedChatSession(createChat(), { delayMs: 10, fallback: 'One two' });

			void session.sendMessage(typed('typed-1', 'Hi'));
			await vi.advanceTimersByTimeAsync(10);
			void session.sendMessage(typed('typed-2', 'Again'));
			await vi.runAllTimersAsync();

			expect(session.messages().map((message) => message.id)).not.toContain('typed-2');
		});
	});
});
