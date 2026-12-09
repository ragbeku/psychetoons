#!/usr/bin/env python3
"""Build PsycheToons' static article listings, reading times, RSS feed and sitemap.
Run from the project root: python tools/build_static.py
"""
from pathlib import Path
from datetime import datetime, timezone
from email.utils import format_datetime
from html import escape
from html.parser import HTMLParser
from urllib.parse import quote, urlparse
import json
import math
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
CONFIG_PATH = ROOT / 'data/site-config.json'
ARTICLES_PATH = ROOT / 'data/articles.json'
CONFIG = json.loads(CONFIG_PATH.read_text(encoding='utf-8'))
ARTICLES = json.loads(ARTICLES_PATH.read_text(encoding='utf-8'))
SITE = str(CONFIG.get('siteUrl', 'https://psychetoons.com')).rstrip('/')

if not SITE.startswith('https://'):
    raise SystemExit('data/site-config.json: siteUrl must be the public HTTPS domain.')
if not isinstance(ARTICLES, list):
    raise SystemExit('data/articles.json must contain a JSON array.')


def iso_date(value: str, field: str, slug: str) -> datetime:
    try:
        dt = datetime.fromisoformat(str(value).replace('Z', '+00:00'))
    except (TypeError, ValueError):
        raise SystemExit(f'Article {slug}: {field} must be an ISO 8601 date/time.')
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt


def iso_string(dt: datetime) -> str:
    return dt.isoformat(timespec='seconds')


def date_label(dt: datetime) -> str:
    return f'{dt.day} {dt.strftime("%b %Y")}'


def json_string(value: str) -> str:
    """Return an escaped JSON string payload for insertion between quotes."""
    return json.dumps(str(value), ensure_ascii=False)[1:-1]


