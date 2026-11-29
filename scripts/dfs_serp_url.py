"""
dfs_serp_url.py : domaine réel d'un résultat organique DataForSEO.

Depuis novembre 2026 au moins, DataForSEO renvoie dans `url` et `domain`
des redirections `https://google.com/goto?url=...` au lieu de l'URL du site.
Le vrai site ne figure plus que dans `breadcrumb` (« https://www.eventseye.com › fairs › ... »)
et `website_name` (« EventsEye », « LinkedIn · Business Immo »), deux champs
de l'endpoint `serp/google/organic/live/advanced` (absents de `regular`).

Ordre : URL directe si elle ne pointe pas vers Google, sinon hôte du breadcrumb,
sinon réseau social reconnu dans website_name, sinon chaîne vide.
"""

import re
from urllib.parse import urlparse

ENDPOINT = "https://api.dataforseo.com/v3/serp/google/organic/live/advanced"

SOCIAL_NAMES = {
    "linkedin": "linkedin.com",
    "facebook": "facebook.com",
    "instagram": "instagram.com",
    "youtube": "youtube.com",
    "tiktok": "tiktok.com",
    "x": "x.com",
    "twitter": "x.com",
    "reddit": "reddit.com",
}


def _host(url: str) -> str:
    try:
        netloc = urlparse(url).netloc.lower()
    except ValueError:
        return ""
    return netloc[4:] if netloc.startswith("www.") else netloc


def _is_google_redirect(host: str) -> bool:
    return host in ("google.com", "google.fr") or host.endswith(".google.com")


def result_domain(item: dict) -> str:
    host = _host(item.get("url") or "")
    if host and not _is_google_redirect(host):
        return host
    m = re.match(r"\s*(https?://[^\s›/]+)", item.get("breadcrumb") or "")
    if m:
        h = _host(m.group(1))
        if h and not _is_google_redirect(h):
            return h
    name = (item.get("website_name") or "").split("·")[0].strip().lower()
    return SOCIAL_NAMES.get(name, "")


def result_url(item: dict) -> str:
    """URL exploitable : l'URL directe si ce n'est pas une redirection Google, sinon le breadcrumb tel quel."""
    url = item.get("url") or ""
    if url and not _is_google_redirect(_host(url)):
        return url
    return item.get("breadcrumb") or ""
