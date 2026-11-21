import Bookmark from '@lucide/svelte/icons/bookmark';
import Briefcase from '@lucide/svelte/icons/briefcase';
import FileText from '@lucide/svelte/icons/file-text';
import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
import Search from '@lucide/svelte/icons/search';
import Server from '@lucide/svelte/icons/server';
import Settings from '@lucide/svelte/icons/settings';
import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
import Sparkles from '@lucide/svelte/icons/sparkles';
import type { IconComponent } from '../types';

/** Top-level routes reachable from the sidebar (JOB_FINDER_APP_FLOW.md §6). */
export type NavPath =
	| '/'
	| '/discover'
	| '/recommendations'
	| '/saved'
	| '/applications'
	| '/cv'
	| '/preferences'
	| '/sources'
	| '/settings';

export interface NavItem {
	label: string;
	path: NavPath;
	icon: IconComponent;
}

export interface NavSection {
	label: string;
	items: NavItem[];
}

/** Sidebar structure from DESIGN.md §2. */
export const NAV_SECTIONS: NavSection[] = [
	{
		label: 'Workspace',
		items: [
			{ label: 'Dashboard', path: '/', icon: LayoutDashboard },
			{ label: 'Discover Jobs', path: '/discover', icon: Search },
			{ label: 'Recommendations', path: '/recommendations', icon: Sparkles },
			{ label: 'Saved Jobs', path: '/saved', icon: Bookmark },
			{ label: 'Applications', path: '/applications', icon: Briefcase }
		]
	},
	{
		label: 'My Profile',
		items: [
			{ label: 'My CV', path: '/cv', icon: FileText },
			{ label: 'Preferences', path: '/preferences', icon: SlidersHorizontal }
		]
	},
	{
		label: 'System',
		items: [
			{ label: 'Sources', path: '/sources', icon: Server },
			{ label: 'Settings', path: '/settings', icon: Settings }
		]
	}
];

/** Routes that are not in the sidebar: the navigation item they belong to and their own label. */
const SUB_ROUTES: Record<string, { parent: NavPath; label: string }> = {
	'/jobs/[id]': { parent: '/discover', label: 'Job Details' },
	'/sources/history': { parent: '/sources', label: 'Collection History' }
};

const NAV_PATHS = NAV_SECTIONS.flatMap((section) => section.items.map((item) => item.path));

/** The sidebar item to highlight for a SvelteKit route id. */
export function getActiveNavPath(routeId: string | null): NavPath | undefined {
	if (routeId === null) return undefined;

	return SUB_ROUTES[routeId]?.parent ?? NAV_PATHS.find((path) => path === routeId);
}

/** Breadcrumb labels for a SvelteKit route id, e.g. `['Workspace', 'Applications']`. */
export function getBreadcrumbs(routeId: string | null): string[] {
	const activePath = getActiveNavPath(routeId);
	if (routeId === null || activePath === undefined) return [];

	for (const section of NAV_SECTIONS) {
		const item = section.items.find((candidate) => candidate.path === activePath);
		if (item) {
			const subRoute = SUB_ROUTES[routeId];
			return [section.label, item.label, ...(subRoute ? [subRoute.label] : [])];
		}
	}

	return [];
}
