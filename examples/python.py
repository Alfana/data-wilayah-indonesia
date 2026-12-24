"""
Python 3.8+ — memakai requests.
Jalankan: pip install requests && python examples/python.py
"""

import requests

BASE = "https://alfana.github.io/data-wilayah-indonesia/"


def get(path):
    res = requests.get(BASE + path, timeout=15)
    res.raise_for_status()
    return res.json()


def provinces():
    return get("api/provinces.json")


def regencies(province_id):
    return get(f"api/regencies/{province_id}.json")


def districts(regency_id):
    return get(f"api/districts/{regency_id}.json")


def villages(district_id):
    return get(f"api/villages/{district_id}.json")


if __name__ == "__main__":
    daftar = provinces()
    print(f"{len(daftar)} provinsi")

    jabar = next(p for p in daftar if p["name"] == "Jawa Barat")
    kota = regencies(jabar["id"])
    print(f"{jabar['name']}: {len(kota)} kabupaten/kota")

    bandung = next(r for r in kota if r["name"] == "Kota Bandung")
    kecamatan = districts(bandung["id"])
    print(f"{bandung['name']}: {len(kecamatan)} kecamatan")
