from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
import copy

# Open template
prs = Presentation(r'C:\Users\1\OneDrive\Рабочий стол\Shablon_prezentatsii_VKR.pptx')

# Get layouts
title_layout = prs.slide_layouts[0]  # Title slide (idx 0 = TITLE, idx 1 = SUBTITLE)
content_layout = prs.slide_layouts[1]  # Content slide (idx 1 = SUBTITLE as title area, idx 13 = BODY)

# ============================================================
# Helper functions
# ============================================================

def clear_placeholder(ph):
    """Clear all text from placeholder"""
    for para in ph.text_frame.paragraphs:
        para.clear()

def set_text_in_placeholder(ph, text, font_size=18, bold=False, color=None, alignment=None):
    """Set simple text in a placeholder"""
    clear_placeholder(ph)
    para = ph.text_frame.paragraphs[0]
    run = para.add_run()
    run.text = text
    run.font.size = Pt(font_size)
    run.font.bold = bold
    if color:
        run.font.color.rgb = RGBColor(*color)
    if alignment:
        para.alignment = alignment

def add_para(text_frame, text, font_size=14, bold=False, color=None, space_before=0, space_after=0, alignment=None, level=0):
    """Add a paragraph to text frame"""
    para = text_frame.add_paragraph()
    para.level = level
    run = para.add_run()
    run.text = text
    run.font.size = Pt(font_size)
    run.font.bold = bold
    if color:
        run.font.color.rgb = RGBColor(*color)
    if space_before:
        para.space_before = Pt(space_before)
    if space_after:
        para.space_after = Pt(space_after)
    if alignment:
        para.alignment = alignment
    return para

def add_multi_run_para(text_frame, runs_data, space_before=0, space_after=0, alignment=None, level=0):
    """Add paragraph with multiple styled runs. runs_data = [(text, size, bold, color), ...]"""
    para = text_frame.add_paragraph()
    para.level = level
    if space_before:
        para.space_before = Pt(space_before)
    if space_after:
        para.space_after = Pt(space_after)
    if alignment:
        para.alignment = alignment
    for text, size, bold, color in runs_data:
        run = para.add_run()
        run.text = text
        run.font.size = Pt(size)
        run.font.bold = bold
        if color:
            run.font.color.rgb = RGBColor(*color)
    return para

# Colors
DARK_BLUE = (0, 51, 102)
TEAL = (0, 128, 128)
BLACK = (0, 0, 0)
GRAY = (80, 80, 80)
WHITE = (255, 255, 255)
GREEN = (0, 128, 0)
RED = (192, 0, 0)
ORANGE = (200, 120, 0)

# ============================================================
# Remove existing slides (keep only layouts)
# ============================================================
import copy
from lxml import etree

xml_slides = prs.slides._sldIdLst
slide_ids = list(xml_slides)
for sldId in slide_ids:
    rId = sldId.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
    if rId is None:
        rId = sldId.attrib.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
    if rId:
        try:
            prs.part.drop_rel(rId)
        except KeyError:
            pass
    xml_slides.remove(sldId)

# ============================================================
# SLIDE 1: Title
# ============================================================
slide1 = prs.slides.add_slide(title_layout)
title_ph = slide1.placeholders[0]
subtitle_ph = slide1.placeholders[1]

set_text_in_placeholder(title_ph,
    "Разработка веб-системы автоматизации управления рестораном",
    font_size=28, bold=True, color=DARK_BLUE, alignment=PP_ALIGN.CENTER)

clear_placeholder(subtitle_ph)
tf = subtitle_ph.text_frame
p = tf.paragraphs[0]
run = p.add_run()
run.text = "Система «RESTOSYSTEM»"
run.font.size = Pt(20)
run.font.bold = True
run.font.color.rgb = RGBColor(*TEAL)
p.alignment = PP_ALIGN.CENTER

add_para(tf, "", font_size=8)

add_para(tf, "Выполнил: Аташев", font_size=16, color=GRAY, alignment=PP_ALIGN.CENTER)

