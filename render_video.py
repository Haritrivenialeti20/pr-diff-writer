from pathlib import Path
import textwrap
import wave
from PIL import Image, ImageDraw, ImageFont

ROOT = Path('/home/ubuntu/pr-diff-writer')
OUT = ROOT / 'video_frames'
OUT.mkdir(exist_ok=True)
W, H = 1280, 720
BG, CARD, INK, MUTED, ACCENT, GREEN = '#f4f0e8', '#fffdf8', '#1f1d1a', '#81786d', '#d95b3f', '#31735f'
try:
    title = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 44)
    body = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 28)
    mono = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 22)
    mono_bold = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf', 22)
except OSError:
    title = body = mono = mono_bold = ImageFont.load_default()

def wrap(draw, text, x, y, font, fill, width=44, step=7):
    for para in text.split('\n'):
        lines = textwrap.wrap(para, width=width) or ['']
        for line in lines:
            draw.text((x, y), line, font=font, fill=fill)
            y += getattr(font, 'size', 20) + step
        y += 8

def frame(num, heading, sub, label1, text1, label2, text2):
    im = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(im)
    d.text((48, 32), heading, font=title, fill=INK)
    d.text((49, 98), sub, font=body, fill=MUTED)
    d.text((1110, 45), f'{num}/6', font=mono, fill=ACCENT)
    d.rounded_rectangle((48, 178, 612, 650), radius=18, fill=CARD, outline='#d9d1c4', width=2)
    d.rounded_rectangle((668, 178, 1232, 650), radius=18, fill=CARD, outline='#d9d1c4', width=2)
    d.text((78, 210), label1, font=mono_bold, fill=ACCENT)
    d.text((698, 210), label2, font=mono_bold, fill=GREEN)
    wrap(d, text1, 78, 267, mono, INK)
    wrap(d, text2, 698, 267, mono, INK)
    return im

slides = [
    ('PR Diff Writer', 'A specific product for a real developer frustration', 'THE PROBLEM', 'I kept writing PR descriptions as “fixed stuff.”\n\nMy team lead sent them back for missing\ncontext. The fix: paste the diff, get the story.', 'THE PROMISE', 'What changed?\nWhy does it matter?\nWhat should I review?\n\nOne focused workflow.'),
    ('Live Demo', 'Paste a diff and get copy-ready Markdown', '01 / INPUT', 'Load sample\n\nA realistic React diff with a saving state\nlands in the editor.\n\nCharacter count keeps scope visible.', '02 / OUTPUT', 'Write my PR\n\nSummary · Why · Review notes · Testing\n\nThe result is ready to copy into GitHub.'),
    ('Backend AI Boundary', 'The AI feature stays on the server', 'BROWSER', 'fetch(“/api/generate”)\n\nNo provider URL.\nNo API key.\nNo AI endpoint in frontend files.', 'SERVER', 'process.env.OPENROUTER_API_KEY\n\nOpenRouter Chat Completions\nModel: openai/gpt-4o-mini\n\nErrors become safe responses.'),
    ('One Product Decision', 'The prompt protects reviewer trust', 'PROMPT RULE', 'Return exactly four headings:\n\nSummary\nWhy\nReview notes\nTesting', 'ANTI-HALLUCINATION', 'Mention concrete diff evidence.\n\nNever invent tests, metrics,\nor requirements not supported\nby the diff.'),
    ('What I Excluded', 'Small scope means a clearer first version', 'NOT IN V1', 'Accounts\nSaved history\nGitHub OAuth\nAutomatic PR creation\nTeam collaboration', 'WHY', 'Those features add permissions\nand persistence before the core\nvalue is proven. Copy-first is\nenough for this personal problem.'),
    ('Cost + Verification', 'The economics and quality checks are documented', 'MONTHLY MODEL TOTAL', '600 / 1M × $0.15 = $0.000090\n400 / 1M × $0.60 = $0.000240\n\n$0.000330 × 300 calls\n= $0.099 ≈ $0.10 / month', 'CHECKS', 'npm test passed\n\nValidation · health · frontend hosting\nDemo generation · error handling\n\nLive demo runs in demo mode;\nproduction supplies the backend key.'),
]
with wave.open(str(ROOT / 'video_narration.wav'), 'rb') as wav:
    seconds = wav.getnframes() / wav.getframerate()
per = max(8, seconds / len(slides))
for i, data in enumerate(slides, 1):
    frame(i, *data).save(OUT / f'slide_{i:02d}.png')
(OUT / 'duration.txt').write_text(f'{per:.3f}\n')
print(f'{seconds:.2f}s narration; {per:.2f}s per frame')
