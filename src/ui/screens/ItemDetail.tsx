import { repository } from '../../data';
import { deleteItem } from '../../domain/itemService';
import { displayName } from '../../domain/itemText';
import { forgetImage, useImageUrl, useThumbUrl } from '../../images/imageCache';
import { t } from '../../i18n';
import { mutate, useAppState } from '../../state/store';
import { ColorDot } from '../components/ColorPicker';
import { confirmDialog, toast } from '../components/Dialogs';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { navigate } from '../router';

/**
 * Detail view, top to bottom: picture, "Name (Marke)", Neukauf/Vintage, colours,
 * category path (tap to open the category).
 */
export function ItemDetail({
  itemId,
  backTo,
  editPath,
  afterDelete,
  categoryLinkPrefix = 'c/',
}: {
  itemId: string;
  backTo: string;
  editPath: string;
  afterDelete: string;
  categoryLinkPrefix?: string;
}) {
  const { itemById, colorById, index } = useAppState();
  const item = itemById.get(itemId);
  const full = useImageUrl(item?.imageId);
  const thumb = useThumbUrl(item?.imageId);

  if (!item) {
    return (
      <div className="screen">
        <Header title="" backTo={backTo} />
        <p className="empty">{t.item.notFound}</p>
      </div>
    );
  }

  const primary = colorById.get(item.primaryColorId);
  const secondary = item.secondaryColorId ? colorById.get(item.secondaryColorId) : undefined;
  const path = index.path(item.categoryId);

  const remove = async () => {
    const ok = await confirmDialog({
      title: t.item.deleteTitle,
      message: t.item.deleteMessage(displayName(item)),
      confirmLabel: t.common.delete,
      danger: true,
    });
    if (!ok) return;
    navigate(afterDelete, { replace: true });
    await mutate(() => deleteItem(repository, item.id));
    forgetImage(item.imageId);
    toast(t.item.deleted);
  };

  return (
    <div className="screen">
      <Header title="" backTo={backTo}>
        <button type="button" className="icon-btn" aria-label={t.common.edit} onClick={() => navigate(editPath)}>
          <Icon name="edit" />
        </button>
      </Header>
      <div className="scroll">
        <div className="picture detail-picture">{(full ?? thumb) && <img src={full ?? thumb} alt={displayName(item)} />}</div>
        <div className="detail-body">
          <h2 className="detail-title">{displayName(item)}</h2>
          <span className={'badge-pill ' + item.condition}>
            {item.condition === 'vintage' ? t.item.conditionVintage : t.item.conditionNew}
          </span>
          <div className="detail-colors">
            {primary && (
              <div className="detail-color">
                <ColorDot color={primary} size={26} />
                <div>
                  <div>{primary.name}</div>
                  <div className="sub">{t.detail.primary}</div>
                </div>
              </div>
            )}
            {secondary && (
              <div className="detail-color">
                <ColorDot color={secondary} size={26} />
                <div>
                  <div>{secondary.name}</div>
                  <div className="sub">{t.detail.secondary}</div>
                </div>
              </div>
            )}
          </div>
          <div className="detail-path">
            {path.map((c, i) => (
              <span key={c.id}>
                {i > 0 && <span className="sep">›</span>}
                <button type="button" onClick={() => navigate(`${categoryLinkPrefix}${c.id}`)}>
                  {c.name}
                </button>
              </span>
            ))}
          </div>
          <div className="detail-actions">
            <button type="button" className="btn" onClick={() => navigate(editPath)}>
              <Icon name="edit" /> {t.common.edit}
            </button>
            <button type="button" className="btn danger" onClick={remove}>
              <Icon name="trash" /> {t.common.delete}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
