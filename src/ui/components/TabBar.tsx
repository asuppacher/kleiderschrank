import { t } from '../../i18n';
import { lastTabPath, navigate, tabRoots, type TabId } from '../router';
import { Icon, type IconName } from './Icon';

const tabs: { id: TabId; icon: IconName; label: string }[] = [
  { id: 'collection', icon: 'grid', label: t.tabs.collection },
  { id: 'add', icon: 'plusCircle', label: t.tabs.add },
  { id: 'dice', icon: 'dice', label: t.tabs.dice },
  { id: 'settings', icon: 'gear', label: t.tabs.settings },
];

export function TabBar({ active }: { active: TabId }) {
  return (
    <nav className="tabbar">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-label={tab.label}
          className={(tab.id === active ? 'active ' : '') + tab.id}
          onClick={() => navigate(tab.id === active ? tabRoots[tab.id] : lastTabPath(tab.id))}
        >
          <Icon name={tab.icon} />
        </button>
      ))}
    </nav>
  );
}
