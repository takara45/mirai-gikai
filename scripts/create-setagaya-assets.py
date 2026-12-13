"""Generate independent Setagaya branding assets for the fork."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "web" / "public"
FONT = "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"
ORANGE = "#ea580c"
DARK = "#7c2d12"
PALE = "#fff7ed"


def font(size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT, size)


def mark(size: int) -> Image.Image:
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=size // 4, fill=ORANGE)
    s = size / 128
    def box(coords):
        return tuple(round(v * s) for v in coords)
    draw.polygon([box((34, 25))[:2], box((77, 25))[:2], box((94, 42))[:2], box((94, 102))[:2], box((34, 102))[:2]], fill=PALE)
    draw.line([box((77, 25))[:2], box((77, 42))[:2], box((94, 42))[:2]], fill="#fdba74", width=max(2, round(5 * s)))
    for y, x2 in [(56, 81), (68, 81), (80, 70)]:
        draw.line([box((47, y))[:2], box((x2, y))[:2]], fill=DARK, width=max(2, round(6 * s)))
    draw.ellipse(box((73, 73, 111, 111)), fill=DARK)
    draw.line([box((83, 92))[:2], box((89, 98))[:2], box((101, 85))[:2]], fill="white", width=max(2, round(6 * s)), joint="curve")
    return image


def brand_canvas(width: int, height: int, headline: int) -> Image.Image:
    image = Image.new("RGB", (width, height), PALE)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((0, 0, width - 1, height - 1), radius=0, fill=PALE)
    draw.ellipse((width - 450, -260, width + 220, 430), fill="#ffedd5")
    draw.ellipse((width - 170, height - 120, width + 140, height + 190), fill="#fdba74")
    draw.rounded_rectangle((68, 58, 78, height - 58), radius=5, fill=ORANGE)
    icon_size = 155 if width == 1200 else 125
    image.paste(mark(icon_size), (118, (height - icon_size) // 2), mark(icon_size))
    x = 320 if width == 1200 else 295
    y = 180 if width == 1200 else 145
    draw.text((x, y), "世田谷議会", font=font(headline), fill=DARK)
    draw.text((x, y + headline + 12), "まるわかり", font=font(headline), fill=DARK)
    draw.text((x, y + headline * 2 + 50), "世田谷区議会の議案をわかりやすく", font=font(26 if width == 1200 else 25), fill="#9a3412")
    draw.text((x, height - 84), "非公式 / INDEPENDENT PROJECT", font=font(20), fill="#9a3412")
    return image


def main() -> None:
    icon = mark(512)
    pwa = PUBLIC / "icons" / "pwa"
    for name, size in [
        ("icon_android_192.png", 192),
        ("icon_android_512.png", 512),
        ("icon_ios.png", 180),
        ("icon_staging_192.png", 192),
        ("icon_staging_ios.png", 180),
        ("icon_dev_192_v3.png", 192),
    ]:
        icon.resize((size, size), Image.Resampling.LANCZOS).save(pwa / name)
    icon.resize((64, 64), Image.Resampling.LANCZOS).save(PUBLIC / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (64, 64)])
    icon.save(ROOT / "packages" / "shared" / "src" / "og" / "ogp-logo.png")
    brand_canvas(1200, 630, 56).save(PUBLIC / "ogp.jpg", quality=92, subsampling=0)
    brand_canvas(1600, 500, 46).save(PUBLIC / "img" / "archive-hero-7f3d06.png")
    brand_canvas(1600, 500, 46).save(PUBLIC / "img" / "hero_background.png")


if __name__ == "__main__":
    main()
