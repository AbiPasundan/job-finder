import { describe, expect, it } from 'vitest';
import { NAV_SECTIONS, getActiveNavPath, getBreadcrumbs } from './navigation';

describe('NAV_SECTIONS', () => {
	it('should group the navigation as defined by the design', () => {
		const structure = NAV_SECTIONS.map((section) => [
			section.label,
			section.items.map((item) => item.label)
		]);

		expect(structure).toEqual([
			[
				'Workspace',
				['Dashboard', 'Discover Jobs', 'Recommendations', 'Saved Jobs', 'Applications']
			],
			['My Profile', ['My CV', 'Preferences']],
			['System', ['Sources', 'Settings']]
		]);
	});
});

describe('getActiveNavPath', () => {
	it('should match the dashboard only on the root route', () => {
		expect(getActiveNavPath('/')).toBe('/');
	});

	it('should match a top-level route to its own navigation item', () => {
		expect(getActiveNavPath('/applications')).toBe('/applications');
	});

	it('should keep the parent item active on a nested route', () => {
		expect(getActiveNavPath('/sources/history')).toBe('/sources');
	});

	it('should keep Discover Jobs active while viewing job details', () => {
		expect(getActiveNavPath('/jobs/[id]')).toBe('/discover');
	});

	it('should return undefined when the route is unknown', () => {
		expect(getActiveNavPath(null)).toBeUndefined();
		expect(getActiveNavPath('/nowhere')).toBeUndefined();
	});
});

describe('getBreadcrumbs', () => {
	it('should return the section and page label for a navigation route', () => {
		expect(getBreadcrumbs('/applications')).toEqual(['Workspace', 'Applications']);
	});

	it('should append the sub-page label for a nested route', () => {
		expect(getBreadcrumbs('/sources/history')).toEqual(['System', 'Sources', 'Collection History']);
		expect(getBreadcrumbs('/jobs/[id]')).toEqual(['Workspace', 'Discover Jobs', 'Job Details']);
	});

	it('should return no breadcrumbs when the route is unknown', () => {
		expect(getBreadcrumbs(null)).toEqual([]);
	});
});
