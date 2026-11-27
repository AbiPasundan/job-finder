<script lang="ts">
	import { getUserMessage } from '#shared/lib/errors';
	import { Select, Switch, toast } from '#shared/ui';
	import {
		COLLECTION_INTERVALS,
		collectionSettings,
		type CollectionSettings
	} from '../model/collection-settings';

	let settings = $state(collectionSettings.read());

	const INTERVAL_OPTIONS = COLLECTION_INTERVALS.map((minutes) => ({
		value: String(minutes),
		label: minutes < 60 ? `Every ${minutes} minutes` : `Every ${minutes / 60} hour(s)`
	}));

	function save(changes: Partial<CollectionSettings>) {
		try {
			collectionSettings.write({ ...settings, ...changes });
			settings = collectionSettings.read();
		} catch (error) {
			toast.error(getUserMessage(error));
		}
	}
</script>

<div class="flex flex-wrap items-end gap-4">
	<Switch
		label="Collect automatically"
		checked={settings.autoCollect}
		onchange={(autoCollect) => save({ autoCollect })}
	/>
	<Select
		label="Collection interval"
		hideLabel
		value={String(settings.intervalMinutes)}
		options={INTERVAL_OPTIONS}
		disabled={!settings.autoCollect}
		onchange={(event) => save({ intervalMinutes: Number(event.currentTarget.value) })}
		class="w-48"
	/>
</div>