class ArticleTextParser(HTMLParser):
    """Collect visible text only inside the article-content element."""
    SKIP_TAGS = {'script', 'style', 'noscript', 'svg', 'nav'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.article_depth = 0
        self.skip_depth = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        classes = set((attr.get('class') or '').split())
        if tag == 'article' and 'data-article-content' in attr:
            self.article_depth += 1
        elif self.article_depth and (tag in self.SKIP_TAGS or 'article-share' in classes):
            self.skip_depth += 1

    def handle_endtag(self, tag):
        if not self.article_depth:
            return
        if tag == 'article':
            self.article_depth = max(0, self.article_depth - 1)
        elif tag in self.SKIP_TAGS and self.skip_depth:
            self.skip_depth -= 1
        # article-share is a div; its end tag should close the skip section too.
        elif tag == 'div' and self.skip_depth:
            self.skip_depth -= 1

    def handle_data(self, data):
        if self.article_depth and not self.skip_depth:
            self.parts.append(data)


def word_count_from_html(document: str, slug: str) -> int:
    parser = ArticleTextParser()
    parser.feed(document)
    text = ' '.join(parser.parts)
    if not text.strip():
        raise SystemExit(f'Article {slug}: could not find readable text inside <article data-article-content>.')
    return len(re.findall(r"[\w]+(?:[’'\-][\w]+)*", text, flags=re.UNICODE))


def local_or_absolute_image(path: str) -> tuple[str, str]:
    """Return browser URL and article-page src for an image value from the manifest."""
    value = str(path).strip()
    if not value:
        raise SystemExit('Each published article needs an image path for its social preview.')
    if value.startswith(('https://', 'http://')):
        return value, value
    if value.startswith('/') or '..' in Path(value).parts:
        raise SystemExit(f'Image path must be site-root-relative (for example assets/images/story.jpg): {value}')
    file_path = ROOT / value
    if not file_path.is_file():
        raise SystemExit(f'Article image not found: {value}. Add the image before building.')
    return f'{SITE}/{value}', f'../{value}'


def replace_document_marker(document: str, marker: str, content: str, slug: str) -> str:
    start = f'<!-- {marker}_START -->'
    end = f'<!-- {marker}_END -->'
    pattern = re.compile(re.escape(start) + r'.*?' + re.escape(end), re.S)
    if not pattern.search(document):
        raise SystemExit(f'Article {slug}: missing template marker {marker}.')
    return pattern.sub(lambda _: f'{start}\n{content}\n{end}', document, count=1)


def render_article_document(document: str, item: dict, canonical: str,
                            og_image: str, cover_src: str,
                            published_dt: datetime, modified_dt: datetime,
                            words: int, minutes: int) -> str:
    title = str(item['title']).strip()
    summary = str(item.get('summary', '')).strip()
    description = str(item.get('metaDescription') or summary).strip()
    seo_title = str(item.get('seoTitle') or f'{title} | PsycheToons').strip()
    author = str(item.get('author') or 'PsycheToons').strip()
    image_alt = str(item.get('imageAlt') or title).strip()
    tags = [str(tag).strip() for tag in item.get('tags', []) if str(tag).strip()]
    published_iso = iso_string(published_dt)
    modified_iso = iso_string(modified_dt)
    published_label = date_label(published_dt)

    tag_meta = ''.join(f'<meta property="article:tag" content="{escape(tag, quote=True)}">' for tag in tags)
    seo_block = f'''<title>{escape(seo_title)}</title>
<meta name="description" content="{escape(description, quote=True)}"><meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"><meta name="referrer" content="strict-origin-when-cross-origin"><meta name="author" content="{escape(author, quote=True)}">
<link rel="canonical" href="{escape(canonical, quote=True)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="PsycheToons"><meta property="og:title" content="{escape(seo_title, quote=True)}"><meta property="og:description" content="{escape(description, quote=True)}"><meta property="og:url" content="{escape(canonical, quote=True)}"><meta property="og:image" content="{escape(og_image, quote=True)}"><meta property="og:image:secure_url" content="{escape(og_image, quote=True)}"><meta property="og:image:alt" content="{escape(image_alt, quote=True)}"><meta property="og:locale" content="en_GH"><meta property="article:published_time" content="{escape(published_iso, quote=True)}"><meta property="article:modified_time" content="{escape(modified_iso, quote=True)}">{tag_meta}
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{escape(seo_title, quote=True)}"><meta name="twitter:description" content="{escape(description, quote=True)}"><meta name="twitter:url" content="{escape(canonical, quote=True)}"><meta name="twitter:image" content="{escape(og_image, quote=True)}"><meta name="twitter:image:alt" content="{escape(image_alt, quote=True)}">
<link rel="alternate" type="application/rss+xml" title="PsycheToons RSS Feed" href="../feed.xml">'''

    schema = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        'mainEntityOfPage': {'@type': 'WebPage', '@id': canonical},
        'headline': title,
        'description': description,
        'image': og_image,
        'datePublished': published_iso,
        'dateModified': modified_iso,
        'author': {'@type': 'Person', 'name': author},
        'publisher': {
            '@type': 'Organization',
            'name': 'PsycheToons',
            'logo': {'@type': 'ImageObject', 'url': f'{SITE}/assets/images/psychetoons-mark.svg'},
        },
        'articleSection': 'Psychology',
        'wordCount': words,
        'timeRequired': f'PT{minutes}M',
        'inLanguage': 'en-GH',
    }
    if tags:
        schema['keywords'] = tags
    schema_block = '<script type="application/ld+json">' + json.dumps(schema, ensure_ascii=False, separators=(',', ':')) + '</script>'

    header_block = f'''<div class="article-meta"><span class="article-category">Psychology</span><span class="dot"></span><time datetime="{escape(published_iso, quote=True)}">{escape(published_label)}</time></div>
<h1>{escape(title)}</h1><p class="article-deck">{escape(summary)}</p>
<div class="article-byline"><strong>{escape(author)}</strong><span>Published {escape(published_label)}</span><span><span data-reading-time>{minutes}</span> min read</span></div>'''
    cover_block = f'<figure class="article-cover"><img src="{escape(cover_src, quote=True)}" alt="{escape(image_alt, quote=True)}" fetchpriority="high"></figure>'

    document = replace_document_marker(document, 'AUTO_SEO', seo_block, str(item['slug']))
    document = replace_document_marker(document, 'AUTO_SCHEMA', schema_block, str(item['slug']))
    document = replace_document_marker(document, 'AUTO_ARTICLE_HEADER', header_block, str(item['slug']))
    document = replace_document_marker(document, 'AUTO_ARTICLE_COVER', cover_block, str(item['slug']))
    document = document.replace('{{CANONICAL_URL_ENCODED}}', quote(canonical, safe=''))
    document = document.replace('{{SHARE_TEXT_URL_ENCODED}}', quote(f'{title} {canonical}', safe=''))

    leftover = re.findall(r'\{\{[A-Z0-9_]+\}\}', document)
    if leftover:
        unique = ', '.join(sorted(set(leftover)))
        raise SystemExit(f"Article {item['slug']}: replace the remaining article-body placeholders before publishing: {unique}")
    return document

