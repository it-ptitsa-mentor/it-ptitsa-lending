import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'

const read = path => readFileSync(path, 'utf8')
const origin = 'https://it-ptitsa-mentor.ru'
const sitemap = read('sitemap.xml')
const pages = new Map([['/', 'index.html'], ['/system-analysis/', 'system-analysis/index.html']])

test('each public page has its own search and sharing metadata', () => {
  const titles = new Set()
  const descriptions = new Set()
  assert.ok(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'))
  for (const [path, file] of pages) {
    const html = read(file)
    const url = origin + path
    assert.ok(sitemap.includes('<loc>' + url + '</loc>'))
    assert.doesNotMatch(html, /noindex/i)
    assert.equal(html.match(/rel="canonical"\s+href="([^"]+)"/)[1], url)
    assert.equal(html.match(/property="og:url"\s+content="([^"]+)"/)[1], url)
    assert.equal(JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]).url, url)
    titles.add(html.match(/<title>([^<]+)<\/title>/)[1].trim())
    descriptions.add(html.match(/name="description"\s+content="([^"]+)"/)[1])
  }
  assert.equal(titles.size, pages.size)
  assert.equal(descriptions.size, pages.size)
})

test('local resources, fonts and anchor targets exist', () => {
  for (const file of pages.values()) {
    const html = read(file)
    for (const [, ref] of html.matchAll(/(?:href|src|srcset)="([^"]+)"/g)) {
      if (ref.startsWith('#')) {
        assert.ok(html.includes('id="' + ref.slice(1) + '"'), ref)
      } else if (!ref.startsWith('https:') && !pages.has(ref)) {
        const path = new URL(ref, origin + '/' + file).pathname.slice(1)
        assert.ok(statSync(path).isFile(), path)
        if (path.endsWith('.css')) {
          for (const [, font] of read(path).matchAll(/url\(([^)]+\.woff2)\)/g)) {
            assert.ok(statSync(join(dirname(path), font)).isFile())
          }
        }
      }
    }
  }
})

test('both menus link to system analysis and the landing links back', () => {
  const home = read('index.html')
  for (const menu of ['nav-links', 'mobile-menu']) {
    const nav = home.split('<nav class="' + menu + '"')[1].split('</nav>')[0]
    assert.match(nav, /href="\/system-analysis\/"/)
  }
  const sa = read('system-analysis/index.html')
  assert.match(sa, /href="\/"/)
  for (let i = 1; i <= 13; i++) assert.ok(sa.includes('href="#b' + i + '"'))
  const links = sa.match(/<a [^>]*href="https:\/\/t\.me\/[^>]+>/g)
  assert.ok(links.length > 0)
  for (const link of links) {
    assert.match(link, /target="_blank"/)
    assert.match(link, /rel="[^"]*noopener/)
  }
})

test('both pages use a white circle tab icon and correctly sized PNG fallbacks', () => {
  assert.match(read('assets/bird-circle.svg'), /<circle [^>]*fill="white"/)
  for (const file of pages.values()) {
    const html = read(file)
    assert.match(html, /rel="icon"[^>]+href="\/assets\/bird-circle\.svg"/)
    for (const size of [32, 180]) {
      const path = 'assets/bird-circle-' + size + '.png'
      assert.ok(html.includes('href="/' + path + '"'))
      const png = readFileSync(path)
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [size, size])
    }
  }
})
