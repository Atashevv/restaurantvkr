import type { MenuItem } from '../../../types/menu';

interface Props {
  item: MenuItem;
  onEdit?: (item: MenuItem) => void;
}

export const MenuItemCard: React.FC<Props> = ({ item, onEdit }) => {
  return (
    <div
      className="backdrop-blur-xl rounded-2xl overflow-hidden shadow-xl hover:shadow-teal-500/10 hover:-translate-y-1 transition-all duration-300 group cursor-pointer"
      style={{ background: 'var(--glass-bg)', border: '1px solid var(--color-border)' }}
      onClick={() => onEdit?.(item)}
    >
      <div className="relative h-48 w-full overflow-hidden" style={{ background: 'var(--color-surface-2)' }}>
        {item.image ? (
          <img
            src={item.image}
            alt={item.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-neutral-600 bg-white/[0.02]">
            <svg className="w-10 h-10 mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="text-xs font-semibold uppercase tracking-widest">Нет фото</span>
          </div>
        )}

        {!item.is_active && (
          <div className="absolute top-2 right-2 px-2 py-1 bg-red-500/80 backdrop-blur rounded text-xs font-bold uppercase">
            Скрыто
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col h-[150px]">
        <div className="flex justify-between items-start gap-3 mb-1">
          <h3 className="text-base font-bold leading-tight text-white line-clamp-2">{item.name}</h3>
          <span className="text-teal-400 font-black whitespace-nowrap bg-teal-500/10 px-2.5 py-1 rounded-lg border border-teal-500/20">{item.price} ₽</span>
        </div>

        <p className="text-sm text-neutral-400 line-clamp-2 mt-1 mb-auto">
          {item.description || 'Нет описания'}
        </p>

        {item.modifier_groups.length > 0 && (
          <div className="mt-3 text-xs text-teal-500 bg-teal-500/10 inline-block px-2 py-1 rounded w-max">
            + Модификаторы ({item.modifier_groups.length})
          </div>
        )}
      </div>
    </div>
  );
};
