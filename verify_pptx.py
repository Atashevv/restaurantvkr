from pptx import Presentation

prs = Presentation(r'C:\Users\1\OneDrive\Рабочий стол\restaurantvkr\VKR_Presentation.pptx')

print(f"Total slides: {len(prs.slides)}")
print()

for si, slide in enumerate(prs.slides):
    print(f"=== Slide {si+1} (layout: {slide.slide_layout.name}) ===")
    for shape in slide.shapes:
        if shape.has_text_frame:
            texts = [p.text for p in shape.text_frame.paragraphs if p.text.strip()]
            if texts:
                print(f"  [{shape.name}]:")
                for t in texts[:3]:
                    print(f"    > {t[:80]}...")  if len(t) > 80 else print(f"    > {t}")
                if len(texts) > 3:
                    print(f"    ... ({len(texts)} paragraphs total)")
        if shape.has_table:
            table = shape.table
            print(f"  [TABLE {table.rows.__len__()} x {len(table.columns)}]")
            for ri in range(min(2, len(table.rows))):
                row_text = " | ".join([table.cell(ri, ci).text for ci in range(len(table.columns))])
                print(f"    Row {ri}: {row_text}")
    print()