add_para(tf, "2026", font_size=14, color=GRAY, alignment=PP_ALIGN.CENTER)

# ============================================================
# SLIDE 2: Цель работы
# ============================================================
slide2 = prs.slides.add_slide(content_layout)

# Title area (placeholder idx=1, which is SUBTITLE in this layout)
title_ph = slide2.placeholders[1]
set_text_in_placeholder(title_ph, "Цель и задачи работы", font_size=24, bold=True, color=DARK_BLUE)

# Body area (placeholder idx=13)
body_ph = slide2.placeholders[13]
clear_placeholder(body_ph)
tf = body_ph.text_frame
tf.word_wrap = True

p = tf.paragraphs[0]
run = p.add_run()
run.text = "Цель:"
run.font.size = Pt(16)
run.font.bold = True
run.font.color.rgb = RGBColor(*DARK_BLUE)

add_para(tf,
    "Разработать комплексную веб-систему автоматизации ресторанного бизнеса, "
    "объединяющую управление заказами, кухней, персоналом, финансами и аналитикой "
    "в едином интерфейсе.",
    font_size=14, color=BLACK, space_before=4, space_after=12)

add_para(tf, "Задачи:", font_size=16, bold=True, color=DARK_BLUE, space_before=8, space_after=4)

tasks = [
    "Автоматизировать процессы приёма и обработки заказов (POS-терминал)",
    "Обеспечить мгновенную связь между залом и кухней через WebSocket",
    "Реализовать ролевую модель доступа (RBAC) — 5 ролей: admin, manager, waiter, cashier, cook",
    "Разработать модули финансового учёта (P&L) и бизнес-аналитики (ABC-анализ)",
    "Обеспечить безопасность: JWT в HttpOnly cookies, UUID-ключи, SSL",
    "Контейнеризировать систему (Docker Compose — 6 контейнеров)",
]
for task in tasks:
    add_para(tf, "• " + task, font_size=13, color=BLACK, space_before=2, space_after=2)

# ============================================================
# SLIDE 3: Преимущества перед конкурентами
# ============================================================
slide3 = prs.slides.add_slide(content_layout)
title_ph = slide3.placeholders[1]
set_text_in_placeholder(title_ph, "Преимущества перед конкурентами", font_size=24, bold=True, color=DARK_BLUE)

body_ph = slide3.placeholders[13]
clear_placeholder(body_ph)
tf = body_ph.text_frame
tf.word_wrap = True

# Table header
p = tf.paragraphs[0]
run = p.add_run()
run.text = "Сравнение с существующими решениями на рынке:"
run.font.size = Pt(14)
run.font.bold = True
run.font.color.rgb = RGBColor(*DARK_BLUE)

# Create actual table
from pptx.util import Cm
rows, cols = 7, 5
left = Cm(1.5)
top = Cm(3.5)
width = Cm(31)
height = Cm(12)
table_shape = slide3.shapes.add_table(rows, cols, left, top, width, height)
table = table_shape.table

# Column widths
table.columns[0].width = Cm(5.5)
table.columns[1].width = Cm(5.5)
table.columns[2].width = Cm(5.5)
table.columns[3].width = Cm(5.5)
table.columns[4].width = Cm(9.0)

# Headers
headers = ["Критерий", "iiko", "R-Keeper", "Poster", "RESTOSYSTEM"]
for ci, h in enumerate(headers):
    cell = table.cell(0, ci)
    cell.text = h
    for p in cell.text_frame.paragraphs:
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = RGBColor(255, 255, 255)
        p.alignment = PP_ALIGN.CENTER
    cell.fill.solid()
    cell.fill.fore_color.rgb = RGBColor(0, 51, 102)

# Data
data = [
    ["Стоимость", "от 5 000 ₽/мес", "от 3 000 ₽/мес", "от 1 290 ₽/мес", "Бесплатно (свой хостинг)"],
    ["Открытый код", "Нет", "Нет", "Нет", "Да — полная кастомизация"],
    ["Real-time кухня", "Допмодуль", "Ограничено", "Нет", "WebSocket из коробки"],
    ["ABC-анализ", "Да", "Базовый", "Нет", "Полный (A/B/C + графики)"],
    ["PWA / Offline", "Нет", "Нет", "Частично", "PWA + UUID offline"],
    ["Зависимость от вендора", "Высокая", "Высокая", "Средняя", "Нет — свой сервер"],
]

