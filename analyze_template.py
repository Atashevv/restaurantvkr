from pptx import Presentation
from pptx.util import Inches, Pt, Emu

prs = Presentation(r'C:\Users\1\OneDrive\Рабочий стол\Shablon_prezentatsii_VKR.pptx')

print(f'Slide Width: {prs.slide_width} ({Emu(prs.slide_width).inches:.2f} in)')
print(f'Slide Height: {prs.slide_height} ({Emu(prs.slide_height).inches:.2f} in)')
print(f'Number of slides: {len(prs.slides)}')
print()

print('=== Slide Layouts ===')
for i, layout in enumerate(prs.slide_layouts):
    print(f'Layout {i}: "{layout.name}"')
    for ph in layout.placeholders:
        print(f'  PH idx={ph.placeholder_format.idx}: "{ph.name}" type={ph.placeholder_format.type}')
print()

for si, slide in enumerate(prs.slides):
    print(f'=== Slide {si+1} (layout: "{slide.slide_layout.name}") ===')
    for shape in slide.shapes:
        print(f'  Shape: name="{shape.name}", type={shape.shape_type}')
        print(f'    pos=({shape.left},{shape.top}), size=({shape.width},{shape.height})')
        if hasattr(shape, 'placeholder_format') and shape.placeholder_format:
            print(f'    placeholder_idx={shape.placeholder_format.idx}')
        if shape.has_text_frame:
            for pi, para in enumerate(shape.text_frame.paragraphs):
                text = para.text
                if text.strip():
                    print(f'    Para[{pi}]: "{text}"')
                    for r in para.runs:
                        f = r.font
                        c = None
                        try:
                            c = f.color.rgb
                        except:
                            pass
                        print(f'      Run: "{r.text}" bold={f.bold} italic={f.italic} size={f.size} color={c} name={f.name}')
        if hasattr(shape, 'image'):
            try:
                print(f'    IMAGE: {shape.image.content_type}, size={len(shape.image.blob)} bytes')
            except:
                print(f'    IMAGE (could not read)')
    print()
