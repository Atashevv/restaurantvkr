import { useState } from 'react';
import { useMenuCategories, useMenuItems } from '../hooks/useMenu';
import { MenuItemCard } from '../components/MenuItemCard';
import { ItemModal } from '../components/ItemModal';
import type { Category } from '../../../types/menu';

export default function MenuPage() {
  const { data: categories = [], isLoading: catsLoading } = useMenuCategories();
  const [activeCategoryId, setActiveCategoryId] = useState<string | undefined>();
  const { data: items = [], isLoading: itemsLoading } = useMenuItems(activeCategoryId);
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ background: 'var(--app-bg)' }}>
      {/* HEADER TABS */}
      <div className="sticky top-0 z-10 p-4 backdrop-blur" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--header-bg)' }}>
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-600">
            Меню Ресторана
          </h1>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="btn-primary flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            Новое блюдо
          </button>
        </div>

        {catsLoading ? (
          <div className="flex gap-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 w-24 bg-neutral-800 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2">
            <button
              onClick={() => setActiveCategoryId(undefined)}
              className={`px-5 py-2 whitespace-nowrap rounded-xl transition-all font-medium ${
                !activeCategoryId
                  ? 'bg-teal-500 text-neutral-900 shadow-[0_0_15px_rgba(20,184,166,0.3)]'
                  : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white'
              }`}
            >
              Все блюда
            </button>
            {categories.map((cat: Category) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategoryId(cat.id)}
                className={`px-5 py-2 whitespace-nowrap rounded-xl transition-all font-medium ${
                  activeCategoryId === cat.id
                    ? 'bg-teal-500 text-neutral-900 shadow-[0_0_15px_rgba(20,184,166,0.3)]'
                    : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ITEMS GRID */}
      <div className="flex-1 overflow-auto p-6 scroll-smooth">
        {itemsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-80 bg-neutral-800 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {items.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                onEdit={(o) => console.log('Edit item:', o)}
              />
            ))}
          </div>
        )}

        {!itemsLoading && items.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-neutral-500">
            <svg
              className="w-16 h-16 mb-4 text-neutral-700"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
              />
            </svg>
            В этой категории пока нет блюд
          </div>
        )}
      </div>

      <ItemModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        categories={categories}
      />
    </div>
  );
}
