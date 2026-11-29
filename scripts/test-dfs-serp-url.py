#!/usr/bin/env python3
"""
Régression : domaine réel des résultats DataForSEO (scripts/dfs_serp_url.py).

Entrées reprises de réponses réelles du 2026-11-29 (endpoint advanced, « mipim 2027 »).
Le contrôle de cohérence prouve que l'ancienne méthode (hôte de `url`) renvoyait
google.com sur ces mêmes entrées, donc que le test détecte bien le bug d'origine.

Usage : python3 scripts/test-dfs-serp-url.py
"""

import sys
from urllib.parse import urlparse

from dfs_serp_url import result_domain, result_url

CASES = [
    ({"url": "https://google.com/goto?url=CAESeAHEIkXX", "breadcrumb": "https://en.cannes-france.com › mi...", "website_name": "Cannes Tourism"}, "en.cannes-france.com"),
    ({"url": "https://google.com/goto?url=CAESbwHEIkXX", "breadcrumb": "https://www.eventseye.com › fairs › dst0_salons", "website_name": "EventsEye"}, "eventseye.com"),
    ({"url": "https://google.com/goto?url=CAES4AEBxCJF", "breadcrumb": "https://10times.com › mipim", "website_name": "10Times"}, "10times.com"),
    ({"url": "https://google.com/goto?url=CAEScAHE", "breadcrumb": "Plus de 10 réactions · il y a 2 mois", "website_name": "LinkedIn · Business Immo"}, "linkedin.com"),
    ({"url": "https://google.com/goto?url=CAESZAHE", "breadcrumb": "https://www.agoris.io › salons › mipim-cannes", "website_name": "Agoris"}, "agoris.io"),
    ({"url": "https://www.mipim.com/fr/", "breadcrumb": "", "website_name": "MIPIM"}, "mipim.com"),
    ({"url": "https://google.com/goto?url=X", "breadcrumb": "", "website_name": "Inconnu"}, ""),
]


def old_domain(item):
    n = urlparse(item.get("url") or "").netloc.lower()
    return n[4:] if n.startswith("www.") else n


def main():
    fails = 0
    # Contrôle de cohérence : l'ancienne méthode échoue sur les entrées redirigées
    old_hits = sum(1 for it, _ in CASES if old_domain(it) == "google.com")
    if old_hits < 6:
        print(f"ÉCHEC contrôle : l'ancienne méthode ne renvoie google.com que {old_hits} fois, le jeu ne reproduit pas le bug")
        fails += 1
    for it, want in CASES:
        got = result_domain(it)
        ok = got == want
        fails += not ok
        print(f"{'OK ' if ok else 'KO '} {want or '(vide)':25} obtenu {got or '(vide)'}")
    if "google.com" in result_url(CASES[0][0]):
        print("KO  result_url renvoie encore une redirection Google"); fails += 1
    print("échecs :", fails)
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
