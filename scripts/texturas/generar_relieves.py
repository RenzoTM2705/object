"""Genera los mapas de normales de cada material (relieves propios, sin terceros).

Cada mapa parte de una altura procedural periódica (se repite sin costuras) y
se convierte a normales en espacio tangente (convención OpenGL, verde arriba).
El visor los aplica con proyección triplanar, así que no dependen de las UV.

Uso (Blender incluye numpy y guarda WebP):
  E:\\Blender\\blender.exe -b --factory-startup --python scripts/texturas/generar_relieves.py -- <carpeta_salida>
"""
import os
import sys

import bpy
import numpy as np

SALIDA = sys.argv[sys.argv.index("--") + 1]
N = 512
# Se guarda a la mitad: con el zoom máximo un hilo de lona ocupa ~6 px en pantalla,
# así que 256 px por repetición sobran. Reducir promediando normales filtra bien.
N_SALIDA = 256
rng = np.random.default_rng(7)
u, v = np.meshgrid(np.arange(N) / N, np.arange(N) / N)


def ruido(frec_min, frec_max, aniso=(1.0, 1.0)):
    """Ruido periódico filtrado en frecuencia (banda entre frec_min y frec_max)."""
    f = np.fft.fftfreq(N) * N
    fx, fy = np.meshgrid(f * aniso[0], f * aniso[1])
    r = np.hypot(fx, fy)
    filtro = np.exp(-((r - (frec_min + frec_max) / 2) / ((frec_max - frec_min) / 2 + 1e-6)) ** 2)
    espectro = np.fft.fft2(rng.standard_normal((N, N))) * filtro
    h = np.real(np.fft.ifft2(espectro))
    return (h - h.min()) / (h.max() - h.min())


def tejido(hilos):
    """Tafetán: urdimbre y trama alternan por encima y por debajo."""
    a, b = u * hilos, v * hilos
    perfil_a = np.sqrt(np.clip(1 - (2 * (b % 1) - 1) ** 2, 0, 1))
    perfil_b = np.sqrt(np.clip(1 - (2 * (a % 1) - 1) ** 2, 0, 1))
    ola_a = 0.5 + 0.5 * np.cos(np.pi * (a + np.floor(b)))
    ola_b = 0.5 - 0.5 * np.cos(np.pi * (b + np.floor(a)))
    return np.maximum(perfil_a * (0.4 + 0.6 * ola_a), perfil_b * (0.4 + 0.6 * ola_b))


def malla(columnas, filas):
    """Malla técnica: celdas elípticas al tresbolillo."""
    x, y = u * columnas, v * filas
    fila = np.floor(y)
    x = x + 0.5 * (fila % 2)
    dx, dy = (x % 1) - 0.5, (y % 1) - 0.5
    d = np.hypot(dx / 0.36, dy / 0.3)
    hueco = np.clip((1 - d) / 0.25, 0, 1)
    return 1 - hueco ** 0.7


def grano(puntos):
    """Grano de cuero: celdas de Voronoi periódicas con bordes hundidos."""
    p = rng.random((puntos, 2))
    d1 = np.full((N, N), 9.0)
    d2 = np.full((N, N), 9.0)
    for ox in (-1, 0, 1):
        for oy in (-1, 0, 1):
            for px, py in p:
                d = np.hypot(u - px - ox, v - py - oy)
                d2 = np.minimum(d2, np.maximum(d1, d))
                d1 = np.minimum(d1, d)
    borde = d2 - d1
    return np.clip(borde * puntos ** 0.5 * 2.2, 0, 1) ** 0.5


def sarga(costillas):
    """Cordón: costillas diagonales de una sarga."""
    t = (u + v) * costillas
    return 0.5 + 0.5 * np.sin(2 * np.pi * t)


def a_normales(h, fuerza):
    dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5 * N * fuerza / 64
    dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5 * N * fuerza / 64
    n = np.stack([-dx, dy, np.ones_like(h)], axis=-1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


def reducir(normales):
    """Promedia bloques de normales (en [-1, 1]) y las vuelve a normalizar."""
    k = N // N_SALIDA
    n = normales * 2 - 1
    n = n.reshape(N_SALIDA, k, N_SALIDA, k, 3).mean(axis=(1, 3))
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


def guardar(nombre, normales):
    normales = reducir(normales)
    img = bpy.data.images.new(nombre, N_SALIDA, N_SALIDA, alpha=False, float_buffer=False)
    img.colorspace_settings.name = "Non-Color"
    rgba = np.concatenate([normales, np.ones((N_SALIDA, N_SALIDA, 1))], axis=-1)
    # Blender guarda la fila 0 abajo; la altura ya es periódica, solo importa la orientación de v.
    img.pixels.foreach_set(rgba.astype(np.float32).ravel())
    img.filepath_raw = os.path.join(SALIDA, f"{nombre}.webp")
    img.file_format = "WEBP"
    escena = bpy.context.scene
    escena.render.image_settings.file_format = "WEBP"
    escena.render.image_settings.quality = 85
    img.save_render(img.filepath_raw, scene=escena)
    print("RELIEVE", nombre)


os.makedirs(SALIDA, exist_ok=True)
fibras = ruido(60, 160)
RELIEVES = {
    "lona": (tejido(16) * 0.85 + fibras * 0.15, 1.2),
    "malla-tecnica": (malla(8, 10) * 0.9 + fibras * 0.1, 1.6),
    "ante": (ruido(80, 220) * 0.7 + ruido(4, 12) * 0.3, 0.5),
    "cuero-liso": (grano(70) * 0.85 + ruido(90, 200) * 0.15, 0.7),
    "cordon-plano": (sarga(12) * 0.8 + fibras * 0.2, 1.0),
    "metal-cepillado": (ruido(2, 160, aniso=(0.04, 1.0)), 0.35),
}
for nombre, (altura, fuerza) in RELIEVES.items():
    guardar(nombre, a_normales(altura, fuerza))
