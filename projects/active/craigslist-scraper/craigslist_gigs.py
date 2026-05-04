"""
Craigslist gigs scraper (simple).

What it does:
1) Loads the Craigslist "gigs" search page for a city (Craigslist subdomain).
2) Opens each post to extract:
   - title
   - pay/compensation (best-effort)
   - contact info (best-effort: email/phone when available)
3) Keeps only posts containing priority keywords:
    "cash", "paid", "pay", "urgent", "asap", "today", "immediate", "immediately", "start", "help needed", "work needed"
4) Saves the filtered results to a CSV.
5) Prints only the high-priority gigs (the filtered results).

Notes:
- Craigslist markup changes over time; this uses a couple common selectors and may need tweaks.
- Some posts don't expose contact info publicly; you'll see blanks in those cases.
- Be polite: keep request volume low and include a delay between requests.
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import re
import sys
import time
import os
from dataclasses import dataclass
from typing import Iterable, List, Optional, Sequence, Tuple

import requests
from bs4 import BeautifulSoup
from urllib.parse import urlencode


DEFAULT_KEYWORDS = [
    "cash", "paid", "pay", "urgent", "asap",
    "today", "immediate", "immediately",
    "start", "help needed", "work needed"
]

EXCLUDE_TERMS = [
    "uber", "doordash", "lyft", "delivery",
    "driver", "drivers", "grubhub",
    "instacart", "amazon flex",
    "sperm", "egg donation", "donor"
]


@dataclass(frozen=True)
class Gig:
    title: str
    pay: str
    email: str
    phone: str
    url: str
    matched_keywords: str
    focus_hit: str
    score: int
    scraped_at: str


def build_search_url(site: str, area: str, offset: int, query: str) -> str:
    """
    Builds a Craigslist search URL.

    - site: Craigslist subdomain (e.g. phoenix, sfbay, newyork)
    - area: optional area code for multi-region metros (e.g. phoenix has evl = East Valley)
    - offset: pagination offset (s=)
    - query: optional text search query
    """
    # "ggg" is the gigs category on most Craigslist sites.
    # `s=` is the result offset for pagination.
    path = "/search/ggg" if not area else f"/search/{area}/ggg"
    qs = {"sort": "date", "s": str(offset)}
    if query:
        qs["query"] = query
    return f"https://{site}.craigslist.org{path}?{urlencode(qs)}"


def fetch_text(session: requests.Session, url: str, timeout_s: int) -> str:
    headers = {
        # A realistic UA reduces the chance of being blocked immediately.
        "User-Agent": "Mozilla/5.0 (compatible; gigs-scraper/1.0; +https://example.invalid)",
        "Accept-Language": "en-US,en;q=0.9",
    }
    resp = session.get(url, headers=headers, timeout=timeout_s)
    resp.raise_for_status()
    return resp.text


def normalize_ws(s: str) -> str:
    return re.sub(r"\s+", " ", s or "").strip()


def absolute_url(base: str, href: str) -> str:
    if href.startswith("http://") or href.startswith("https://"):
        return href
    if href.startswith("//"):
        return "https:" + href
    if href.startswith("/"):
        return base + href
    return base + "/" + href


def parse_search_results(html: str, base: str) -> List[Tuple[str, str]]:
    """
    Returns (title, url) pairs from a Craigslist gigs search results page.
    Supports modern, 'cl-search-result' and older layouts, with a robust fallback.
    """
    soup = BeautifulSoup(html, "html.parser")
    out: List[Tuple[str, str]] = []

    # Try specific selectors first
    selectors = [
        "div.cl-search-result a.posting-title",
        "li.cl-search-result a.titlestring",
        "li.result-row a.result-title",
        "a.posting-title",
        "a.result-title",
    ]
    for sel in selectors:
        for a in soup.select(sel):
            if not a or not a.get("href"):
                continue
            title = normalize_ws(a.get_text(" ", strip=True))
            url = absolute_url(base, a["href"])
            if title and url:
                out.append((title, url))
        if out:
            break

    # Robust fallback: Scrape all links that look like Craigslist listings
    if not out:
        for a in soup.find_all("a", href=True):
            href = a["href"]
            # Craigslist post pattern: .../d/title/12345.html
            if "/d/" in href and href.endswith(".html"):
                title = normalize_ws(a.get_text(" ", strip=True))
                url = absolute_url(base, href)
                if title and url:
                    out.append((title, url))

    # De-dupe while preserving order
    seen = set()
    deduped: List[Tuple[str, str]] = []
    for title, url in out:
        if url in seen:
            continue
        seen.add(url)
        deduped.append((title, url))
    return deduped


def render_progress(current: int, total: int, text: str):
    """
    Renders a robust single-line progress bar.
    Strictly truncated to 65 chars to prevent wrapping on narrow terminals.
    """
    width = 65
    
    # Calculate percentage and bar
    percent = (current / total) * 100 if total > 0 else 0
    bar_width = 12
    filled = int(bar_width * current / total) if total > 0 else 0
    bar = "█" * filled + "░" * (bar_width - filled)
    
    # Prefix: [######] 10% (1/200)
    prefix = f"|{bar}| {percent:.0f}% ({current}/{total}) "
    
    # Remaining space for the URL/status
    rem = max(0, width - len(prefix) - 1)
    status = f"Scan: {text}"
    if len(status) > rem:
        status = "..." + status[-(rem - 3):]
        
    full_line = (prefix + status)[:width - 1]
    
    # \r: return to start, \033[2K: clear entire line
    sys.stdout.write(f"\r\033[2K{full_line}")
    sys.stdout.flush()


def extract_compensation(soup: BeautifulSoup) -> str:
    """
    Craigslist often renders a small attribute list like:
      compensation: $25/hr
    We search for that label.
    """
    for span in soup.select("p.attrgroup span"):
        text = normalize_ws(span.get_text(" ", strip=True))
        if text.lower().startswith("compensation:"):
            return normalize_ws(text.split(":", 1)[1])
    return ""


_MONEY_RE = re.compile(r"(\$\s?\d+(?:[.,]\d{1,2})?)", re.IGNORECASE)
_RATE_RE = re.compile(r"(\d+(?:\.\d+)?)\s*(/hr|per hour|hourly)", re.IGNORECASE)


def extract_pay_fallback(title: str, body: str) -> str:
    """
    If the 'compensation:' attribute isn't present, attempt to infer pay from title/body.
    """
    text = f"{title}\n{body}"
    m = _MONEY_RE.search(text)
    if m:
        return normalize_ws(m.group(1))
    r = _RATE_RE.search(text)
    if r:
        return normalize_ws(f"{r.group(1)} {r.group(2)}")
    return ""


_EMAIL_RE = re.compile(r"[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}", re.IGNORECASE)
_PHONE_RE = re.compile(
    r"(?:\+?1[\s\-\.]?)?(?:\(\s*\d{3}\s*\)|\d{3})[\s\-\.]?\d{3}[\s\-\.]?\d{4}"
)


def extract_contacts_from_text(text: str) -> Tuple[str, str]:
    emails = _EMAIL_RE.findall(text or "")
    phones = _PHONE_RE.findall(text or "")
    email = emails[0] if emails else ""
    phone = phones[0] if phones else ""
    return email, phone


def parse_listing(html: str, listing_url: str, base: str) -> Tuple[str, str, str, str]:
    """
    Returns (title, body, compensation, reply_url)
    """
    soup = BeautifulSoup(html, "html.parser")

    title_el = soup.select_one("#titletextonly") or soup.select_one("span#titletextonly")
    title = normalize_ws(title_el.get_text(" ", strip=True) if title_el else "")
    if not title:
        # Fallback: <title> tends to be "Some title - gigs - craigslist"
        title = normalize_ws((soup.title.get_text(" ", strip=True) if soup.title else ""))[:200]

    body_el = soup.select_one("#postingbody")
    body = normalize_ws(body_el.get_text(" ", strip=True) if body_el else "")

    compensation = extract_compensation(soup)

    # The "reply" link (if present) typically points to /reply/....
    reply_a = soup.select_one("a.replylink[href]") or soup.select_one("a.reply-button[href]")
    reply_url = ""
    if reply_a and reply_a.get("href"):
        reply_url = absolute_url(base, reply_a["href"])
    else:
        # Some pages include a <button class="reply_button"> with no href.
        # If we can't find a reply URL, we'll fall back to regex over body HTML/text.
        reply_url = ""

    return title, body, compensation, reply_url


def parse_reply_contacts(html: str) -> Tuple[str, str]:
    """
    Attempts to extract contact info from the reply page.
    """
    soup = BeautifulSoup(html, "html.parser")

    # Email is typically in a mailto: link on the reply page
    mailto = soup.select_one('a[href^="mailto:"]')
    email = ""
    if mailto and mailto.get("href"):
        href = mailto["href"]
        email = href.split("mailto:", 1)[1].split("?", 1)[0].strip()

    # Some reply pages include phone number blocks
    text = normalize_ws(soup.get_text(" ", strip=True))
    _, phone = extract_contacts_from_text(text)

    return email, phone



def write_csv(path: str, gigs: Iterable[Gig]) -> None:
    fieldnames = [
        "title",
        "pay",
        "email",
        "phone",
        "url",
        "matched_keywords",
        "focus_hit",
        "score",
        "scraped_at",
    ]
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        for g in gigs:
            w.writerow(
                {
                    "title": g.title,
                    "pay": g.pay,
                    "email": g.email,
                    "phone": g.phone,
                    "url": g.url,
                    "matched_keywords": g.matched_keywords,
                    "focus_hit": g.focus_hit,
                    "score": g.score,
                    "scraped_at": g.scraped_at,
                }
            )


def scrape(
    site: str,
    keywords: Sequence[str],
    focus_terms: Sequence[str],
    area: str,
    query: str,
    pages: int,
    delay_s: float,
    timeout_s: int,
    max_posts: int,
) -> List[Gig]:
    base = f"https://{site}.craigslist.org"
    scraped_at = dt.datetime.now(dt.timezone.utc).isoformat()
    matches: List[Gig] = []

    with requests.Session() as session:
        seen_listing_urls = set()
        seen_titles = set()
        processed = 0

        # Estimate total for progress
        total_estimate = pages * 120

        for page_idx in range(pages):
            offset = page_idx * 120
            search_url = build_search_url(site, area=area, offset=offset, query=query)
            search_html = fetch_text(session, search_url, timeout_s=timeout_s)
            results = parse_search_results(search_html, base=base)

            for _, listing_url in results:
                if listing_url in seen_listing_urls:
                    continue
                processed += 1
                render_progress(processed, total_estimate, f"Scanning: {listing_url}")

                listing_html = fetch_text(session, listing_url, timeout_s=timeout_s)
                title, body, compensation, reply_url = parse_listing(
                    listing_html, listing_url=listing_url, base=base
                )

                # Determine if it's high-priority (intent signal check)
                text = f"{title} {body}".lower()
                clean_title = title.lower().strip()
                
                if clean_title in seen_titles:
                    # Skip duplicate title
                    continue
                
                matched = [k for k in keywords if k.lower() in text]

                if not matched:
                    if processed >= max_posts:
                        print("")
                        return matches
                    time.sleep(delay_s)
                    continue

                focus_matched = [f for f in focus_terms if f.lower() in text] if focus_terms else []

                # Scoring: keywords = 1pt, focus terms = 2pt
                score = len(matched) + (len(focus_matched) * 2)

                # Exclusion check (filtering out gig-economy and medical donations)
                if any(term in title.lower() for term in EXCLUDE_TERMS):
                    if processed >= max_posts:
                        print("")
                        return matches
                    time.sleep(delay_s)
                    continue

                pay = compensation or extract_pay_fallback(title=title, body=body)
                email, phone = "", ""

                # Best-effort contact extraction:
                # 1) Use the reply page if we have a reply URL
                # 2) Fall back to regex over listing page text
                if reply_url:
                    try:
                        reply_html = fetch_text(session, reply_url, timeout_s=timeout_s)
                        email, phone = parse_reply_contacts(reply_html)
                    except requests.RequestException:
                        email, phone = "", ""

                if not email or not phone:
                    e2, p2 = extract_contacts_from_text(listing_html)
                    email = email or e2
                    phone = phone or p2

                if matched and score >= 1:
                    # Clear progress area before printing result
                    sys.stdout.write("\r\033[2K") 
                    sys.stdout.flush()

                    print(f"\n🔥 {title}")
                    print(listing_url)
                    print(
                        f"[Score: {score}] | keywords: {', '.join(matched)}"
                        + (f" | email: {email}" if email else "")
                        + (f" | phone: {phone}" if phone else "")
                    )
                    # Prepare for next progress line below this match
                    print("\n")

                    seen_titles.add(clean_title)
                    matches.append(
                        Gig(
                            title=title or "(no title)",
                            pay=pay or "",
                            email=email or "",
                            phone=phone or "",
                            url=listing_url,
                            matched_keywords=", ".join(matched),
                            focus_hit=", ".join(focus_matched),
                            score=score,
                            scraped_at=scraped_at,
                        )
                    )

                if processed >= max_posts:
                    print("")
                    return matches
                time.sleep(delay_s)

    return matches


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Scrape Craigslist gigs, filter by priority keywords, save CSV, print matches."
    )
    parser.add_argument(
        "--site",
        required=True,
        help='Craigslist subdomain (e.g. "phoenix", "sfbay", "newyork"). Required.',
    )
    parser.add_argument(
        "--area",
        default="",
        help=(
            'Optional area code for metros with sub-areas (example for Phoenix: "evl" for East Valley). '
            "Default: empty (whole metro)"
        ),
    )
    parser.add_argument(
        "--query",
        default="",
        help='Optional text query to narrow results early (example: "mesa"). Default: empty',
    )
    parser.add_argument(
        "--pages",
        type=int,
        default=2,
        help="How many result pages to scan (each page is ~120 posts). Default: 2",
    )
    parser.add_argument(
        "--max-posts",
        type=int,
        default=200,
        help="Safety cap on total posts to open. Default: 200",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=2.0,
        help="Delay (seconds) between requests. Default: 2.0",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=20,
        help="HTTP timeout (seconds). Default: 20",
    )
    parser.add_argument(
        "--out",
        default="high_priority_gigs.csv",
        help='CSV output path. Default: "high_priority_gigs.csv"',
    )
    parser.add_argument(
        "--keywords",
        default=",".join(DEFAULT_KEYWORDS),
        help=f"Comma-separated keywords. Default: {','.join(DEFAULT_KEYWORDS)}",
    )
    parser.add_argument(
        "--focus",
        default="",
        help='Comma-separated "focus" terms to prioritize (example: "mesa,gilbert"). Default: empty',
    )
    parser.add_argument(
        "--require-focus",
        action="store_true",
        help="DEPRECATED: Focus is now handled via soft ranking (weighting) instead of hard rejection.",
    )

    args = parser.parse_args()
    keywords = [k.strip() for k in args.keywords.split(",") if k.strip()]
    focus_terms = [k.strip() for k in args.focus.split(",") if k.strip()]

    gigs = scrape(
        site=args.site,
        keywords=keywords,
        focus_terms=focus_terms,
        area=(args.area or "").strip(),
        query=(args.query or "").strip(),
        pages=max(1, args.pages),
        delay_s=max(0.0, args.delay),
        timeout_s=max(1, args.timeout),
        max_posts=max(1, args.max_posts),
    )

    # Sort by score descending, then by title, and take the top 25.
    gigs.sort(key=lambda g: (-g.score, g.title.lower()))
    gigs = gigs[:25]

    write_csv(args.out, gigs)

    # Print only high-priority gigs (i.e., the filtered list we collected).
    print(f"High-priority gigs found: {len(gigs)}")
    print(f"Saved CSV: {args.out}")
    print("")
    for g in gigs:
        pay = f" | pay: {g.pay}" if g.pay else ""
        focus = f" | focus: {g.focus_hit}" if g.focus_hit else ""
        contact_parts = []
        if g.email:
            contact_parts.append(f"email: {g.email}")
        if g.phone:
            contact_parts.append(f"phone: {g.phone}")
        contact = (" | " + ", ".join(contact_parts)) if contact_parts else ""
        print(f"\n🔥 {g.title}\n{g.url}\n[Score: {g.score}] | keywords: {g.matched_keywords}{focus}{contact}")
        print("")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
