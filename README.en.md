# halo-theme-nature

halo-theme-nature is a Halo 2.x theme for blogs that borrow the pacing and hierarchy of academic journals without turning the site into a paper publishing platform.

## Goals

- Journal-like rhythm and visual hierarchy
- Still blog-first in structure and writing experience
- Chinese and English presentation support
- Good compatibility with common Halo plugins
- Lightweight templates with minimal frontend dependencies

## Features

- Chinese and English UI switching
- Localized date, time, and search presentation
- Nature-inspired archive stream
- Article metadata blocks for abstract, authors, affiliations, keywords, and references
- Citation copy, sharing tools, reading progress, and back-to-top
- Grouped friends page with owner profile and comments support
- Douban plugin page support
- Moments plugin page support
- Pinned posts shown first in archive and search streams

## Included Templates

- index.html
- post.html
- page.html
- category.html
- categories.html
- tag.html
- tags.html
- archives.html
- author.html
- links.html
- douban.html
- moments.html
- moment.html
- error/404.html
- error/error.html

Custom page templates:

- page_search.html
- page_issue.html
- page_friends.html

## Installation

1. Put halo-theme-nature into the Halo themes directory.
2. Open Theme Management in Halo Console.
3. Install and enable Nature.
4. Reload theme configuration after changing theme.yaml or settings.yaml.

## Recommended Setup

### Issue page

Create a page, preferably with the slug issue, and assign the Issue Index template.

### Search page

Create a page and assign the Journal Search template.

### Friends page

Create a page and assign the Friends Directory template.

The page reads data from the Halo Links plugin endpoint by default.

### Douban page

After installing chengzhongxue/plugin-douban, the plugin exposes the /douban route.

This theme ships with douban.html and will take over the frontend rendering for that route. You can also decide in theme settings whether the Douban link should appear in the top navigation.

### Moments page

After installing halo-sigs/plugin-moments, the plugin exposes:

- /moments
- /moments/{name}

This theme ships with moments.html and moment.html to render both the list page and the detail page. The top navigation entry is also configurable in theme settings.

## Theme Settings

### Navigation

- Assign a theme menu
- Toggle the issue entry
- Toggle the Douban entry
- Toggle the Moments entry
- Configure Issue, Douban, and Moments paths

### Internationalization

- Choose frontend language
- Configure date style
- Configure timezone

### Integration

- Search endpoint
- Links plugin endpoint
- Chinese quote endpoint
- English quote endpoint

## Plugin Compatibility

### Halo Links

- Group friends by category
- Render an owner profile block
- Support comments on page_friends.html

### plugin-douban

- Type filters
- Status filters
- Genre filters
- Pagination
- Poster, score, year, summary, and notes rendering

### plugin-moments

- Tag filters
- Pagination
- Image, video, and audio rendering
- Dedicated detail page

## Post Metadata Support

When available, the theme renders these annotations:

- subtitle
- abstract
- graphical_abstract
- authors
- affiliations
- keywords
- references

See docs/post-annotation-settings.yaml for a sample annotation configuration.

## Notes

- This is still a blog theme, not a paper publishing system.
- DOI is intentionally not required or displayed.
- Search prefers API results and falls back to the local index.
- If you enable Douban or Moments links in navigation, make sure the corresponding plugins are installed and enabled.