for ri, row in enumerate(data):
    for ci, val in enumerate(row):
        cell = table.cell(ri + 1, ci)
        cell.text = val
        for p in cell.text_frame.paragraphs:
            p.font.size = Pt(10)
            p.alignment = PP_ALIGN.CENTER
            if ci == 4:  # RESTOSYSTEM column
                p.font.bold = True
                p.font.color.rgb = RGBColor(0, 128, 0)
            elif ci > 0:
                if val in ["Нет", "Высокая"]:
                    p.font.color.rgb = RGBColor(192, 0, 0)
                elif val in ["Да"]:
                    p.font.color.rgb = RGBColor(0, 128, 0)
                elif val in ["Частично", "Ограничено", "Базовый", "Допмодуль", "Средняя"]:
                    p.font.color.rgb = RGBColor(200, 140, 0)
        # Alternate row background
        if ri % 2 == 0:
            cell.fill.solid()
            cell.fill.fore_color.rgb = RGBColor(230, 240, 250)

# ============================================================
# SLIDE 4: Архитектура системы
# ============================================================
slide4 = prs.slides.add_slide(content_layout)
title_ph = slide4.placeholders[1]
set_text_in_placeholder(title_ph, "Архитектура системы", font_size=24, bold=True, color=DARK_BLUE)

body_ph = slide4.placeholders[13]
clear_placeholder(body_ph)
tf = body_ph.text_frame
tf.word_wrap = True

p = tf.paragraphs[0]
run = p.add_run()
run.text = "Клиент-серверная архитектура с микросервисной контейнеризацией"
run.font.size = Pt(14)
run.font.bold = True
run.font.color.rgb = RGBColor(*DARK_BLUE)

add_para(tf, "", font_size=6)

# Architecture blocks
blocks = [
    ("Frontend (React + TypeScript + Vite)", 
     "SPA-приложение с модульной структурой. Zustand — состояние, TanStack Query — серверный кэш, Recharts — графики."),
    ("API Gateway (Nginx)", 
     "Reverse proxy, SSL-терминация, gzip-сжатие, раздача статики."),
    ("Backend (Django REST Framework + Daphne)", 
     "REST API (/api/v1/) с JWT-аутентификацией. WebSocket (Django Channels) для real-time кухни."),
    ("База данных (PostgreSQL 15+)", 
     "UUID первичные ключи. Мягкое удаление (is_active). Снапшот цены при создании заказа."),
    ("Redis 7+", 
     "Брокер Celery, кэш, Channels Layer для WebSocket."),
    ("Celery + Beat", 
     "Фоновые задачи: ежедневная генерация SalesReport, агрегации аналитики."),
]

for name, desc in blocks:
    add_multi_run_para(tf, [
        ("▪ ", 12, False, TEAL),
        (name, 13, True, DARK_BLUE),
    ], space_before=6, space_after=1)
    add_para(tf, "   " + desc, font_size=11, color=GRAY, space_before=0, space_after=2)

add_para(tf, "", font_size=4)
add_para(tf, "Docker Compose: 6 контейнеров (db, redis, backend, celery, celery-beat, frontend)", 
         font_size=12, bold=True, color=TEAL, space_before=6)

# ============================================================
# SLIDE 5: Модули системы
# ============================================================
slide5 = prs.slides.add_slide(content_layout)
title_ph = slide5.placeholders[1]
set_text_in_placeholder(title_ph, "Модули системы", font_size=24, bold=True, color=DARK_BLUE)

body_ph = slide5.placeholders[13]
clear_placeholder(body_ph)
tf = body_ph.text_frame
tf.word_wrap = True