def article_path(item: dict) -> str:
    path = str(item.get('url') or f"articles/{item['slug']}.html").strip()
    if not path.startswith('articles/') or '..' in Path(path).parts:
        raise SystemExit(f"Article {item['slug']}: url must be a relative path under articles/.")
    return path


def article_web_url(item: dict) -> str:
    return f"{SITE}/{article_path(item)}"


def public_image_url(item: dict) -> str:
    value = str(item.get('image') or '').strip()
    if value.startswith(('https://', 'http://')):
        return value
    return f"{SITE}/{value}"


def article_card(item: dict) -> str:
    href = '/' + article_path(item)
    title = escape(str(item['title']))
    summary = escape(str(item.get('summary', '')))
    category = escape(str(item.get('category') or 'Psychology'))
    date = escape(date_label(item['_published_dt']))
    minutes = int(item['readingMinutes'])
    image = str(item.get('image') or '')
    alt = escape(str(item.get('imageAlt') or item['title']), quote=True)
    if image.startswith(('https://', 'http://')):
        img_src = image
    else:
        img_src = '/' + image
    visual = f'<img src="{escape(img_src, quote=True)}" alt="{alt}" loading="lazy">' if image else '<span class="post-card-placeholder">P</span>'
    return (
        '<article class="post-card">'
        f'<a class="post-card-image" href="{escape(href, quote=True)}">{visual}</a>'
        '<div class="post-card-content">'
        f'<div class="article-meta"><span class="article-category">{category}</span><span class="dot"></span>'
        f'<time datetime="{escape(iso_string(item["_published_dt"]), quote=True)}">{date}</time>'
        f'<span class="dot"></span><span>{minutes} min read</span></div>'
        f'<h3><a href="{escape(href, quote=True)}">{title}</a></h3>'
        f'<p>{summary}</p><a class="text-link" href="{escape(href, quote=True)}">Read article</a>'
        '</div></article>'
    )


def featured_card(item: dict) -> str:
    href = '/' + article_path(item)
    title = escape(str(item['title']))
    summary = escape(str(item.get('summary', '')))
    category = escape(str(item.get('category') or 'Psychology'))
    date = escape(date_label(item['_published_dt']))
    minutes = int(item['readingMinutes'])
    image = str(item.get('image') or '')
    alt = escape(str(item.get('imageAlt') or item['title']), quote=True)
    img_src = image if image.startswith(('https://', 'http://')) else '/' + image
    visual = f'<img src="{escape(img_src, quote=True)}" alt="{alt}" fetchpriority="high">' if image else '<span class="featured-placeholder"><span>Featured article</span><strong>Mind<br>matters.</strong></span>'
    return (
        '<article class="featured-article">'
        f'<a class="featured-visual" href="{escape(href, quote=True)}">{visual}</a>'
        '<div class="featured-copy">'
        f'<div class="article-meta"><span class="article-category">{category}</span><span class="dot"></span>'
        f'<time datetime="{escape(iso_string(item["_published_dt"]), quote=True)}">{date}</time>'
        f'<span class="dot"></span><span>{minutes} min read</span></div>'
        f'<h2><a href="{escape(href, quote=True)}">{title}</a></h2><p>{summary}</p>'
        f'<a class="text-link" href="{escape(href, quote=True)}">Read the feature</a>'
        '</div></article>'
    )


