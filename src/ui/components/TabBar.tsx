import { t } from '../../i18n';
import { currentPath, navigate, useRoute } from '../router';
import { Icon, type IconName } from './Icon';

type TabId = 'collection' | 'add' | 'dice' | 'settings';

const tabs: { id: TabId; icon: IconName; root: string; label: string }[] = [
  { id: 'collection', icon: 'grid', root: '', label: t.tabs.collection },
  { id: 'add', icon: 'plusCircle', root: 'add', label: t.tabs.add },
  { id: 'dice', icon: 'dice', root: 'dice', label: t.tabs.dice },
  { id: 'settings', icon: 'gear', root: 'settings', label: t.tabs.settings },
];

// Remembers where each tab was left, so switching tabs returns to the same place.
const lastPathPerTab = new Map<TabId, string>();

export function tabOf(parts: string[]): TabId {
  switch (parts[0]) {
    case 'add':
      return 'add';
    case 'dice':
      return 'dice';
    case 'settings':
      return 'settings';
    default:
      return 'collection';
  }
}

export function TabBar() {
  const route = useRoute();
  const active = tabOf(route.parts);
  lastPathPerTab.set(active, currentPath());

  return (
    <nav className="tabbar">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-label={tab.label}
          className={(tab.id === active ? 'active ' : '') + tab.id}
          onClick={() => {
            if (tab.id === active) {
              navigate(tab.root);
            } else {
              navigate(lastPathPerTab.get(tab.id) ?? tab.root);
            }
          }}
        >
          <Icon name={tab.icon} />
        </button>
      ))}
    </nav>
  );
}
