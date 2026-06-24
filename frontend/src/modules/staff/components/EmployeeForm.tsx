import { useState } from 'react';
import { useRoles, useStaffMutations } from '../hooks/useStaff';
import type { Employee, Role } from '../../../types/staff';

interface EmployeeFormProps {
  employee?: Partial<Employee>;
  onClose: () => void;
}

interface FormErrors {
  first_name?: string;
  last_name?: string;
  role?: string;
  hourly_rate?: string;
  login?: string;
}

export default function EmployeeForm({ employee, onClose }: EmployeeFormProps) {
  const { data: roles = [] } = useRoles();
  const { createEmployee, updateEmployee } = useStaffMutations();
  const isEdit = !!employee?.id;

  const [formData, setFormData] = useState({
    first_name: employee?.first_name ?? '',
    last_name: employee?.last_name ?? '',
    phone: employee?.phone ?? '',
    role: employee?.role ?? '',
    hourly_rate: employee?.hourly_rate !== undefined ? String(employee.hourly_rate) : '',
    is_active: employee?.is_active !== false,
    login: '',
    password: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState('');
  const [createdCredentials, setCreatedCredentials] = useState<{ login: string; password: string } | null>(null);

  const validate = (): boolean => {
    const errs: FormErrors = {};
    if (!formData.first_name.trim()) errs.first_name = 'Обязательное поле';
    if (!formData.last_name.trim()) errs.last_name = 'Обязательное поле';
    if (!formData.role) errs.role = 'Выберите роль';
    if (!formData.hourly_rate || isNaN(Number(formData.hourly_rate)) || Number(formData.hourly_rate) <= 0) {
      errs.hourly_rate = 'Укажите корректную ставку';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    const payload: Record<string, unknown> = {
      first_name: formData.first_name,
      last_name: formData.last_name,
      phone: formData.phone,
      role: formData.role,
      hourly_rate: Number(formData.hourly_rate),
      is_active: formData.is_active,
    };

    // Передаём логин/пароль для создания аккаунта
    if (formData.login.trim()) {
      payload.login = formData.login.trim();
    }
    if (formData.password.trim()) {
      payload.password = formData.password.trim();
    }

    const onError = (err: any) => {
      const detail = err?.response?.data;
      if (typeof detail === 'object') {
        setServerError(Object.values(detail).flat().join(' '));
      } else {
        setServerError('Ошибка сохранения. Попробуйте снова.');
      }
    };

    if (isEdit && employee?.id) {
      updateEmployee.mutate(
        { id: employee.id, data: payload },
        { onSuccess: onClose, onError }
      );
    } else {
      const login = formData.login.trim() || `${formData.first_name.toLowerCase()}_${formData.last_name.toLowerCase()}`;
      const password = formData.password.trim() || '123456';

      createEmployee.mutate(payload, {
        onSuccess: () => {
          setCreatedCredentials({ login, password });
        },
        onError,
      });
    }
  };

  const field = (
    label: string,
    key: keyof typeof formData,
    type = 'text',
    placeholder = ''
  ) => (
    <div>
      <label className="block text-sm font-medium text-neutral-400 mb-1">{label}</label>
      <input
        type={type}
        value={String(formData[key])}
        onChange={(e) => {
          setFormData({ ...formData, [key]: e.target.value });
          if (errors[key as keyof FormErrors]) setErrors({ ...errors, [key]: undefined });
        }}
        placeholder={placeholder}
        className={`w-full bg-neutral-700 border rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all ${
          errors[key as keyof FormErrors] ? 'border-red-500' : 'border-neutral-600'
        }`}
      />
      {errors[key as keyof FormErrors] && (
        <p className="text-red-400 text-xs mt-1">{errors[key as keyof FormErrors]}</p>
      )}
    </div>
  );

  const isPending = createEmployee.isPending || updateEmployee.isPending;

  // Показываем данные аккаунта после создания
  if (createdCredentials) {
    return (
      <div className="space-y-5">
        <div className="text-center">
          <div className="text-4xl mb-3">✅</div>
          <h3 className="text-lg font-bold text-white">Сотрудник создан!</h3>
          <p className="text-neutral-400 text-sm mt-1">Передайте данные для входа сотруднику</p>
        </div>

        <div className="bg-teal-500/10 border border-teal-500/20 rounded-xl p-4 space-y-3">
          <div>
            <span className="text-xs text-neutral-500 uppercase tracking-wider font-bold">Логин</span>
            <div className="text-white font-mono text-lg font-bold mt-1 select-all">
              {createdCredentials.login}
            </div>
          </div>
          <div>
            <span className="text-xs text-neutral-500 uppercase tracking-wider font-bold">Пароль</span>
            <div className="text-white font-mono text-lg font-bold mt-1 select-all">
              {createdCredentials.password}
            </div>
          </div>
        </div>

        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
          <p className="text-amber-400 text-xs">
            ⚠️ Сохраните или передайте эти данные сотруднику. Пароль рекомендуется сменить при первом входе.
          </p>
        </div>

        <button
          onClick={onClose}
          className="w-full bg-teal-600 hover:bg-teal-500 text-white font-semibold py-3 rounded-xl transition-all"
        >
          Готово
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {serverError && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {field('Имя', 'first_name', 'text', 'Иван')}
        {field('Фамилия', 'last_name', 'text', 'Петров')}
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-400 mb-1">Роль</label>
        <select
          value={formData.role}
          onChange={(e) => {
            setFormData({ ...formData, role: e.target.value });
            setErrors({ ...errors, role: undefined });
          }}
          className={`w-full bg-neutral-700 border rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all ${
            errors.role ? 'border-red-500' : 'border-neutral-600'
          }`}
        >
          <option value="" disabled>Выберите роль</option>
          {roles.map((role: Role) => (
            <option key={role.id} value={role.id}>{role.display_name || role.name}</option>
          ))}
        </select>
        {errors.role && <p className="text-red-400 text-xs mt-1">{errors.role}</p>}
      </div>

      {field('Телефон', 'phone', 'text', '+7 (999) 000-00-00')}
      {field('Ставка (₽/час)', 'hourly_rate', 'number', '200')}

      {/* Учётные данные */}
      <div className="border-t border-neutral-700 pt-4 mt-2">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">🔑</span>
          <span className="text-sm font-bold text-neutral-300">
            {isEdit ? 'Сменить учётные данные' : 'Учётные данные для входа'}
          </span>
        </div>
        {!isEdit && (
          <p className="text-neutral-500 text-xs mb-3">
            Если не заполнить — логин создастся из имени, пароль = 123456
          </p>
        )}
        <div className="grid grid-cols-2 gap-4">
          {field('Логин', 'login', 'text', 'ivan_petrov')}
          {field('Пароль', 'password', 'password', '••••••')}
        </div>
      </div>

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          role="switch"
          aria-checked={formData.is_active}
          onClick={() => setFormData({ ...formData, is_active: !formData.is_active })}
          className={`relative w-11 h-6 rounded-full transition-colors ${formData.is_active ? 'bg-teal-500' : 'bg-neutral-600'}`}
        >
          <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${formData.is_active ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
        <label className="text-sm font-medium text-neutral-300 select-none">
          {formData.is_active ? 'Сотрудник активен' : 'Сотрудник неактивен'}
        </label>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 bg-neutral-700 hover:bg-neutral-600 text-white font-semibold py-3 rounded-xl transition-colors"
        >
          Отмена
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="flex-1 bg-teal-600 hover:bg-teal-500 text-white font-semibold py-3 rounded-xl transition-all shadow-lg hover:shadow-teal-500/20 disabled:opacity-50"
        >
          {isPending ? 'Сохранение…' : isEdit ? 'Обновить' : 'Создать'}
        </button>
      </div>
    </form>
  );
}