modules = [
    ("POS-касса (/pos)", 
     "Карта столов с цветовой индикацией, формирование заказов, оплата (наличные / карта / QR-код), split bill. Адаптивный интерфейс."),
    ("Кухонный экран (/kitchen)", 
     "Kanban-доска: Ожидают → Готовятся → На раздаче. Real-time через WebSocket. Доступ: admin, manager, cook."),
    ("Меню (/menu)", 
     "Категории, блюда, модификаторы (размер, соус), фото, себестоимость. CRUD с фильтрацией."),
    ("Персонал (/staff)", 
     "5 ролей (RBAC), CRUD сотрудников, учёт смен (открыть/закрыть), KPI: заказы, средний чек, чаевые."),
    ("Финансы (/finance)", 
     "Финансовая сводка, история платежей, расходы, P&L отчёт (доходы − расходы = прибыль), зарплаты."),
    ("Аналитика (/analytics)", 
     "ABC-анализ меню, динамика продаж (день/неделя/месяц), тепловая карта по часам, топ блюд, KPI персонала."),
]

p = tf.paragraphs[0]
run = p.add_run()
run.text = "Система включает 5 бизнес-модулей + модуль аутентификации:"
run.font.size = Pt(13)
run.font.bold = True
run.font.color.rgb = RGBColor(*DARK_BLUE)

for name, desc in modules:
    add_multi_run_para(tf, [
        ("▪ ", 12, False, TEAL),
        (name, 12, True, DARK_BLUE),
    ], space_before=6, space_after=1)
    add_para(tf, "   " + desc, font_size=10, color=GRAY, space_before=0, space_after=2)

# ============================================================
# SLIDE 6: Жизненный цикл заказа
# ============================================================
slide6 = prs.slides.add_slide(content_layout)
title_ph = slide6.placeholders[1]
set_text_in_placeholder(title_ph, "Жизненный цикл заказа", font_size=24, bold=True, color=DARK_BLUE)

body_ph = slide6.placeholders[13]
clear_placeholder(body_ph)
tf = body_ph.text_frame
tf.word_wrap = True

p = tf.paragraphs[0]
run = p.add_run()
run.text = "Бизнес-процесс: от официанта до оплаты"
run.font.size = Pt(14)
run.font.bold = True
run.font.color.rgb = RGBColor(*DARK_BLUE)

add_para(tf, "", font_size=6)

steps = [
    ("1.", "Официант выбирает стол на карте столов"),
    ("2.", "Добавляет блюда из меню в заказ"),
    ("3.", "Отправляет заказ на кухню (мгновенно через WebSocket)"),
    ("4.", "Повар принимает заказ, переводит статус: «В работу» → «Готово»"),
    ("5.", "Официант получает уведомление, подаёт блюдо гостю"),
    ("6.", "Кассир/Официант проводит оплату (наличные / карта / QR)"),
]

for num, step in steps:
    add_multi_run_para(tf, [
        (num + " ", 13, True, TEAL),
        (step, 13, False, BLACK),
    ], space_before=4, space_after=4)

add_para(tf, "", font_size=8)

add_para(tf, "Статусная машина заказа:", font_size=13, bold=True, color=DARK_BLUE, space_before=8)
add_para(tf, "Новый  →  Готовится  →  Готов  →  Оплачен  |  Отменён", 
         font_size=13, bold=True, color=TEAL, space_before=4, alignment=PP_ALIGN.CENTER)

add_para(tf, "", font_size=6)

add_para(tf, "Статусная машина позиции:", font_size=13, bold=True, color=DARK_BLUE, space_before=4)
add_para(tf, "Ожидает  →  Готовится  →  Готово  →  Подано", 
         font_size=13, bold=True, color=TEAL, space_before=4, alignment=PP_ALIGN.CENTER)

# ============================================================
# SLIDE 7: Безопасность и технологический стек
# ============================================================
slide7 = prs.slides.add_slide(content_layout)
title_ph = slide7.placeholders[1]
set_text_in_placeholder(title_ph, "Безопасность и технологический стек", font_size=24, bold=True, color=DARK_BLUE)

body_ph = slide7.placeholders[13]
clear_placeholder(body_ph)
tf = body_ph.text_frame
tf.word_wrap = True

