import { useState, useRef } from 'react';
import type { Category, MenuItem } from '../../../types/menu';
import { useCreateMenuItem } from '../hooks/useMenu';

interface ItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
}

export function ItemModal({ isOpen, onClose, categories }: ItemModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    categoryId: categories[0]?.id || '',
    price: '',
    cost: '',
    description: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const createItem = useCreateMenuItem();

  if (!isOpen) return null;

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const data = new FormData();
    data.append('name', formData.name);
    data.append('category', formData.categoryId);
    data.append('price', formData.price);
    if (formData.cost) data.append('cost', formData.cost);
    if (formData.description) data.append('description', formData.description);
    if (imageFile) {
      data.append('image', imageFile);
    }
    data.append('is_active', 'true'); // <--- Ensure dish is active by default

    try {
      await createItem.mutateAsync(data);
      onClose();
      // Очистка формы
      setFormData({ name: '', categoryId: categories[0]?.id || '', price: '', cost: '', description: '' });
      setImageFile(null);
      setImagePreview(null);
    } catch (err) {
      console.error('Failed to create item', err);
      alert('Ошибка при создании блюда. Попробуйте еще раз.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      
      <div className="relative rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-scale-in" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
        <div className="p-6 flex justify-between items-center" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface-2)' }}>
          <h2 className="text-xl font-bold" style={{ color: 'var(--app-text-heading)' }}>Добавить новое блюдо</h2>
          <button 
            onClick={onClose}
            className="hover:opacity-70 transition-opacity" style={{ color: 'var(--app-text-muted)' }}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar">
          <form id="item-form" onSubmit={handleSubmit} className="space-y-5">
            {/* Изображение (Клик для загрузки) */}
            <div className="flex justify-center">
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="relative w-full h-48 rounded-xl border-2 border-dashed flex items-center justify-center cursor-pointer transition-all overflow-hidden group"
                style={{ borderColor: 'var(--color-border-hover)', background: 'var(--input-bg)' }}
              >
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center text-neutral-400 group-hover:text-teal-400 transition-colors">
                    <svg className="w-10 h-10 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-sm font-medium">Загрузить JPG, PNG или WebP</span>
                  </div>
                )}
                {imagePreview && (
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                    <span className="text-white font-medium bg-black/50 px-4 py-2 rounded-lg backdrop-blur-md">Изменить фото</span>
                  </div>
                )}
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageChange} 
                accept="image/*" 
                className="hidden" 
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold ml-1" style={{ color: 'var(--app-text-muted)' }}>Название блюда *</label>
                <input
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl px-4 py-3 focus:outline-none focus:border-teal-500/50"
                  style={{ background: 'var(--input-bg)', border: '1px solid var(--input-border)', color: 'var(--app-text)' }}
                  placeholder="Например, Цезарь с креветками"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-400 ml-1">Категория *</label>
                <select
                  required
                  value={formData.categoryId}
                  onChange={(e) => setFormData(p => ({ ...p, categoryId: e.target.value }))}
                  className="w-full rounded-xl px-4 py-3 focus:outline-none focus:border-teal-500/50 appearance-none"
                  style={{ background: 'var(--input-bg)', border: '1px solid var(--input-border)', color: 'var(--app-text)' }}
                >
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-400 ml-1">Цена (₽) *</label>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData(p => ({ ...p, price: e.target.value }))}
                  className="w-full bg-[#111118] border border-white/[0.08] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-teal-500/50"
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-400 ml-1">Себестоимость (₽)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.cost}
                  onChange={(e) => setFormData(p => ({ ...p, cost: e.target.value }))}
                  className="w-full bg-[#111118] border border-white/[0.08] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-teal-500/50"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-neutral-400 ml-1">Описание блюда</label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
                className="w-full rounded-xl px-4 py-3 focus:outline-none focus:border-teal-500/50 resize-none"
                style={{ background: 'var(--input-bg)', border: '1px solid var(--input-border)', color: 'var(--app-text)' }}
                placeholder="Ингредиенты, аллергены, особенности приготовления..."
              />
            </div>
          </form>
        </div>

        <div className="p-5 flex justify-end gap-3" style={{ borderTop: '1px solid var(--color-border)', background: 'var(--color-surface-2)' }}>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl font-medium transition-colors hover:opacity-70"
            style={{ color: 'var(--app-text-muted)' }}
          >
            Отмена
          </button>
          <button
            form="item-form"
            type="submit"
            disabled={createItem.isPending}
            className="btn-primary flex items-center gap-2"
          >
            {createItem.isPending ? (
              <>
                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Сохранение...
              </>
            ) : (
              'Создать блюдо'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
