# halo-theme-nature

`halo-theme-nature` is a Halo 2.x theme designed around the reading patterns of academic journals rather than conventional blogs. It uses a restrained palette, strong typographic hierarchy, tuned light/dark modes, and article pages that behave like scientific papers.

## Design intent

- Typography first
- Narrow, comfortable reading measure
- Minimal personal landing page on the homepage
- Scientific article cues: abstract, authors, affiliations, keywords, DOI, references
- Low-JS, responsive, performance-conscious implementation

## Included page templates

- `index.html`
- `post.html`
- `page.html`
- `category.html`
- `categories.html`
- `tag.html`
- `tags.html`
- `archives.html`
- `author.html`
- `error/404.html`
- `error/error.html`

Custom page templates:

- `page_search.html`
- `page_issue.html`
- `page_friends.html`

## Installation

1. Place the `halo-theme-nature` folder in your Halo `themes` directory.
2. In Halo Console, go to Theme management.
3. Install `Nature Journal` from the uninstalled themes list.
4. Enable the theme.
5. Reload theme configuration after changing `theme.yaml` or `settings.yaml`.

The implementation follows Halo’s official theme structure and APIs documented in:

- https://docs.halo.run/developer-guide/theme/prepare
- https://docs.halo.run/developer-guide/theme/template-variables/
- https://docs.halo.run/developer-guide/theme/finder-apis/

## Recommended setup

### Navigation

Assign a menu in theme settings or let the theme fall back to a built-in journal navigation set.

### Issue page

Create a Halo page with slug `issue` and set its custom template to `Issue Index`.

### Friends page

Create a Halo page and set its custom template to `Friends Directory`.

The page fetches data from the Halo Links plugin API endpoint configured in theme settings.

## Academic metadata support

The theme renders these optional post metadata fields when present:

- `subtitle`
- `abstract`
- `graphical_abstract`
- `authors`
- `affiliations`
- `keywords`
- `doi`
- `references`

Halo stores these values in `metadata.annotations`. A sample `AnnotationSetting` resource is included at `docs/post-annotation-settings.yaml`.

### Suggested field format

- `authors`: one author per line
- `affiliations`: one affiliation per line
- `keywords`: comma-separated
- `references`: one reference per line

Examples:

```text
authors
Alice Nguyen
Marco Stein

affiliations
Department of Ecology, Humboldt University Berlin
Institute for Scientific Communication, Copenhagen

keywords
climate communication, editorial design, research publishing

references
Nguyen A. Research publishing patterns in independent media. 2025.
Stein M. Reading interfaces for long-form scientific content. 2024.
```

## Feature summary

- Minimal homepage with profile card and Hitokoto quote
- Scientific article layout with abstract, DOI line, author block, keywords, references, and reading tools
- Automatic client-side table of contents with scroll spy
- Header search overlay with API-first search and local fallback
- Friends page powered by the Halo Links plugin API
- Figure zoom lightbox
- Tuned archive cards, code copy buttons, and journal-style table/figure styling
- Reading progress bar
- Copy information button and share modal
- Icon-based dark mode toggle
- JSON-LD, Open Graph, and Twitter card metadata

## Notes

- The theme works without the optional academic annotations. It degrades to standard Halo post metadata and content.
- Search uses the configured Halo search endpoint first and falls back to the local rendered index if the API is unavailable.
- The theme is intentionally lightweight and does not depend on a frontend framework.
