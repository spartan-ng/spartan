import { loadComponentDocs } from '@spartan-ng/app/app/core/services/component-docs-loader';

// The Markdown helper is shared with Chat, so its source is generated under its own slug.
export const load = async () => {
	const [message, markdown] = await Promise.all([
		loadComponentDocs('ai-elements-message'),
		loadComponentDocs('ai-elements-markdown'),
	]);

	return { ...message, primitivesData: { ...message.primitivesData, ...markdown.primitivesData } };
};