def replace_marker_block(path: Path, marker: str, content: str) -> None:
    start = f'<!-- {marker}_START -->'
    end = f'<!-- {marker}_END -->'
    source = path.read_text(encoding='utf-8')
    pattern = re.compile(re.escape(start) + r'.*?' + re.escape(end), re.S)
    if not pattern.search(source):
        raise SystemExit(f'{path.relative_to(ROOT)} is missing build marker {marker}.')
    source = pattern.sub(lambda _: f'{start}{content}{end}', source, count=1)
    path.write_text(source, encoding='utf-8')


# Validate and sort every published article, calculate reading time, and refresh article SEO.
seen = set()
published = []
for item in ARTICLES:
    if not isinstance(item, dict):
        raise SystemExit('Each article entry must be a JSON object.')
    if item.get('published', True) is False:
        continue

    slug = str(item.get('slug', '')).strip()
    title = str(item.get('title', '')).strip()
    if not slug or not re.fullmatch(r'[a-z0-9-]+', slug):
        raise SystemExit(f'Invalid slug: {slug!r}. Use lowercase letters, numbers and hyphens.')
    if slug in seen:
        raise SystemExit(f'Duplicate article slug: {slug}')
    seen.add(slug)

    category_slug = str(item.get('categorySlug', 'psychology')).strip().lower()
    if category_slug != 'psychology':
        raise SystemExit(f'Article {slug}: this publication is psychology-only; categorySlug must be psychology.')
    if not title or not str(item.get('summary', '')).strip():
        raise SystemExit(f'Article {slug}: title and summary are required.')
    if not str(item.get('datePublished', '')).strip():
        raise SystemExit(f'Article {slug}: datePublished is required.')
    if not str(item.get('author', '')).strip():
        raise SystemExit(f'Article {slug}: author is required.')

    path = article_path(item)
    article_file = ROOT / path
    if not article_file.is_file():
        raise SystemExit(f'Article HTML file not found for {slug}: {path}')
    published_dt = iso_date(item['datePublished'], 'datePublished', slug)
    modified_dt = iso_date(item.get('dateModified') or item['datePublished'], 'dateModified', slug)
    og_image, cover_src = local_or_absolute_image(item.get('image', ''))

    article_html = article_file.read_text(encoding='utf-8')
    words = word_count_from_html(article_html, slug)
    minutes = max(1, math.ceil(words / 200))
    canonical = f'{SITE}/{path}'
    article_html = render_article_document(
        article_html, item, canonical, og_image, cover_src,
        published_dt, modified_dt, words, minutes
    )
    article_file.write_text(article_html, encoding='utf-8')

    item['url'] = path
    item['category'] = str(item.get('category') or 'Psychology')
    item['categorySlug'] = 'psychology'
    item['dateModified'] = iso_string(modified_dt)
    item['readingMinutes'] = minutes
    item['wordCount'] = words
    item['_published_dt'] = published_dt
    item['_canonical'] = canonical
    published.append(item)

published.sort(key=lambda article: article['_published_dt'], reverse=True)

# Save calculated reading times so the search page also shows the correct value.
json_articles = []
for item in ARTICLES:
    clean_item = dict(item)
    clean_item.pop('_published_dt', None)
    clean_item.pop('_canonical', None)
    json_articles.append(clean_item)
