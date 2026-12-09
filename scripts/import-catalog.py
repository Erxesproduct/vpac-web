"""Import products, categories, and prices from https://vpac.mn into src/data/catalog.json."""
import json
import math
import pathlib
import re
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "data" / "catalog.json"

HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}


def fetch_next_data(url: str) -> dict:
    req = urllib.request.Request(url, headers=HEADERS)
    html = urllib.request.urlopen(req, timeout=25).read().decode("utf-8", "ignore")
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    if not m:
        raise RuntimeError(f"__NEXT_DATA__ not found at {url}")
    return json.loads(m.group(1))["props"]["pageProps"]


def parse_images(raw_images, fallback_image):
    urls = []
    if isinstance(raw_images, str) and raw_images.strip():
        try:
            parsed = json.loads(raw_images)
            for item in parsed:
                if isinstance(item, dict) and item.get("url"):
                    urls.append(item["url"])
                elif isinstance(item, str):
                    urls.append(item)
        except json.JSONDecodeError:
            pass
    elif isinstance(raw_images, list):
        for item in raw_images:
            if isinstance(item, dict) and item.get("url"):
                urls.append(item["url"])
            elif isinstance(item, str):
                urls.append(item)
    if not urls and fallback_image:
        urls.append(fallback_image)
    return urls


def to_int_price(val):
    if val is None or val == "":
        return None
    try:
        num = int(round(float(val)))
        return num if num > 0 else None
    except (ValueError, TypeError):
        return None


def main():
    first = fetch_next_data("https://vpac.mn/products?page=1")
    shop = first.get("shop", {})
    categories_raw = first.get("categories", [])
    total_count = int(first.get("totalCount") or 0)
    per_page = max(len(first.get("products", [])), 24)
    total_pages = max(1, math.ceil(total_count / per_page))

    raw_products = list(first.get("products", []))
    for page in range(2, total_pages + 1):
        page_data = fetch_next_data(f"https://vpac.mn/products?page={page}")
        raw_products.extend(page_data.get("products", []))

    seen_ids = set()
    products = []
    for p in raw_products:
        pid = p.get("id")
        if pid in seen_ids or p.get("status") != "enabled":
            continue
        seen_ids.add(pid)
        price = to_int_price(p.get("price")) or 0
        sale_price = to_int_price(p.get("sale_price"))
        if sale_price and sale_price >= price:
            sale_price = None
        images = parse_images(p.get("images"), p.get("image"))
        cat_ids = p.get("category_ids") or ([p["category_id"]] if p.get("category_id") else [])
        products.append(
            {
                "id": pid,
                "name": (p.get("name") or "").strip(),
                "sku": (p.get("sku") or f"VPAC-{pid}").strip(),
                "price": price,
                "salePrice": sale_price,
                "stock": int(p.get("stock") or 0),
                "featured": bool(p.get("featured")),
                "categoryIds": [int(c) for c in cat_ids if c is not None],
                "images": images,
                "shortDescription": (p.get("short_description") or "").strip(),
            }
        )

    categories = []
    for c in categories_raw:
        cid = int(c["id"])
        count = sum(1 for p in products if cid in p["categoryIds"])
        categories.append(
            {
                "id": cid,
                "name": (c.get("name") or "").strip(),
                "count": count,
            }
        )

    catalog = {
        "shop": {
            "id": shop.get("id"),
            "name": shop.get("name", "VPAC VAPE STORE"),
            "logo": shop.get("logo", ""),
            "phone": shop.get("phone", "77011000"),
            "email": shop.get("email", "vpaczone@gmail.com"),
            "address": "ХУД 18-р хороо Gerlug Vista 58/8 зүүн урд талд",
            "hours": "Даваа–Баасан 10:00–20:00 · Бямба, Ням 10:00–19:00",
            "currency": shop.get("currency", "MNT"),
            "currencySymbol": shop.get("currency_symbol", "₮"),
            "paymentRule": (shop.get("payment_rule") or "").strip(),
            "deliveryRule": (shop.get("delivery_rule") or "").strip(),
            "socials": {
                "facebook": shop.get("facebook_url") or "https://www.facebook.com/share/y6A2QBWKYRgqJrRG/?mibextid=LQQJ4d",
                "instagram": shop.get("instagram_url") or "https://www.instagram.com/vpac_vapestore/profilecard/?igsh=aXdxbTJsNDk4MmRj",
                "youtube": shop.get("youtube_url") or "https://www.youtube.com/channel/UC1MeqkNpFCYr7-81ARKiKXg",
            },
        },
        "categories": categories,
        "products": products,
        "totalCount": len(products),
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Imported {len(products)} products across {len(categories)} categories into {OUT}")


if __name__ == "__main__":
    main()
