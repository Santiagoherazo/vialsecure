#!/usr/bin/env python3
"""Genera los íconos de cámara del mapa (PNG @1x/@2x/@3x). Uso: python3 scripts/make-map-icons.py"""
from PIL import Image, ImageDraw, ImageFilter
import os

LOGICAL = 44          # tamaño lógico del ícono (dp), incluye margen para la sombra
SS = 8                # supersampling para bordes suaves
COLORS = {
    'cam-official': (217, 119, 6),     # ámbar: punto oficial
    'cam-community': (37, 99, 235),    # azul: confirmado por conductores
    'cam-pending': (100, 116, 139),    # gris azulado: pendiente de confirmar
}

def render(color, px):
    s = px * SS
    u = s / LOGICAL                       # píxeles por dp
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    c = s / 2

    # sombra suave
    sh = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([c - 17 * u, c - 15 * u, c + 17 * u, c + 19 * u], fill=(11, 18, 32, 90))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(2.2 * u)))

    d = ImageDraw.Draw(img)
    d.ellipse([c - 17 * u, c - 17 * u, c + 17 * u, c + 17 * u], fill=(255, 255, 255, 255))   # aro blanco
    d.ellipse([c - 14.2 * u, c - 14.2 * u, c + 14.2 * u, c + 14.2 * u], fill=color + (255,))  # círculo de color

    # cámara (en blanco)
    w, h = 17 * u, 11.5 * u
    x0, y0 = c - w / 2, c - h / 2 + 1.2 * u
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=2.6 * u, fill=(255, 255, 255, 255))
    d.rounded_rectangle([c - 6.5 * u, y0 - 2.4 * u, c - 0.5 * u, y0 + 1.2 * u], radius=1.2 * u, fill=(255, 255, 255, 255))  # visor
    lc = (c, y0 + h / 2)
    d.ellipse([lc[0] - 4.4 * u, lc[1] - 4.4 * u, lc[0] + 4.4 * u, lc[1] + 4.4 * u], fill=color + (255,))                   # lente
    d.ellipse([lc[0] - 2.7 * u, lc[1] - 2.7 * u, lc[0] + 2.7 * u, lc[1] + 2.7 * u], fill=(255, 255, 255, 255))
    d.ellipse([lc[0] - 1.3 * u, lc[1] - 1.3 * u, lc[0] + 1.3 * u, lc[1] + 1.3 * u], fill=color + (255,))
    d.ellipse([x0 + w - 4.2 * u, y0 + 1.5 * u, x0 + w - 2.4 * u, y0 + 3.3 * u], fill=color + (255,))                       # flash

    return img.resize((px, px), Image.LANCZOS)

out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'map')
os.makedirs(out, exist_ok=True)
for name, color in COLORS.items():
    for scale, suffix in ((1, ''), (2, '@2x'), (3, '@3x')):
        render(color, LOGICAL * scale).save(os.path.join(out, f'{name}{suffix}.png'))
print('íconos generados en', os.path.abspath(out))