p = tf.paragraphs[0]
run = p.add_run()
run.text = "Безопасность:"
run.font.size = Pt(14)
run.font.bold = True
run.font.color.rgb = RGBColor(*DARK_BLUE)

security = [
    "JWT-токены в HttpOnly cookies — защита от XSS-атак",
    "UUID первичные ключи — невозможно перебрать идентификаторы",
    "Object-level permissions (RBAC) — ограничения на уровне записей",
    "SSL/TLS шифрование (Nginx) в production",
    "SameSite cookies — защита от CSRF",
    "Снапшот цены при создании заказа — целостность данных",
]
for s in security:
    add_para(tf, "✓  " + s, font_size=12, color=BLACK, space_before=2, space_after=2)

add_para(tf, "", font_size=6)
add_para(tf, "Технологический стек:", font_size=14, bold=True, color=DARK_BLUE, space_before=8)

stacks = [
    ("Backend: ", "Python 3.11, Django 4.2, DRF, Channels, Celery, Redis"),
    ("Frontend: ", "React 18, TypeScript, Vite, Zustand, TanStack Query, Recharts"),
    ("СУБД: ", "PostgreSQL 15+ (UUID ключи, мягкое удаление)"),
    ("DevOps: ", "Docker Compose (6 контейнеров), Nginx, GitHub Actions"),
]
for label, value in stacks:
    add_multi_run_para(tf, [
        (label, 12, True, TEAL),
        (value, 12, False, BLACK),
    ], space_before=3, space_after=3)

# ============================================================
# SLIDE 8: Результаты работы
# ============================================================
slide8 = prs.slides.add_slide(content_layout)
title_ph = slide8.placeholders[1]
set_text_in_placeholder(title_ph, "Результаты работы", font_size=24, bold=True, color=DARK_BLUE)

body_ph = slide8.placeholders[13]
clear_placeholder(body_ph)
tf = body_ph.text_frame
tf.word_wrap = True

p = tf.paragraphs[0]
run = p.add_run()
run.text = "Ключевые показатели реализации:"
run.font.size = Pt(14)
run.font.bold = True
run.font.color.rgb = RGBColor(*DARK_BLUE)

results = [
    ("5 бизнес-модулей: ", "Заказы (POS), Меню, Персонал, Финансы, Аналитика"),
    ("36+ REST API endpoints ", "с версионированием /api/v1/"),
    ("5 ролей доступа: ", "Admin, Manager, Waiter, Cashier, Cook"),
    ("6 Docker-контейнеров: ", "db, redis, backend, celery, celery-beat, frontend"),
    ("2 WebSocket-канала: ", "кухонный экран (/ws/kitchen/) + обновления заказов (/ws/orders/)"),
    ("Real-time обновления: ", "мгновенная доставка заказов на кухню через WebSocket"),
]

for label, value in results:
    add_multi_run_para(tf, [
        ("▪ ", 13, False, TEAL),
        (label, 13, True, DARK_BLUE),
        (value, 13, False, BLACK),
    ], space_before=6, space_after=4)

add_para(tf, "", font_size=8)

add_para(tf, "Заключение:", font_size=14, bold=True, color=DARK_BLUE, space_before=10)
add_para(tf, 
    "Система «RESTOSYSTEM» покрывает все ключевые процессы ресторанного бизнеса — "
    "от приёма заказов до бизнес-аналитики — и готова к масштабированию: "
    "PWA, мобильное приложение, десктоп-версия (Tauri).",
    font_size=13, color=BLACK, space_before=4, space_after=8)

add_para(tf, "Спасибо за внимание!", font_size=18, bold=True, color=TEAL, 
         space_before=12, alignment=PP_ALIGN.CENTER)

# ============================================================
# Save
# ============================================================
output_path = r'C:\Users\1\OneDrive\Рабочий стол\restaurantvkr\VKR_Presentation.pptx'
prs.save(output_path)
print(f"Presentation saved to: {output_path}")
print(f"Total slides: {len(prs.slides)}")
