export type Link = {
	label: string;
	url: string;
	wip?: boolean;
	new?: boolean;
	exact?: boolean;
};
type NavItem = {
	label: string;
	url: string;
	links: Link[];
};

export const pageNavs: Link[] = [
	{ label: 'Home', url: '/' },
	{ label: 'Docs', url: '/documentation' },
	{ label: 'Components', url: '/components' },
	{ label: 'Blocks', url: '/blocks' },
	{ label: 'Typeset', url: '/typeset' },
	{ label: 'Colors', url: '/colors' },
	{ label: 'Stack', url: '/stack' },
];

export const components: Link[] = [
	{ label: 'Accordion', url: '/accordion' },
	{ label: 'Alert', url: '/alert' },
	{ label: 'Alert Dialog', url: '/alert-dialog' },
	{ label: 'Aspect Ratio', url: '/aspect-ratio' },
	{ label: 'Attachment', url: '/attachment' },
	{ label: 'Autocomplete', url: '/autocomplete' },
	{ label: 'Avatar', url: '/avatar' },
	{ label: 'Badge', url: '/badge' },
	{ label: 'Breadcrumb', url: '/breadcrumb' },
	{ label: 'Bubble', url: '/bubble' },
	{ label: 'Button', url: '/button' },
	{ label: 'Button Group', url: '/button-group' },
	{ label: 'Calendar', url: '/calendar' },
	{ label: 'Card', url: '/card' },
	{ label: 'Carousel', url: '/carousel' },
	{ label: 'Chart', url: '/chart' },
	{ label: 'Checkbox', url: '/checkbox' },
	{ label: 'Code Block', url: '/code-block', new: true },
	{ label: 'Collapsible', url: '/collapsible' },
	{ label: 'Combobox', url: '/combobox' },
	{ label: 'Command', url: '/command' },
	{ label: 'Context Menu', url: '/context-menu' },
	{ label: 'Data Table', url: '/data-table' },
	{ label: 'Date Picker', url: '/date-picker' },
	{ label: 'Dialog', url: '/dialog' },
	{ label: 'Drawer', url: '/drawer' },
	{ label: 'Dropdown Menu', url: '/dropdown-menu' },
	{ label: 'Empty', url: '/empty' },
	{ label: 'Field', url: '/field' },
	{ label: 'Hover Card', url: '/hover-card' },
	{ label: 'Input Group', url: '/input-group' },
	{ label: 'Input OTP', url: '/input-otp' },
	{ label: 'Input', url: '/input' },
	{ label: 'Item', url: '/item' },
	{ label: 'Kbd', url: '/kbd' },
	{ label: 'Label', url: '/label' },
	{ label: 'Marker', url: '/marker' },
	{ label: 'Menubar', url: '/menubar' },
	{ label: 'Message', url: '/message' },
	{ label: 'Message Scroller', url: '/message-scroller' },
	{ label: 'Native Select', url: '/native-select' },
	{ label: 'Navigation Menu', url: '/navigation-menu' },
	{ label: 'Pagination', url: '/pagination' },
	{ label: 'Popover', url: '/popover' },
	{ label: 'Progress', url: '/progress' },
	{ label: 'Questionnaire', url: '/questionnaire' },
	{ label: 'Radio Group', url: '/radio-group' },
	{ label: 'Resizable', url: '/resizable' },
	{ label: 'Scroll Area', url: '/scroll-area' },
	{ label: 'Select', url: '/select' },
	{ label: 'Separator', url: '/separator' },
	{ label: 'Sheet', url: '/sheet' },
	{ label: 'Sidebar', url: '/sidebar' },
	{ label: 'Skeleton', url: '/skeleton' },
	{ label: 'Slider', url: '/slider' },
	{ label: 'Sonner (Toast)', url: '/sonner' },
	{ label: 'Spinner', url: '/spinner' },
	{ label: 'Switch', url: '/switch' },
	{ label: 'Table', url: '/table' },
	{ label: 'Tabs', url: '/tabs' },
	{ label: 'Textarea', url: '/textarea' },
	{ label: 'Toggle', url: '/toggle' },
	{ label: 'Toggle Group', url: '/toggle-group' },
	{ label: 'Tooltip', url: '/tooltip' },
	{ label: 'Trace', url: '/trace', new: true },
];

export const forms: Link[] = [
	{ label: 'Forms', url: '/', exact: true },
	{ label: 'Reactive Forms', url: '/reactive-forms' },
	{ label: 'Signal Forms', url: '/signal-forms' },
];

export const aiElements: (Link & { description: string })[] = [
	{ label: 'Chat', url: '/chat', new: true, description: 'The whole thread, with the agent streaming its reply.' },
	{ label: 'Confirmation', url: '/confirmation', new: true, description: 'Approve or deny a tool before it runs.' },
	{ label: 'Message', url: '/message', new: true, description: 'One turn: the question and the reply.' },
	{
		label: 'Prompt Input',
		url: '/prompt-input',
		new: true,
		description: 'A message field with attachments and a send button.',
	},
	{ label: 'Reasoning', url: '/reasoning', new: true, description: "The agent's thinking as it streams." },
	{ label: 'Suggestion', url: '/suggestion', new: true, description: 'A prompt you can send in one click.' },
	{ label: 'Tool', url: '/tool', new: true, description: 'A tool call, from input to output.' },
];

export const utilities: Link[] = [
	{ label: 'Scroll Fade', url: '/scroll-fade' },
	{ label: 'Shimmer', url: '/shimmer' },
];

export const sidenavItems: NavItem[] = [
	{
		label: 'Getting Started',
		url: '/documentation',
		links: [
			{ label: 'Introduction', url: '/introduction' },
			{ label: 'Changelog', url: '/changelog' },
			{ label: 'About & Credits', url: '/about' },
		],
	},
	{
		label: 'AI Elements',
		url: '/ai-elements',
		links: [{ label: 'Introduction', url: '/', exact: true }, ...aiElements],
	},
	{
		label: 'UI',
		url: '/documentation',
		links: [
			{ label: 'Installation', url: '/installation' },
			{ label: 'components.json', url: '/components-json' },
			{ label: 'Theming', url: '/theming' },
			{ label: 'Styles', url: '/styles' },
			{ label: 'Dark Mode', url: '/dark-mode' },
			{ label: 'CLI', url: '/cli' },
			{ label: 'RTL', url: '/rtl' },
			{ label: 'Typography', url: '/typography' },
			{ label: 'Typeset', url: '/typeset', new: true },
			{ label: 'Figma', url: '/figma' },
			{ label: 'Version Support', url: '/version-support' },
			{ label: 'Health Checks', url: '/health-checks' },
			{ label: 'Update Guide', url: '/update-guide' },
			{ label: 'MCP Server', url: '/mcp' },
			{ label: 'Skills', url: '/skills' },
		],
	},
	{
		label: 'Components',
		url: '/components',
		links: components,
	},
	{
		label: 'Utilities',
		url: '/documentation',
		links: utilities,
	},
	{
		label: 'Forms',
		url: '/forms',
		links: forms,
	},
	{
		label: 'Stack',
		url: '/stack',
		links: [
			{ label: 'Overview', url: '/overview' },
			{ label: 'Technologies', url: '/technologies' },
			{ label: 'Installation', url: '/installation' },
		],
	},
];