ARTICLES_PATH.write_text(json.dumps(json_articles, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

# Pre-render article cards into the original HTML response for readers and crawlers.
home_file = ROOT / 'index.html'
archive_file = ROOT / 'psychology/index.html'
if published:
    featured = next((article for article in published if article.get('featured')), published[0])
    latest = [article for article in published if article is not featured][:9]
    featured_html = featured_card(featured)
    latest_html = ''.join(article_card(article) for article in latest)
    recent_html = ''.join(
        f'<li><a href="/{article_path(article)}">{escape(str(article["title"]))}</a>'
        f'<small>{escape(date_label(article["_published_dt"]))} · {int(article["readingMinutes"])} min read</small></li>'
        for article in published[:5]
    )
    archive_html = ''.join(article_card(article) for article in published)
else:
    featured_html = '<div class="empty-state"><h2>New articles are coming soon.</h2><p>Published psychology articles will appear here.</p></div>'
    latest_html = ''
    recent_html = '<li class="sidebar-empty">New stories will appear here.</li>'
    archive_html = '<div class="empty-state"><h2>No articles published yet.</h2><p>New psychology articles will appear here as they are published.</p></div>'

replace_marker_block(home_file, 'FEATURED_ARTICLE', featured_html)
replace_marker_block(home_file, 'LATEST_ARTICLES', latest_html)
replace_marker_block(home_file, 'RECENT_ARTICLES', recent_html)
replace_marker_block(archive_file, 'ARCHIVE_ARTICLES', archive_html)
archive_html_text = archive_file.read_text(encoding='utf-8')
archive_html_text = re.sub(r'(<span id="archive-count">).*?(</span>)',
                           lambda match: f'{match.group(1)}{len(published)} {"article" if len(published) == 1 else "articles"}{match.group(2)}',
                           archive_html_text, count=1, flags=re.S)
archive_file.write_text(archive_html_text, encoding='utf-8')

# RSS 2.0 feed remains a normal static XML file and works without a server-side app.
rss = ET.Element('rss', {'version': '2.0', 'xmlns:atom': 'http://www.w3.org/2005/Atom'})
channel = ET.SubElement(rss, 'channel')
ET.SubElement(channel, 'title').text = str(CONFIG.get('name', 'PsycheToons'))
ET.SubElement(channel, 'link').text = SITE + '/'
ET.SubElement(channel, 'description').text = str(CONFIG.get('description', 'Psychology articles from PsycheToons.'))
ET.SubElement(channel, 'language').text = str(CONFIG.get('language', 'en-GH'))
ET.SubElement(channel, 'lastBuildDate').text = format_datetime(datetime.now(timezone.utc))
ET.SubElement(channel, 'atom:link', {'href': SITE + '/feed.xml', 'rel': 'self', 'type': 'application/rss+xml'})
ET.SubElement(channel, 'generator').text = 'PsycheToons Static Publisher'
for item in published[:25]:
    node = ET.SubElement(channel, 'item')
    ET.SubElement(node, 'title').text = str(item['title'])
    ET.SubElement(node, 'link').text = item['_canonical']
    ET.SubElement(node, 'guid', {'isPermaLink': 'true'}).text = item['_canonical']
    ET.SubElement(node, 'description').text = str(item.get('summary', ''))
    ET.SubElement(node, 'pubDate').text = format_datetime(item['_published_dt'])
    ET.SubElement(node, 'category').text = 'Psychology'
ET.indent(rss, space='  ')
ET.ElementTree(rss).write(ROOT / 'feed.xml', encoding='utf-8', xml_declaration=True)

# Sitemap contains only public, indexable pages plus published articles.
static_pages = [('', '1.0'), ('psychology/', '0.9'), ('privacy-policy/', '0.3')]
urlset = ET.Element('urlset', {'xmlns': 'http://www.sitemaps.org/schemas/sitemap/0.9'})
for path, priority in static_pages:
    node = ET.SubElement(urlset, 'url')
    ET.SubElement(node, 'loc').text = SITE + ('/' + path if path else '/')
    ET.SubElement(node, 'changefreq').text = 'weekly' if priority in ('1.0', '0.9') else 'yearly'
    ET.SubElement(node, 'priority').text = priority
for item in published:
    node = ET.SubElement(urlset, 'url')
    ET.SubElement(node, 'loc').text = item['_canonical']
    modified = iso_date(item.get('dateModified') or item['datePublished'], 'dateModified', item['slug'])
    ET.SubElement(node, 'lastmod').text = iso_string(modified)
    ET.SubElement(node, 'changefreq').text = 'monthly'
    ET.SubElement(node, 'priority').text = '0.7'
ET.indent(urlset, space='  ')
ET.ElementTree(urlset).write(ROOT / 'sitemap.xml', encoding='utf-8', xml_declaration=True)

print(f'Build complete: {len(published)} article(s), static homepage and archive, RSS feed and sitemap.')
print('Reading times are estimated at 200 words per minute.')
